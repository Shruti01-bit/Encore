"""Create (or promote) an admin account and optionally add sample events.

Usage (from the backend folder, with the virtual environment active):

    python -m app.seed                      # admin from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME
    python -m app.seed --sample-events      # ... and a few upcoming demo events

If ADMIN_PASSWORD is not set you are prompted for it, so it never has to be written down.
Registration through the API always creates normal users; this script is the only way to
create an admin.
"""
import argparse
import getpass
import os
import sys
from datetime import timedelta
from decimal import Decimal

from dotenv import load_dotenv
from sqlalchemy import select

from app.database import SessionLocal
from app.models import Event, User, UserRole
from app.schemas.auth import RegisterRequest
from app.services.auth_service import register_user
from app.utils.time import utc_now

SAMPLE_EVENTS = [
    ("ROCK-ARENA-01", "Midnight Rock Festival", "City Arena", "concert", 14, "59.00", 250),
    ("DEVCONF-2027", "Developer Conference 2027", "Expo Centre, Hall B", "conference", 30, "149.00", 400),
    ("CUP-FINAL-27", "National Cup Final", "Riverside Stadium", "sports", 21, "45.00", 1000),
    ("HAMLET-SPR", "Hamlet — Spring Season", "Royal Theatre", "theatre", 9, "35.50", 120),
    ("JAZZ-NIGHT-1", "Jazz by the Lake", "Lakeside Pavilion", "concert", 5, "25.00", 3),
]


def ensure_admin(db, email: str, password: str | None, name: str) -> None:
    email = email.strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        if existing.role != UserRole.ADMIN:
            existing.role = UserRole.ADMIN
            db.commit()
            print(f"Promoted existing user {email} to admin.")
        else:
            print(f"Admin {email} already exists.")
        return

    if not password:
        password = getpass.getpass(f"Password for new admin {email}: ")
    data = RegisterRequest(name=name, email=email, password=password)  # same validation as the API
    register_user(db, data.name, data.email, data.password, role=UserRole.ADMIN)
    print(f"Created admin {email}.")


def add_sample_events(db) -> None:
    now = utc_now().replace(minute=0, second=0, microsecond=0)
    added = 0
    for code, name, venue, category, days, price, seats in SAMPLE_EVENTS:
        if db.scalar(select(Event.id).where(Event.event_code == code)) is not None:
            continue
        db.add(Event(
            event_code=code, name=name, venue=venue, category=category,
            date_time=(now + timedelta(days=days)).replace(hour=14),  # 14:00 UTC
            ticket_price=Decimal(price), available_seats=seats,
        ))
        added += 1
    db.commit()
    print(f"Added {added} sample event(s).")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--sample-events", action="store_true", help="also add a few upcoming demo events")
    args = parser.parse_args()
    load_dotenv()  # read ADMIN_* values from backend/.env when present

    email = os.environ.get("ADMIN_EMAIL")
    if not email:
        print("Set ADMIN_EMAIL (in backend/.env or the environment) first.", file=sys.stderr)
        return 1

    with SessionLocal() as db:
        ensure_admin(db, email, os.environ.get("ADMIN_PASSWORD"), os.environ.get("ADMIN_NAME", "Administrator"))
        if args.sample_events:
            add_sample_events(db)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
