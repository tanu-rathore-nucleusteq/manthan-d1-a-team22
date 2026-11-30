"""Login payloads: staff sign in with a username, customers with the email they order with."""

from pydantic import Field

from returnright.dtos.base import EMAIL_PATTERN, RequestDTO


class LoginRequest(RequestDTO):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)


class CustomerLoginRequest(RequestDTO):
    email: str = Field(max_length=254, pattern=EMAIL_PATTERN)
    password: str = Field(min_length=6, max_length=128)
