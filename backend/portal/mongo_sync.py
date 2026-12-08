"""MongoDB persistence & synchronization helpers for database `MedicalDjango`."""

import base64
import logging
import os
import sys
import time
from datetime import date, datetime, timezone

logger = logging.getLogger("portal.mongo_sync")

try:
    from pymongo import MongoClient
except ImportError:  # pragma: no cover - installed in .venv
    MongoClient = None


MONGO_DB_NAME = (
    os.environ.get("MONGODB_DB_NAME", "MedicalDjango").strip() or "MedicalDjango"
)

_client = None
_client_uri = None
_last_failed_at = 0.0


def _is_localhost_uri(uri: str) -> bool:
    lowered = (uri or "").lower()
    return "127.0.0.1" in lowered or "localhost" in lowered


def resolve_mongo_uri() -> str:
    """Resolve the active MongoDB connection string for local or Vercel environments."""
    local_uri = (os.environ.get("LOCAL_MONGODB_URI") or "").strip()
    remote_uri = (os.environ.get("MONGODB_URI") or "").strip()

    if os.environ.get("VERCEL"):
        for candidate in (remote_uri, local_uri):
            if candidate and not _is_localhost_uri(candidate):
                return candidate
        return ""

    if local_uri:
        return local_uri
    if remote_uri:
        return remote_uri
    return "mongodb://127.0.0.1:27017/"


def _sync_disabled() -> bool:
    if MongoClient is None:
        return True
    if os.environ.get("DJANGO_DISABLE_MONGO") == "1":
        return True
    if len(sys.argv) > 1 and sys.argv[1] == "test":
        return True
    if not resolve_mongo_uri():
        return True
    return False


def get_mongo_db():
    """Return a PyMongo Database handle for `MedicalDjango`, or None if unreachable."""
    global _client, _client_uri, _last_failed_at
    if _sync_disabled():
        return None
    uri = resolve_mongo_uri()
    if _last_failed_at and _client_uri == uri and (time.time() - _last_failed_at) < 30.0:
        return None
    try:
        if _client is None or _client_uri != uri:
            timeout_ms = 2500 if not _is_localhost_uri(uri) else 800
            candidate = MongoClient(uri, serverSelectionTimeoutMS=timeout_ms)
            candidate.admin.command("ping")
            _client = candidate
            _client_uri = uri
        return _client[MONGO_DB_NAME]
    except Exception as exc:
        logger.warning("MongoDB connection unavailable (%s): %s", MONGO_DB_NAME, exc)
        _client = None
        _client_uri = uri
        _last_failed_at = time.time()
        return None


def get_mongo_status() -> dict:
    """Inspect live MongoDB connectivity and collections in `MedicalDjango`."""
    if _sync_disabled():
        if len(sys.argv) > 1 and sys.argv[1] == "test":
            reason = "disabled_in_tests"
        elif os.environ.get("VERCEL") and not resolve_mongo_uri():
            reason = "cloud_uri_not_configured"
        else:
            reason = "disabled"
        return {"connected": False, "database": MONGO_DB_NAME, "reason": reason}
    uri = resolve_mongo_uri()
    try:
        timeout_ms = 2500 if not _is_localhost_uri(uri) else 1500
        client = MongoClient(uri, serverSelectionTimeoutMS=timeout_ms)
        client.admin.command("ping")
        db = client[MONGO_DB_NAME]
        cols = sorted(db.list_collection_names())
        return {
            "connected": True,
            "database": MONGO_DB_NAME,
            "mode": "local" if _is_localhost_uri(uri) else "atlas",
            "collections": cols,
            "collectionCount": len(cols),
        }
    except Exception as exc:
        return {"connected": False, "database": MONGO_DB_NAME, "error": str(exc)}


