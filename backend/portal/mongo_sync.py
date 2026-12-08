"""MongoDB synchronization helpers mirroring Django ORM data into database `medicalPortal`."""

import logging
import os
import sys
import time
from datetime import datetime, timezone

logger = logging.getLogger("portal.mongo_sync")

try:
    from pymongo import MongoClient
except ImportError:  # pragma: no cover - installed in .venv
    MongoClient = None


MONGO_DB_NAME = os.environ.get("MONGODB_DB_NAME", "medicalPortal")
LOCAL_MONGO_URI = os.environ.get("LOCAL_MONGODB_URI", "mongodb://127.0.0.1:27017/")

_client = None
_last_failed_at = 0.0


def _sync_disabled() -> bool:
    if MongoClient is None:
        return True
    if os.environ.get("DJANGO_DISABLE_MONGO") == "1":
        return True
    if os.environ.get("VERCEL") and not os.environ.get("LOCAL_MONGODB_URI"):
        return True
    if len(sys.argv) > 1 and sys.argv[1] == "test":
        return True
    return False


def get_mongo_db():
    """Return a PyMongo Database handle for `medicalPortal` on local MongoDB, or None."""
    global _client, _last_failed_at
    if _sync_disabled():
        return None
    if _last_failed_at and (time.time() - _last_failed_at) < 30.0:
        return None
    try:
        if _client is None:
            candidate = MongoClient(LOCAL_MONGO_URI, serverSelectionTimeoutMS=600)
            candidate.admin.command("ping")
            _client = candidate
        return _client[MONGO_DB_NAME]
    except Exception as exc:
        logger.warning("MongoDB connection unavailable (%s): %s", MONGO_DB_NAME, exc)
        _client = None
        _last_failed_at = time.time()
        return None


def get_mongo_status() -> dict:
    """Inspect live MongoDB connectivity and collections in `medicalPortal`."""
    if _sync_disabled():
        reason = "disabled_in_tests" if (len(sys.argv) > 1 and sys.argv[1] == "test") else "disabled"
        return {"connected": False, "database": MONGO_DB_NAME, "reason": reason}
    try:
        client = MongoClient(LOCAL_MONGO_URI, serverSelectionTimeoutMS=1500)
        client.admin.command("ping")
        db = client[MONGO_DB_NAME]
        cols = sorted(db.list_collection_names())
        return {
            "connected": True,
            "database": MONGO_DB_NAME,
            "uri": LOCAL_MONGO_URI,
            "collections": cols,
            "collectionCount": len(cols),
        }
    except Exception as exc:
        return {"connected": False, "database": MONGO_DB_NAME, "error": str(exc)}


def upsert_mongo_doc(collection_name: str, sql_id: int, payload: dict) -> None:
    """Upsert a single Django model snapshot into MongoDB `medicalPortal`."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        doc = {**payload, "sql_id": int(sql_id), "synced_at": datetime.now(timezone.utc).isoformat()}
        db[collection_name].replace_one({"sql_id": int(sql_id)}, doc, upsert=True)
    except Exception:
        pass


def delete_mongo_doc(collection_name: str, sql_id: int) -> None:
    """Delete a synced document when the SQL row is removed."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        db[collection_name].delete_one({"sql_id": int(sql_id)})
    except Exception:
        pass


