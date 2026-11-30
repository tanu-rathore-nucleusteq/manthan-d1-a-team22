"""Customer accounts: an optional password per customer.

A database created from db/schema_v2.sql already has the column, so the upgrade only adds it
where it is missing.

Revision ID: 0001_customer_password
Revises:
Create Date: 2026-11-30
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0001_customer_password"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE customers ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)")


def downgrade() -> None:
    op.execute("ALTER TABLE customers DROP COLUMN IF EXISTS password_hash")