def upsert_mongo_doc(collection_name: str, sql_id: int, payload: dict) -> None:
    """Upsert a full Django model snapshot into MongoDB `MedicalDjango`."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        doc = {
            **payload,
            "sql_id": int(sql_id),
            "synced_at": datetime.now(timezone.utc).isoformat(),
        }
        db[collection_name].replace_one({"sql_id": int(sql_id)}, doc, upsert=True)
    except Exception as exc:
        logger.warning("MongoDB upsert failed (%s#%s): %s", collection_name, sql_id, exc)


def delete_mongo_doc(collection_name: str, sql_id: int) -> None:
    """Delete a synced document when the SQL row is removed."""
    db = get_mongo_db()
    if db is None:
        return
    try:
        db[collection_name].delete_one({"sql_id": int(sql_id)})
    except Exception as exc:
        logger.warning("MongoDB delete failed (%s#%s): %s", collection_name, sql_id, exc)


def log_auth_event(event: str, email: str, user_id=None, role: str = "") -> None:
    """Record auth & security audit entries in `MedicalDjango.auth_logs`."""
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
    """Map a portal Django model instance to (collection_name, full_payload)."""
    from .models import (
        Ambulance,
        AmbulanceDispatch,
        Appointment,
        BedBooking,
        BloodBankCenter,
        BloodCamp,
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
                "password_hash": instance.password,
                "role": instance.role,
                "phone": instance.phone,
                "height": instance.height,
                "weight": instance.weight,
                "blood_type": instance.blood_type,
                "date_of_birth": (
                    instance.date_of_birth.isoformat() if instance.date_of_birth else None
                ),
                "address": instance.address,
                "emergency_contact": instance.emergency_contact,
                "medical_conditions": instance.medical_conditions or [],
                "allergies": instance.allergies or [],
                "is_active": instance.is_active,
                "is_staff": instance.is_staff,
                "is_superuser": instance.is_superuser,
                "groups": list(instance.groups.values_list("name", flat=True)),
            },
        )
    if isinstance(instance, Hospital):
        return (
            "hospitals",
            {
                "name": instance.name,
                "address": instance.address,
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "phone": instance.phone,
                "email": instance.email,
                "specializations": instance.specializations or [],
                "ward_rates": instance.get_ward_rates(),
                "wait_time": instance.wait_time,
                "rating": instance.rating,
                "available_beds": instance.available_beds,
                "total_beds": instance.total_beds,
                "ambulance_count": instance.ambulance_count,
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
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "hospital_id": instance.hospital_id,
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
                "symptoms": instance.symptoms or [],
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "address": instance.address,
                "priority": instance.priority,
                "status": instance.status,
                "assigned_hospital_id": instance.assigned_hospital_id,
                "assigned_ambulance_id": instance.assigned_ambulance_id,
                "estimated_arrival": instance.estimated_arrival,
                "notes": instance.notes,
                "triage_notes": instance.triage_notes,
                "triaged_by_id": instance.triaged_by_id,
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
                "dispatched_at": (
                    instance.dispatched_at.isoformat() if instance.dispatched_at else None
                ),
                "eta_minutes": instance.eta_minutes,
                "destination": instance.destination,
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "address": instance.address,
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
                "type": instance.type,
                "notes": instance.notes,
                "status": instance.status,
                "approved_by_id": instance.approved_by_id,
                "staff_notes": instance.staff_notes,
            },
        )
    if isinstance(instance, MedicalRecord):
        encoded_data = ""
        if instance.attachment_data:
            raw_bytes = bytes(instance.attachment_data)
            if len(raw_bytes) <= 2_600_000:
                encoded_data = base64.b64encode(raw_bytes).decode("ascii")
        return (
            "medical_records",
            {
                "user_id": instance.user_id,
                "title": instance.title,
                "date": instance.date,
                "type": instance.type,
                "doctor": instance.doctor,
                "hospital": instance.hospital,
                "notes": instance.notes,
                "file_url": instance.file_url,
                "attachment_name": instance.attachment_name,
                "attachment_mime": instance.attachment_mime,
                "attachment_size": instance.attachment_size,
                "attachment_data_b64": encoded_data,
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
                "weight": instance.weight,
                "height": instance.height,
                "temperature": instance.temperature,
                "oxygen_level": instance.oxygen_level,
                "notes": instance.notes,
                "recorded_at": (
                    instance.recorded_at.isoformat() if instance.recorded_at else None
                ),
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
                "notes": instance.notes,
                "taken": instance.taken,
                "taken_at": instance.taken_at.isoformat() if instance.taken_at else None,
                "is_active": instance.is_active,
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
                "last_donation_date": instance.last_donation_date,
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
                "manufacturer": instance.manufacturer,
                "price_inr": instance.price_inr,
                "stock_qty": instance.stock_qty,
                "requires_prescription": instance.requires_prescription,
                "description": instance.description,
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
                "medicines_list": instance.medicines_list or [],
                "medicines_summary": instance.medicines_summary,
                "issued_date": instance.issued_date,
                "notes": instance.notes,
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
                "notes": instance.notes,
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
                "experience_years": instance.experience_years,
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
                "requested_by_id": instance.requested_by_id,
            },
        )
    if isinstance(instance, BloodBankCenter):
        return (
            "blood_banks",
            {
                "code": instance.code,
                "name": instance.name,
                "address": instance.address,
                "phone": instance.phone,
                "email": instance.email,
                "category": instance.category,
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "stock_units": instance.stock_units or {},
                "is_active": instance.is_active,
                "last_verified_at": (
                    instance.last_verified_at.isoformat() if instance.last_verified_at else None
                ),
            },
        )
    if isinstance(instance, BloodCamp):
        return (
            "blood_camps",
            {
                "camp_code": instance.camp_code,
                "name": instance.name,
                "venue": instance.venue,
                "phone": instance.phone,
                "conducted_by": instance.conducted_by,
                "organized_by": instance.organized_by,
                "time_window": instance.time_window,
                "camp_date": instance.camp_date,
                "latitude": instance.latitude,
                "longitude": instance.longitude,
                "is_active": instance.is_active,
            },
        )
    return None, None


def sync_all_portal_data() -> int:
    """Backfill all existing ORM rows into MongoDB `MedicalDjango`."""
    from .models import (
        Ambulance,
        AmbulanceDispatch,
        Appointment,
        BedBooking,
        BloodBankCenter,
        BloodCamp,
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
        BloodBankCenter,
        BloodCamp,
    ):
        for obj in model_cls.objects.all():
            col, doc = model_to_mongo_doc(obj)
            if col:
                upsert_mongo_doc(col, obj.id, doc)
                synced += 1
    return synced


def restore_portal_data_from_mongo() -> int:
    """
    Hydrate an empty ephemeral ORM database from MongoDB `MedicalDjango` when available.
    Returns total documents restored (0 if MongoDB is unavailable or DB is already populated).
    """
    db = get_mongo_db()
    if db is None:
        return 0

    from django.contrib.auth.models import Group
    from .models import (
        Ambulance,
        AmbulanceDispatch,
        Appointment,
        BedBooking,
        BloodBankCenter,
        BloodCamp,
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

    if User.objects.exists() or Hospital.objects.exists():
        return 0

    restored = 0
    user_id_map: dict[int, User] = {}
    hosp_id_map: dict[int, Hospital] = {}

    for doc in db["users"].find():
        email = (doc.get("email") or "").strip().lower()
        if not email:
            continue
        dob_raw = doc.get("date_of_birth")
        dob_val = None
        if dob_raw:
            try:
                dob_val = date.fromisoformat(str(dob_raw).split("T")[0])
            except ValueError:
                dob_val = None
        u, _ = User.objects.update_or_create(
            email=email,
            defaults={
                "name": doc.get("name") or email.split("@")[0],
                "password": doc.get("password_hash") or "",
                "role": doc.get("role") or "patient",
                "phone": doc.get("phone") or "",
                "height": doc.get("height"),
                "weight": doc.get("weight"),
                "blood_type": doc.get("blood_type") or "",
                "date_of_birth": dob_val,
                "address": doc.get("address") or "",
                "emergency_contact": doc.get("emergency_contact") or "",
                "medical_conditions": doc.get("medical_conditions") or [],
                "allergies": doc.get("allergies") or [],
                "is_active": doc.get("is_active", True),
                "is_staff": doc.get("is_staff", False),
                "is_superuser": doc.get("is_superuser", False),
            },
        )
        for g_name in doc.get("groups") or []:
            grp, _ = Group.objects.get_or_create(name=g_name)
            u.groups.add(grp)
        if doc.get("sql_id") is not None:
            user_id_map[int(doc["sql_id"])] = u
        restored += 1

    for doc in db["hospitals"].find():
        name = doc.get("name")
        if not name:
            continue
        h, _ = Hospital.objects.update_or_create(
            name=name,
            defaults={
                "address": doc.get("address") or "",
                "latitude": doc.get("latitude") or 31.3260,
                "longitude": doc.get("longitude") or 75.5762,
                "phone": doc.get("phone") or "",
                "email": doc.get("email") or "info@hospital.org",
                "specializations": doc.get("specializations") or [],
                "ward_rates": doc.get("ward_rates") or {},
                "wait_time": doc.get("wait_time") or 0,
                "rating": doc.get("rating") or 4.5,
                "available_beds": doc.get("available_beds") or 0,
                "total_beds": doc.get("total_beds") or 0,
                "ambulance_count": doc.get("ambulance_count") or 0,
                "is_emergency_available": doc.get("is_emergency_available", True),
            },
        )
        if doc.get("sql_id") is not None:
            hosp_id_map[int(doc["sql_id"])] = h
        restored += 1

    for doc in db["ambulances"].find():
        vnum = doc.get("vehicle_number")
        if not vnum:
            continue
        Ambulance.objects.update_or_create(
            vehicle_number=vnum,
            defaults={
                "driver_name": doc.get("driver_name") or "Driver",
                "driver_phone": doc.get("driver_phone") or "",
                "status": doc.get("status") or "available",
                "latitude": doc.get("latitude"),
                "longitude": doc.get("longitude"),
                "hospital_id": str(doc.get("hospital_id") or ""),
                "vehicle_type": doc.get("vehicle_type") or "basic",
                "is_active": doc.get("is_active", True),
            },
        )
        restored += 1

    for doc in db["medicines"].find():
        if not doc.get("name"):
            continue
        Medicine.objects.update_or_create(
            name=doc["name"],
            dosage=doc.get("dosage") or "",
            defaults={
                "generic_name": doc.get("generic_name") or doc["name"],
                "category": doc.get("category") or "Pain Relief",
                "manufacturer": doc.get("manufacturer") or "",
                "price_inr": doc.get("price_inr") or 0.0,
                "stock_qty": doc.get("stock_qty") or 0,
                "requires_prescription": doc.get("requires_prescription", False),
                "description": doc.get("description") or "",
            },
        )
        restored += 1

    for doc in db["volunteer_donors"].find():
        if not doc.get("phone"):
            continue
        VolunteerDonor.objects.update_or_create(
            phone=doc["phone"],
            defaults={
                "name": doc.get("name") or "Volunteer",
                "blood_type": doc.get("blood_type") or "O+",
                "city": doc.get("city") or "Jalandhar",
                "total_donations": doc.get("total_donations") or 0,
                "last_donation_date": doc.get("last_donation_date"),
                "is_available": doc.get("is_available", True),
            },
        )
        restored += 1

    for doc in db["blood_banks"].find():
        if not doc.get("code"):
            continue
        BloodBankCenter.objects.update_or_create(
            code=doc["code"],
            defaults={
                "name": doc.get("name") or "",
                "address": doc.get("address") or "",
                "phone": doc.get("phone") or "",
                "email": doc.get("email") or "",
                "category": doc.get("category") or "Hospital",
                "latitude": doc.get("latitude") or 31.3260,
                "longitude": doc.get("longitude") or 75.5762,
                "stock_units": doc.get("stock_units") or {},
                "is_active": doc.get("is_active", True),
            },
        )
        restored += 1

    for doc in db["blood_camps"].find():
        if not doc.get("camp_code"):
            continue
        BloodCamp.objects.update_or_create(
            camp_code=doc["camp_code"],
            defaults={
                "name": doc.get("name") or "",
                "venue": doc.get("venue") or "",
                "phone": doc.get("phone") or "",
                "conducted_by": doc.get("conducted_by") or "",
                "organized_by": doc.get("organized_by") or "",
                "time_window": doc.get("time_window") or "09:00-17:00",
                "camp_date": doc.get("camp_date") or "",
                "latitude": doc.get("latitude") or 31.3260,
                "longitude": doc.get("longitude") or 75.5762,
                "is_active": doc.get("is_active", True),
            },
        )
        restored += 1

    for doc in db["doctors"].find():
        if not doc.get("name"):
            continue
        Doctor.objects.create(
            name=doc["name"],
            specialty=doc.get("specialty") or "General Physician",
            hospital=hosp_id_map.get(doc.get("hospital_id")) if doc.get("hospital_id") else None,
            availability_status=doc.get("availability_status") or "Next available",
            queue_count=doc.get("queue_count") or 1,
            consultation_fee=doc.get("consultation_fee") or 500,
            experience_years=doc.get("experience_years") or 8,
            is_available=doc.get("is_available", True),
        )
        restored += 1

    for doc in db["emergencies"].find():
        Emergency.objects.create(
            patient=user_id_map.get(doc.get("patient_id")) if doc.get("patient_id") else None,
            patient_name=doc.get("patient_name") or "Patient",
            patient_phone=doc.get("patient_phone") or "",
            emergency_type=doc.get("emergency_type") or "other",
            symptoms=doc.get("symptoms") or [],
            latitude=doc.get("latitude") or 31.3260,
            longitude=doc.get("longitude") or 75.5762,
            address=doc.get("address") or "",
            priority=doc.get("priority") or "high",
            status=doc.get("status") or "pending",
            assigned_hospital=(
                hosp_id_map.get(doc.get("assigned_hospital_id"))
                if doc.get("assigned_hospital_id")
                else None
            ),
            assigned_ambulance_id=doc.get("assigned_ambulance_id") or "",
            estimated_arrival=doc.get("estimated_arrival"),
            notes=doc.get("notes") or "",
            triage_notes=doc.get("triage_notes") or "",
            triaged_by=(
                user_id_map.get(doc.get("triaged_by_id"))
                if doc.get("triaged_by_id")
                else None
            ),
        )
        restored += 1

    for doc in db["appointments"].find():
        u = user_id_map.get(doc.get("user_id"))
        if not u:
            continue
        Appointment.objects.create(
            user=u,
            doctor_name=doc.get("doctor_name") or "Specialist",
            specialization=doc.get("specialization") or "General Physician",
            hospital=doc.get("hospital") or "",
            date=doc.get("date") or "",
            time=doc.get("time") or "",
            type=doc.get("type") or "Consultation",
            notes=doc.get("notes") or "",
            status=doc.get("status") or "pending",
            approved_by=(
                user_id_map.get(doc.get("approved_by_id"))
                if doc.get("approved_by_id")
                else None
            ),
            staff_notes=doc.get("staff_notes") or "",
        )
        restored += 1

    for doc in db["medical_records"].find():
        u = user_id_map.get(doc.get("user_id"))
        if not u:
            continue
        raw_b64 = doc.get("attachment_data_b64") or ""
        attachment_bytes = base64.b64decode(raw_b64.encode("ascii")) if raw_b64 else None
        MedicalRecord.objects.create(
            user=u,
            title=doc.get("title") or "Clinical Record",
            date=doc.get("date") or "",
            type=doc.get("type") or "other",
            doctor=doc.get("doctor") or "",
            hospital=doc.get("hospital") or "",
            notes=doc.get("notes") or "",
            file_url=doc.get("file_url") or "",
            attachment_name=doc.get("attachment_name") or "",
            attachment_mime=doc.get("attachment_mime") or "",
            attachment_size=doc.get("attachment_size") or 0,
            attachment_data=attachment_bytes,
        )
        restored += 1

    for doc in db["health_metrics"].find():
        u = user_id_map.get(doc.get("user_id"))
        if not u:
            continue
        HealthMetric.objects.create(
            user=u,
            heart_rate=doc.get("heart_rate"),
            blood_pressure_systolic=doc.get("blood_pressure_systolic"),
            blood_pressure_diastolic=doc.get("blood_pressure_diastolic"),
            blood_sugar=doc.get("blood_sugar"),
            weight=doc.get("weight"),
            height=doc.get("height"),
            temperature=doc.get("temperature"),
            oxygen_level=doc.get("oxygen_level"),
            notes=doc.get("notes") or "",
        )
        restored += 1

    for doc in db["reminders"].find():
        u = user_id_map.get(doc.get("user_id"))
        if not u:
            continue
        Reminder.objects.create(
            user=u,
            name=doc.get("name") or "Medicine",
            dosage=doc.get("dosage") or "",
            time=doc.get("time") or "09:00",
            frequency=doc.get("frequency") or "daily",
            notes=doc.get("notes") or "",
            taken=doc.get("taken", False),
            is_active=doc.get("is_active", True),
        )
        restored += 1

    for doc in db["prescriptions"].find():
        u = user_id_map.get(doc.get("user_id"))
        if not u or not doc.get("rx_code"):
            continue
        Prescription.objects.update_or_create(
            rx_code=doc["rx_code"],
            defaults={
                "user": u,
                "doctor_name": doc.get("doctor_name") or "",
                "hospital_name": doc.get("hospital_name") or "",
                "diagnosis": doc.get("diagnosis") or "",
                "medicines_list": doc.get("medicines_list") or [],
                "medicines_summary": doc.get("medicines_summary") or "",
                "issued_date": doc.get("issued_date") or "",
                "notes": doc.get("notes") or "",
            },
        )
        restored += 1

    for doc in db["bed_bookings"].find():
        h = hosp_id_map.get(doc.get("hospital_id"))
        if not h or not doc.get("booking_code"):
            continue
        BedBooking.objects.update_or_create(
            booking_code=doc["booking_code"],
            defaults={
                "user": user_id_map.get(doc.get("user_id")) if doc.get("user_id") else None,
                "hospital": h,
                "patient_name": doc.get("patient_name") or "Patient",
                "patient_phone": doc.get("patient_phone") or "",
                "ward_type": doc.get("ward_type") or "general",
                "daily_rate_inr": doc.get("daily_rate_inr") or 1500,
                "estimated_days": doc.get("estimated_days") or 1,
                "total_estimated_inr": doc.get("total_estimated_inr") or 1500,
                "admission_date": doc.get("admission_date") or "",
                "status": doc.get("status") or "reserved",
                "notes": doc.get("notes") or "",
            },
        )
        restored += 1

    for doc in db["blood_requests"].find():
        BloodRequest.objects.create(
            hospital=hosp_id_map.get(doc.get("hospital_id")) if doc.get("hospital_id") else None,
            hospital_name=doc.get("hospital_name") or "Partner Hospital",
            blood_type=doc.get("blood_type") or "O+",
            units_needed=doc.get("units_needed") or 1,
            urgency=doc.get("urgency") or "urgent",
            status=doc.get("status") or "open",
            contact_phone=doc.get("contact_phone") or "",
            notes=doc.get("notes") or "",
            requested_by=(
                user_id_map.get(doc.get("requested_by_id"))
                if doc.get("requested_by_id")
                else None
            ),
        )
        restored += 1

    for doc in db["ambulance_dispatches"].find():
        if not doc.get("dispatch_id"):
            continue
        AmbulanceDispatch.objects.update_or_create(
            dispatch_id=doc["dispatch_id"],
            defaults={
                "patient_id": doc.get("patient_id") or "",
                "ambulance_id": doc.get("ambulance_id") or "",
                "status": doc.get("status") or "DISPATCHED",
                "eta_minutes": doc.get("eta_minutes") or 5,
                "destination": doc.get("destination") or "",
                "latitude": doc.get("latitude") or 31.3260,
                "longitude": doc.get("longitude") or 75.5762,
                "address": doc.get("address") or "",
            },
        )
        restored += 1

    logger.info("Restored %d records from MongoDB `%s`.", restored, MONGO_DB_NAME)
    return restored


def sync_user_from_mongo(email=None, user_id=None):
    """
    Synchronize a single user and their clinical records on-demand from `MedicalDjango`.
    Solves warm serverless worker drift when another container registered or updated the account.
    """
    db = get_mongo_db()
    if db is None:
        return None

    from django.contrib.auth.models import Group
    from .models import (
        Appointment,
        BedBooking,
        HealthMetric,
        Hospital,
        MedicalRecord,
        Prescription,
        Reminder,
        User,
    )

    doc = None
    normalized_email = (email or "").strip().lower()
    if normalized_email:
        doc = db["users"].find_one({"email": normalized_email})
    if doc is None and user_id is not None:
        try:
            doc = db["users"].find_one({"sql_id": int(user_id)})
        except (TypeError, ValueError):
            doc = None
    if not doc:
        return None

    doc_email = (doc.get("email") or "").strip().lower()
    if not doc_email:
        return None

    dob_raw = doc.get("date_of_birth")
    dob_val = None
    if dob_raw:
        try:
            dob_val = date.fromisoformat(str(dob_raw).split("T")[0])
        except ValueError:
            dob_val = None

    u, created = User.objects.update_or_create(
        email=doc_email,
        defaults={
            "name": doc.get("name") or doc_email.split("@")[0],
            "password": doc.get("password_hash") or "",
            "role": doc.get("role") or "patient",
            "phone": doc.get("phone") or "",
            "height": doc.get("height"),
            "weight": doc.get("weight"),
            "blood_type": doc.get("blood_type") or "",
            "date_of_birth": dob_val,
            "address": doc.get("address") or "",
            "emergency_contact": doc.get("emergency_contact") or "",
            "medical_conditions": doc.get("medical_conditions") or [],
            "allergies": doc.get("allergies") or [],
            "is_active": doc.get("is_active", True),
            "is_staff": doc.get("is_staff", False),
            "is_superuser": doc.get("is_superuser", False),
        },
    )
    for g_name in doc.get("groups") or []:
        grp, _ = Group.objects.get_or_create(name=g_name)
        u.groups.add(grp)

    mongo_uid = doc.get("sql_id")
    if mongo_uid is not None:
        try:
            uid_int = int(mongo_uid)
        except (TypeError, ValueError):
            uid_int = None
        if uid_int is not None:
            if Appointment.objects.filter(user=u).count() == 0:
                for a_doc in db["appointments"].find({"user_id": uid_int}):
                    Appointment.objects.create(
                        user=u,
                        doctor_name=a_doc.get("doctor_name") or "Specialist",
                        specialization=a_doc.get("specialization") or "General Physician",
                        hospital=a_doc.get("hospital") or "",
                        date=a_doc.get("date") or "",
                        time=a_doc.get("time") or "",
                        type=a_doc.get("type") or "Consultation",
                        notes=a_doc.get("notes") or "",
                        status=a_doc.get("status") or "pending",
                        staff_notes=a_doc.get("staff_notes") or "",
                    )
            if MedicalRecord.objects.filter(user=u).count() == 0:
                for r_doc in db["medical_records"].find({"user_id": uid_int}):
                    raw_b64 = r_doc.get("attachment_data_b64") or ""
                    attachment_bytes = (
                        base64.b64decode(raw_b64.encode("ascii")) if raw_b64 else None
                    )
                    MedicalRecord.objects.create(
                        user=u,
                        title=r_doc.get("title") or "Clinical Record",
                        date=r_doc.get("date") or "",
                        type=r_doc.get("type") or "other",
                        doctor=r_doc.get("doctor") or "",
                        hospital=r_doc.get("hospital") or "",
                        notes=r_doc.get("notes") or "",
                        file_url=r_doc.get("file_url") or "",
                        attachment_name=r_doc.get("attachment_name") or "",
                        attachment_mime=r_doc.get("attachment_mime") or "",
                        attachment_size=r_doc.get("attachment_size") or 0,
                        attachment_data=attachment_bytes,
                    )
            if HealthMetric.objects.filter(user=u).count() == 0:
                for m_doc in db["health_metrics"].find({"user_id": uid_int}):
                    HealthMetric.objects.create(
                        user=u,
                        heart_rate=m_doc.get("heart_rate"),
                        blood_pressure_systolic=m_doc.get("blood_pressure_systolic"),
                        blood_pressure_diastolic=m_doc.get("blood_pressure_diastolic"),
                        blood_sugar=m_doc.get("blood_sugar"),
                        weight=m_doc.get("weight"),
                        height=m_doc.get("height"),
                        temperature=m_doc.get("temperature"),
                        oxygen_level=m_doc.get("oxygen_level"),
                        notes=m_doc.get("notes") or "",
                    )
            if Reminder.objects.filter(user=u).count() == 0:
                for rem_doc in db["reminders"].find({"user_id": uid_int}):
                    Reminder.objects.create(
                        user=u,
                        name=rem_doc.get("name") or "Medicine",
                        dosage=rem_doc.get("dosage") or "",
                        time=rem_doc.get("time") or "09:00",
                        frequency=rem_doc.get("frequency") or "daily",
                        notes=rem_doc.get("notes") or "",
                        taken=rem_doc.get("taken", False),
                        is_active=rem_doc.get("is_active", True),
                    )
            for rx_doc in db["prescriptions"].find({"user_id": uid_int}):
                if not rx_doc.get("rx_code"):
                    continue
                Prescription.objects.update_or_create(
                    rx_code=rx_doc["rx_code"],
                    defaults={
                        "user": u,
                        "doctor_name": rx_doc.get("doctor_name") or "",
                        "hospital_name": rx_doc.get("hospital_name") or "",
                        "diagnosis": rx_doc.get("diagnosis") or "",
                        "medicines_list": rx_doc.get("medicines_list") or [],
                        "medicines_summary": rx_doc.get("medicines_summary") or "",
                        "issued_date": rx_doc.get("issued_date") or "",
                        "notes": rx_doc.get("notes") or "",
                    },
                )
            for bk_doc in db["bed_bookings"].find({"user_id": uid_int}):
                if not bk_doc.get("booking_code"):
                    continue
                hosp = Hospital.objects.filter(id=bk_doc.get("hospital_id")).first() or Hospital.objects.first()
                if hosp:
                    BedBooking.objects.update_or_create(
                        booking_code=bk_doc["booking_code"],
                        defaults={
                            "user": u,
                            "hospital": hosp,
                            "patient_name": bk_doc.get("patient_name") or u.name,
                            "patient_phone": bk_doc.get("patient_phone") or u.phone,
                            "ward_type": bk_doc.get("ward_type") or "general",
                            "daily_rate_inr": bk_doc.get("daily_rate_inr") or 1500,
                            "estimated_days": bk_doc.get("estimated_days") or 1,
                            "total_estimated_inr": bk_doc.get("total_estimated_inr") or 1500,
                            "admission_date": bk_doc.get("admission_date") or "",
                            "status": bk_doc.get("status") or "reserved",
                            "notes": bk_doc.get("notes") or "",
                        },
                    )
    return u
