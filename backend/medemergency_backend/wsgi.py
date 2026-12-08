import logging
import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "medemergency_backend.settings")
application = get_wsgi_application()

logger = logging.getLogger("portal.wsgi")


def _ensure_vercel_database_ready() -> None:
    """Run migrations, hydrate from MongoDB `MedicalDjango`, and seed starter rows once per cold start on Vercel."""
    if not os.environ.get("VERCEL"):
        return
    try:
        from django.core.management import call_command
        from django.db import connection
        from portal.mongo_sync import restore_portal_data_from_mongo

        tables = set(connection.introspection.table_names())
        if "portal_user" not in tables or "portal_bloodbankcenter" not in tables:
            call_command("migrate", interactive=False, verbosity=0)
            restored = restore_portal_data_from_mongo()
            if restored == 0:
                call_command("seed_portal", verbosity=0)
    except Exception as exc:  # pragma: no cover - defensive serverless cold-start guard
        logger.warning("Vercel cold-start database initialization skipped: %s", exc)


_ensure_vercel_database_ready()
