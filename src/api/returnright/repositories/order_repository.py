"""Queries for orders, items, products and categories."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload
from sqlalchemy.orm.interfaces import LoaderOption

from returnright.models.catalog import Product
from returnright.models.customer import Customer
from returnright.models.order import Order, OrderItem


class OrderRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def find_by_number_and_email(self, order_number: str, email: str) -> Order | None:
        """Email matching ignores case, like the unique index on lower(email)."""
        statement = (
            select(Order)
            .join(Order.customer)
            .where(Order.order_number == order_number)
            .where(func.lower(Customer.email) == email.lower())
            .options(_items_with_categories())
        )
        return self._session.scalars(statement).one_or_none()

    def for_customer(self, customer_id: int) -> list[Order]:
        """The customer's orders, newest first, with items, products and categories."""
        statement = (
            select(Order)
            .where(Order.customer_id == customer_id)
            .order_by(Order.ordered_at.desc(), Order.order_id.desc())
            .options(_items_with_categories())
        )
        return list(self._session.scalars(statement))


def _items_with_categories() -> LoaderOption:
    return selectinload(Order.items).selectinload(OrderItem.product).selectinload(Product.category)
