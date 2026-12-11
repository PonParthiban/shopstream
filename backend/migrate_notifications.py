"""Safe, idempotent migration for notification_logs read-tracking columns.

Adds `is_read` (BOOLEAN NOT NULL DEFAULT FALSE) and `read_at` (TIMESTAMPTZ NULL)
to `notification_logs` without deleting or modifying existing notification rows.

Usage:
    python migrate_notifications.py
"""

import sys

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from database import engine


MIGRATION_STATEMENTS = [
    """
    ALTER TABLE notification_logs
    ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT FALSE;
    """,
    """
    ALTER TABLE notification_logs
    ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ NULL;
    """,
]


def migrate_notification_logs() -> None:
    """Ensure notification_logs has is_read and read_at columns safely."""
    with engine.begin() as connection:
        for stmt in MIGRATION_STATEMENTS:
            connection.execute(text(stmt))

    print("Migration applied: notification_logs is_read and read_at columns verified.")


if __name__ == "__main__":
    try:
        migrate_notification_logs()
    except SQLAlchemyError as exc:
        print(f"Database migration failed: {exc}", file=sys.stderr)
        sys.exit(1)
