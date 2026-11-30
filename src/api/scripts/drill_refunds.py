"""Drill traffic for the SRE runbook: sends refunds through the running API the way customers and
the warehouse do (create a return, ship it, receive it, inspect it as grade A), so the refund
success-rate metric and the gateway latency move. With --retry-failed it does the runbook's
recovery step instead: finance retries every failed refund.

Run while the stack is up (it adds returns to the demo data; reseed afterwards if needed):
    docker compose exec api python -m scripts.drill_refunds --count 6
    docker compose exec api python -m scripts.drill_refunds --retry-failed
"""

import argparse
import uuid
from collections import Counter

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from returnright.core.config import get_settings
from returnright.db.session import session_scope
from returnright.models import Order, OrderItem, Product
from returnright.repositories.return_repository import ReturnRepository
from returnright.services.order_service import decide_items
from returnright.utils.clock import SystemClock

API = "http://127.0.0.1:8000/api/v1"
CANDIDATE_ORDERS = 500


def returnable_items(session: Session, count: int) -> list[tuple[str, str, int]]:
    """(order number, customer email, order item id) for items that can be returned today and
    cost no more than the finance threshold, so their refund is paid straight away."""
    threshold = get_settings().finance_approval_threshold_inr
    statement = (
        select(Order)
        .where(Order.delivered_at.is_not(None))
        .order_by(Order.delivered_at.desc())
        .limit(CANDIDATE_ORDERS)
        .options(
            selectinload(Order.customer),
            selectinload(Order.items)
            .selectinload(OrderItem.product)
            .selectinload(Product.category),
        )
    )
    orders = list(session.scalars(statement))
    item_ids = [item.order_item_id for order in orders for item in order.items]
    returned = ReturnRepository(session).order_items_already_returned(item_ids)
    lines = []
    for order in orders:
        decisions = decide_items(order, SystemClock())
        for item in order.items:
            if (
                decisions[item.order_item_id].eligible
                and item.order_item_id not in returned
                and item.unit_price * item.quantity <= threshold
            ):
                lines.append((order.order_number, order.customer.email, item.order_item_id))
                break  # one item per order, so each return is a separate refund
        if len(lines) == count:
            break
    return lines


def sign_in(client: httpx.Client, username: str) -> dict[str, str]:
    reply = client.post(
        "/auth/login", json={"username": username, "password": get_settings().demo_password}
    )
    reply.raise_for_status()
    return {"Authorization": f"Bearer {reply.json()['access_token']}"}


def send_refunds(client: httpx.Client, count: int) -> None:
    with session_scope() as session:
        lines = returnable_items(session, count)
    agent = sign_in(client, "warehouse1")
    results: Counter[str] = Counter()
    for order_number, email, order_item_id in lines:
        created = client.post(
            "/returns",
            json={
                "order_number": order_number,
                "email": email,
                "items": [{"order_item_id": order_item_id, "reason": "damaged"}],
                "refund_method": "original_payment",
            },
        )
        created.raise_for_status()
        code = created.json()["return_code"]
        client.post(f"/returns/{code}/ship", json={"email": email}).raise_for_status()
        client.post(f"/warehouse/returns/{code}/receive", headers=agent).raise_for_status()
        item = created.json()["items"][0]["return_item_id"]
        inspected = client.post(
            f"/warehouse/returns/{code}/inspection",
            json={"items": [{"return_item_id": item, "grade": "A", "decision": "accept"}]},
            headers=agent,
        )
        inspected.raise_for_status()
        paid = inspected.json()["status"] == "refunded"
        results["paid" if paid else "failed"] += 1
        print(f"{code}: refund {'paid' if paid else 'FAILED (waits in the failed-refunds list)'}")
    print(f"Sent {len(lines)} refunds: {results['paid']} paid, {results['failed']} failed.")


def retry_failed(client: httpx.Client) -> None:
    finance = sign_in(client, "finance1")
    failed = client.get(
        "/finance/refunds", params={"status": "failed", "size": 100}, headers=finance
    )
    failed.raise_for_status()
    refunds = failed.json()["items"]
    for refund in refunds:
        reply = client.post(
            f"/finance/refunds/{refund['refund_id']}/pay",
            headers={**finance, "Idempotency-Key": f"drill-{uuid.uuid4().hex[:16]}"},
        )
        status = reply.json().get("status", reply.status_code)
        print(f"refund {refund['refund_id']} ({refund['return_code']}): {status}")
    print(f"Retried {len(refunds)} failed refunds.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--count", type=int, default=6, help="refunds to send (default 6)")
    parser.add_argument("--retry-failed", action="store_true", help="retry failed refunds")
    arguments = parser.parse_args()
    with httpx.Client(base_url=API, timeout=30) as client:
        if arguments.retry_failed:
            retry_failed(client)
        else:
            send_refunds(client, arguments.count)


if __name__ == "__main__":
    main()
