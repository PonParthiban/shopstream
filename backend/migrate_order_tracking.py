"""Safe, idempotent migration for persistent order status tracking history.

Creates the `order_status_history` table if it does not exist and seeds an
initial baseline history record for any existing order that does not yet have
status history, using its current status and original created_at timestamp.

Usage:
    python migrate_order_tracking.py
"""

from datetime import datetime, timezone
import sys

from sqlalchemy.exc import SQLAlchemyError

from database import SessionLocal, engine
from models import Order, OrderStatusHistory


BASELINE_DESCRIPTIONS = {
    "processed": "Order placed and confirmed (initial baseline)",
    "shipped": "Order status recorded as shipped (initial baseline)",
    "delivered": "Order status recorded as delivered (initial baseline)",
    "cancelled": "Order status recorded as cancelled (initial baseline)",
    "rejected": "Order status recorded as rejected (initial baseline)",
}


def parse_order_timestamp(raw_timestamp: str | None) -> datetime:
    """Parse an ISO 8601 string from orders.created_at into a UTC-aware datetime."""
    if raw_timestamp:
        try:
            parsed = datetime.fromisoformat(raw_timestamp)
            if parsed.tzinfo is None:
                return parsed.replace(tzinfo=timezone.utc)
            return parsed
        except ValueError:
            pass
    return datetime.now(timezone.utc)


def migrate_order_tracking() -> int:
    """Create order_status_history table and backfill missing baselines.

    Returns:
        Number of baseline history rows inserted.
    """
    OrderStatusHistory.__table__.create(bind=engine, checkfirst=True)

    db = SessionLocal()
    inserted = 0

    try:
        existing_order_ids = {
            row[0]
            for row in db.query(OrderStatusHistory.order_id).distinct().all()
        }

        orders = db.query(Order).order_by(Order.id.asc()).all()
        for order in orders:
            if order.id in existing_order_ids:
                continue

            current_status = (order.status or "processed").strip().lower()
            description = BASELINE_DESCRIPTIONS.get(
                current_status,
                f"Order status recorded as {current_status} (initial baseline)",
            )

            db.add(
                OrderStatusHistory(
                    order_id=order.id,
                    status=current_status,
                    description=description,
                    created_at=parse_order_timestamp(order.created_at),
                )
            )
            inserted += 1

        if inserted > 0:
            db.commit()
        else:
            db.rollback()

        print(
            f"Order tracking migration verified: {inserted} baseline history "
            f"record(s) inserted."
        )
        return inserted

    except SQLAlchemyError as exc:
        db.rollback()
        print(f"Order tracking migration failed: {exc}", file=sys.stderr)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    try:
        migrate_order_tracking()
    except Exception:
        sys.exit(1)