def log_auth_event(event: str, email: str, user_id=None, role: str = "") -> None:
    """Record sign-in, sign-up, and sign-out audit entries in `medicalPortal.auth_logs`."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        db["auth_logs"].insert_one(
            {
                "event": event,
                "user_id": int(user_id) if user_id is not None else None,
                "email": email,
                "role": role,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        )
    except Exception:
        pass


def model_to_mongo_doc(instance):
    """Map a portal Django model instance to (collection_name, dict_payload)."""
    from .models import (
        Ambulance,
        AmbulanceDispatch,
        Appointment,
        BedBooking,
        BloodRequest,
        Doctor,
        Emergency,
        HealthMetric,
        Hospital,
        MedicalRecord,
        Medicine,
        Prescription,
        Reminder,
        User,
        VolunteerDonor,
    )

    if isinstance(instance, User):
        return (
            "users",
            {
                "email": instance.email,
                "name": instance.name,
                "role": instance.role,
                "phone": instance.phone,
                "blood_type": instance.blood_type,
                "address": instance.address,
                "is_active": instance.is_active,
                "is_staff": instance.is_staff,
                "groups": list(instance.groups.values_list("name", flat=True)),
            },
        )
    if isinstance(instance, Hospital):
        return (
            "hospitals",
            {
                "name": instance.name,
                "address": instance.address,
                "phone": instance.phone,
                "available_beds": instance.available_beds,
                "total_beds": instance.total_beds,
                "ward_rates": instance.get_ward_rates(),
                "wait_time": instance.wait_time,
                "rating": instance.rating,
                "is_emergency_available": instance.is_emergency_available,
            },
        )
    if isinstance(instance, Ambulance):
        return (
            "ambulances",
            {
                "vehicle_number": instance.vehicle_number,
                "driver_name": instance.driver_name,
                "driver_phone": instance.driver_phone,
                "status": instance.status,
                "vehicle_type": instance.vehicle_type,
                "is_active": instance.is_active,
            },
        )
    if isinstance(instance, Emergency):
        return (
            "emergencies",
            {
                "patient_id": instance.patient_id,
                "patient_name": instance.patient_name,
                "patient_phone": instance.patient_phone,
                "emergency_type": instance.emergency_type,
                "priority": instance.priority,
                "status": instance.status,
                "assigned_hospital_id": instance.assigned_hospital_id,
                "assigned_ambulance_id": instance.assigned_ambulance_id,
                "triage_notes": instance.triage_notes,
            },
        )
    if isinstance(instance, AmbulanceDispatch):
        return (
            "ambulance_dispatches",
            {
                "dispatch_id": instance.dispatch_id,
                "patient_id": instance.patient_id,
                "ambulance_id": instance.ambulance_id,
                "status": instance.status,
                "eta_minutes": instance.eta_minutes,
                "destination": instance.destination,
            },
        )
    if isinstance(instance, Appointment):
        return (
            "appointments",
            {
                "user_id": instance.user_id,
                "doctor_name": instance.doctor_name,
                "specialization": instance.specialization,
                "hospital": instance.hospital,
                "date": instance.date,
                "time": instance.time,
                "status": instance.status,
                "approved_by_id": instance.approved_by_id,
                "staff_notes": instance.staff_notes,
            },
        )
    if isinstance(instance, MedicalRecord):
        return (
            "medical_records",
            {
                "user_id": instance.user_id,
                "title": instance.title,
                "date": instance.date,
                "type": instance.type,
                "doctor": instance.doctor,
                "hospital": instance.hospital,
            },
        )
    if isinstance(instance, HealthMetric):
        return (
            "health_metrics",
            {
                "user_id": instance.user_id,
                "heart_rate": instance.heart_rate,
                "blood_pressure_systolic": instance.blood_pressure_systolic,
                "blood_pressure_diastolic": instance.blood_pressure_diastolic,
                "blood_sugar": instance.blood_sugar,
            },
        )
    if isinstance(instance, Reminder):
        return (
            "reminders",
            {
                "user_id": instance.user_id,
                "name": instance.name,
                "dosage": instance.dosage,
                "time": instance.time,
                "frequency": instance.frequency,
                "taken": instance.taken,
            },
        )
    if isinstance(instance, VolunteerDonor):
        return (
            "volunteer_donors",
            {
                "name": instance.name,
                "phone": instance.phone,
                "blood_type": instance.blood_type,
                "city": instance.city,
                "total_donations": instance.total_donations,
                "is_available": instance.is_available,
            },
        )
    if isinstance(instance, Medicine):
        return (
            "medicines",
            {
                "name": instance.name,
                "generic_name": instance.generic_name,
                "category": instance.category,
                "dosage": instance.dosage,
                "price_inr": instance.price_inr,
                "stock_qty": instance.stock_qty,
                "requires_prescription": instance.requires_prescription,
            },
        )
    if isinstance(instance, Prescription):
        return (
            "prescriptions",
            {
                "rx_code": instance.rx_code,
                "user_id": instance.user_id,
                "doctor_name": instance.doctor_name,
                "hospital_name": instance.hospital_name,
                "diagnosis": instance.diagnosis,
                "medicines_summary": instance.medicines_summary,
                "issued_date": instance.issued_date,
            },
        )
    if isinstance(instance, BedBooking):
        return (
            "bed_bookings",
            {
                "booking_code": instance.booking_code,
                "user_id": instance.user_id,
                "hospital_id": instance.hospital_id,
                "patient_name": instance.patient_name,
                "patient_phone": instance.patient_phone,
                "ward_type": instance.ward_type,
                "daily_rate_inr": instance.daily_rate_inr,
                "estimated_days": instance.estimated_days,
                "total_estimated_inr": instance.total_estimated_inr,
                "admission_date": instance.admission_date,
                "status": instance.status,
            },
        )
    if isinstance(instance, Doctor):
        return (
            "doctors",
            {
                "name": instance.name,
                "specialty": instance.specialty,
                "hospital_id": instance.hospital_id,
                "availability_status": instance.availability_status,
                "queue_count": instance.queue_count,
                "consultation_fee": instance.consultation_fee,
                "is_available": instance.is_available,
            },
        )
    if isinstance(instance, BloodRequest):
        return (
            "blood_requests",
            {
                "hospital_id": instance.hospital_id,
                "hospital_name": instance.hospital_name,
                "blood_type": instance.blood_type,
                "units_needed": instance.units_needed,
                "urgency": instance.urgency,
                "status": instance.status,
                "contact_phone": instance.contact_phone,
                "notes": instance.notes,
            },
        )
    return None, None


def sync_all_portal_data() -> int:
    """Backfill all existing SQLite rows into MongoDB `medicalPortal`."""
    from .models import (
        Ambulance,
        AmbulanceDispatch,
        Appointment,
        BedBooking,
        BloodRequest,
        Doctor,
        Emergency,
        HealthMetric,
        Hospital,
        MedicalRecord,
        Medicine,
        Prescription,
        Reminder,
        User,
        VolunteerDonor,
    )

    if get_mongo_db() is None:
        return 0

    synced = 0
    for model_cls in (
        User,
        Hospital,
        Ambulance,
        Emergency,
        AmbulanceDispatch,
        Appointment,
        MedicalRecord,
        HealthMetric,
        Reminder,
        VolunteerDonor,
        Medicine,
        Prescription,
        BedBooking,
        Doctor,
        BloodRequest,
    ):
        for obj in model_cls.objects.all():
            col, doc = model_to_mongo_doc(obj)
            if col:
                upsert_mongo_doc(col, obj.id, doc)
                synced += 1
    return synced
