"""The authenticated caller, resolved from the JWT by api/deps.py: a staff user or a customer."""

from dataclasses import dataclass

from returnright.domain.enums import Role


@dataclass(frozen=True, slots=True)
class CurrentUser:
    user_id: int
    username: str
    role: Role


@dataclass(frozen=True, slots=True)
class CurrentCustomer:
    customer_id: int
