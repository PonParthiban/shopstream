from database import engine, Base
from migrate_notifications import migrate_notification_logs
from migrate_order_tracking import migrate_order_tracking
import models

Base.metadata.create_all(bind=engine)
migrate_notification_logs()
migrate_order_tracking()

print("Database tables created successfully!")