from database import engine, Base
from migrate_notifications import migrate_notification_logs
import models

Base.metadata.create_all(bind=engine)
migrate_notification_logs()

print("Database tables created successfully!")