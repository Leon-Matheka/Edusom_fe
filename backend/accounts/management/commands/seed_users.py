import csv
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from accounts.models import User

SEED_DIR = Path(settings.BASE_DIR) / "database" / "seed_data"


class Command(BaseCommand):
    help = "Load the fake dev users from database/seed_data into the database"

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Refusing to seed dev users when DEBUG is False.")

        # username -> plain dev password
        passwords = {}
        with open(SEED_DIR / "login_credentials.csv", newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                passwords[row["username"]] = row["password"]

        created = updated = 0
        with open(SEED_DIR / "users.csv", newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                user, was_created = User.objects.update_or_create(
                    username=row["username"],
                    defaults={
                        "email": row["email"],
                        "first_name": row["first_name"],
                        "last_name": row["last_name"],
                        "role": row["role"],
                    },
                )
                user.set_password(passwords[row["username"]])
                user.save()
                if was_created:
                    created += 1
                else:
                    updated += 1

        self.stdout.write(self.style.SUCCESS(f"Users created: {created}, updated: {updated}"))