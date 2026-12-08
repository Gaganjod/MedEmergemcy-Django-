"""Serializers matching the exact camelCase JSON contracts used by the React frontend."""

from rest_framework import serializers
from .models import (
    DEFAULT_WARD_RATES,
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
    normalize_ward_rates,
)


def serialize_user_summary(user: User) -> dict:
    return {
        "id": str(user.id),
        "_id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role,
    }


def serialize_user_profile(user: User) -> dict:
    token_portal = getattr(user, "_token_portal", None)
    effective_role = "patient" if token_portal == "patient" else user.role
    active_portal = (
        token_portal
        if token_portal in {"patient", "staff"}
        else ("staff" if effective_role in {"doctor", "hospital", "admin"} else "patient")
    )
    return {
        "id": str(user.id),
        "_id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": effective_role,
        "activePortal": active_portal,
        "phone": user.phone,
        "height": user.height,
        "weight": user.weight,
        "bloodType": user.blood_type,
        "dateOfBirth": user.date_of_birth.isoformat() if user.date_of_birth else None,
        "address": user.address,
        "emergencyContact": user.emergency_contact,
        "medicalConditions": user.medical_conditions or [],
        "allergies": user.allergies or [],
        "createdAt": user.created_at.isoformat() if user.created_at else None,
        "updatedAt": user.updated_at.isoformat() if user.updated_at else None,
    }


def serialize_hospital(hospital: Hospital, distance=None) -> dict:
    ward_rates = normalize_ward_rates(hospital.ward_rates)
    data = {
        "id": str(hospital.id),
        "_id": str(hospital.id),
        "name": hospital.name,
        "address": hospital.address,
        "latitude": hospital.latitude,
        "longitude": hospital.longitude,
        "location": {"lat": hospital.latitude, "lng": hospital.longitude},
        "phone": hospital.phone,
        "email": hospital.email,
        "specializations": hospital.specializations or [],
        "wardRates": ward_rates,
        "startingBedPriceInr": min(ward_rates.values()) if ward_rates else DEFAULT_WARD_RATES["general"],
        "rating": hospital.rating,
        "totalRatings": 120,
        "waitTime": hospital.wait_time,
        "availableBeds": hospital.available_beds,
        "totalBeds": hospital.total_beds,
        "occupiedBeds": max(0, hospital.total_beds - hospital.available_beds),
        "ambulanceCount": hospital.ambulance_count,
        "isEmergencyAvailable": hospital.is_emergency_available,
    }
    if distance is not None:
        data["distance"] = distance
    return data


def serialize_ambulance(ambulance: Ambulance) -> dict:
    return {
        "id": str(ambulance.id),
        "_id": str(ambulance.id),
        "vehicleNumber": ambulance.vehicle_number,
        "driverName": ambulance.driver_name,
        "driverPhone": ambulance.driver_phone,
        "status": ambulance.status,
        "vehicleType": ambulance.vehicle_type,
        "currentLocation": (
            {"lat": ambulance.latitude, "lng": ambulance.longitude}
            if ambulance.latitude is not None and ambulance.longitude is not None
            else None
        ),
        "isActive": ambulance.is_active,
    }


def build_ambulance_map(emergencies) -> dict:
    """Batch-fetch ambulances referenced by an iterable of Emergency rows (avoids N+1 queries)."""
    vehicle_numbers = {
        e.assigned_ambulance_id for e in emergencies if getattr(e, "assigned_ambulance_id", None)
    }
    if not vehicle_numbers:
        return {}
    return {
        a.vehicle_number: a
        for a in Ambulance.objects.filter(vehicle_number__in=vehicle_numbers)
    }


def serialize_emergency(emergency: Emergency, ambulance_map=None) -> dict:
    assigned_ambulance = None
    if emergency.assigned_ambulance_id:
        if ambulance_map is not None:
            amb = ambulance_map.get(emergency.assigned_ambulance_id)
        else:
            amb = Ambulance.objects.filter(vehicle_number=emergency.assigned_ambulance_id).first()
        if amb:
            assigned_ambulance = serialize_ambulance(amb)
    return {
        "id": str(emergency.id),
        "_id": str(emergency.id),
        "patientId": str(emergency.patient_id) if emergency.patient_id else None,
        "patientName": emergency.patient_name,
        "patientPhone": emergency.patient_phone,
        "emergencyType": emergency.emergency_type,
        "symptoms": emergency.symptoms or [],
        "location": {
            "lat": emergency.latitude,
            "lng": emergency.longitude,
            "address": emergency.address,
        },
        "status": emergency.status,
        "priority": emergency.priority,
        "triageNotes": emergency.triage_notes,
        "triagedBy": emergency.triaged_by.name if emergency.triaged_by else None,
        "assignedHospitalId": (
            serialize_hospital(emergency.assigned_hospital)
            if emergency.assigned_hospital
            else None
        ),
        "assignedAmbulanceId": emergency.assigned_ambulance_id or None,
        "assignedAmbulance": assigned_ambulance,
        "estimatedArrival": emergency.estimated_arrival,
        "notes": emergency.notes,
        "createdAt": emergency.created_at.isoformat() if emergency.created_at else None,
        "updatedAt": emergency.updated_at.isoformat() if emergency.updated_at else None,
    }


def serialize_dispatch(dispatch: AmbulanceDispatch) -> dict:
    return {
        "id": str(dispatch.id),
        "_id": str(dispatch.id),
        "dispatchId": dispatch.dispatch_id,
        "patientId": dispatch.patient_id,
        "ambulanceId": dispatch.ambulance_id,
        "status": dispatch.status,
        "dispatchedAt": dispatch.dispatched_at.isoformat() if dispatch.dispatched_at else None,
        "etaMinutes": dispatch.eta_minutes,
        "destination": dispatch.destination,
        "location": {
            "lat": dispatch.latitude,
            "lng": dispatch.longitude,
            "address": dispatch.address,
        },
    }


def serialize_appointment(appointment: Appointment) -> dict:
    return {
        "id": str(appointment.id),
        "_id": str(appointment.id),
        "userId": str(appointment.user_id),
        "patientName": appointment.user.name if appointment.user else "",
        "patientEmail": appointment.user.email if appointment.user else "",
        "patientPhone": appointment.user.phone if appointment.user else "",
        "doctorName": appointment.doctor_name,
        "specialization": appointment.specialization,
        "hospital": appointment.hospital,
        "date": appointment.date,
        "time": appointment.time,
        "type": appointment.type,
        "notes": appointment.notes,
        "status": appointment.status,
        "approvedBy": appointment.approved_by.name if appointment.approved_by else None,
        "staffNotes": appointment.staff_notes,
        "createdAt": appointment.created_at.isoformat() if appointment.created_at else None,
    }


def serialize_medical_record(record: MedicalRecord) -> dict:
    attachment_url = (
        f"/api/medical-records/{record.id}/file"
        if record.attachment_data
        else ""
    )
    return {
        "id": str(record.id),
        "_id": str(record.id),
        "userId": str(record.user_id),
        "title": record.title,
        "date": record.date,
        "type": record.type,
        "doctor": record.doctor,
        "hospital": record.hospital,
        "notes": record.notes,
        "fileUrl": record.file_url or attachment_url,
        "attachmentUrl": attachment_url,
        "attachmentName": record.attachment_name or "",
        "attachmentMime": record.attachment_mime or "",
        "attachmentSize": record.attachment_size or 0,
        "hasAttachment": bool(record.attachment_data),
        "createdAt": record.created_at.isoformat() if record.created_at else None,
    }


def serialize_health_metric(metric: HealthMetric) -> dict:
    return {
        "id": str(metric.id),
        "_id": str(metric.id),
        "userId": str(metric.user_id),
        "heartRate": metric.heart_rate,
        "bloodPressureSystolic": metric.blood_pressure_systolic,
        "bloodPressureDiastolic": metric.blood_pressure_diastolic,
        "bloodSugar": metric.blood_sugar,
        "weight": metric.weight,
        "height": metric.height,
        "temperature": metric.temperature,
        "oxygenLevel": metric.oxygen_level,
        "notes": metric.notes,
        "recordedAt": metric.recorded_at.isoformat() if metric.recorded_at else None,
    }


def serialize_reminder(reminder: Reminder) -> dict:
    return {
        "id": str(reminder.id),
        "_id": str(reminder.id),
        "userId": str(reminder.user_id),
        "name": reminder.name,
        "dosage": reminder.dosage,
        "time": reminder.time,
        "frequency": reminder.frequency,
        "notes": reminder.notes,
        "taken": reminder.taken,
        "takenAt": reminder.taken_at.isoformat() if reminder.taken_at else None,
        "isActive": reminder.is_active,
    }


def serialize_volunteer_donor(donor: VolunteerDonor) -> dict:
    return {
        "id": str(donor.id),
        "_id": str(donor.id),
        "name": donor.name,
        "phone": donor.phone,
        "bloodType": donor.blood_type,
        "isAvailable": donor.is_available,
        "totalDonations": donor.total_donations,
        "lastDonationDate": donor.last_donation_date,
        "city": donor.city,
    }


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True, trim_whitespace=False)
    name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True, default="")
    role = serializers.ChoiceField(
        choices=["patient", "doctor", "hospital", "admin"], required=False, default="patient"
    )


def serialize_medicine(med: Medicine) -> dict:
    return {
        "id": str(med.id),
        "_id": str(med.id),
        "name": med.name,
        "genericName": med.generic_name,
        "category": med.category,
        "dosage": med.dosage,
        "manufacturer": med.manufacturer,
        "priceInr": med.price_inr,
        "stockQty": med.stock_qty,
        "inStock": med.stock_qty > 0,
        "requiresPrescription": med.requires_prescription,
        "description": med.description,
    }


def serialize_prescription(rx: Prescription) -> dict:
    return {
        "id": str(rx.id),
        "_id": str(rx.id),
        "rxCode": rx.rx_code,
        "userId": str(rx.user_id),
        "patientName": rx.user.name if rx.user else "",
        "doctorName": rx.doctor_name,
        "hospitalName": rx.hospital_name,
        "diagnosis": rx.diagnosis,
        "medicinesList": rx.medicines_list or [],
        "medicinesSummary": rx.medicines_summary,
        "issuedDate": rx.issued_date,
        "notes": rx.notes,
        "createdAt": rx.created_at.isoformat() if rx.created_at else None,
    }


def serialize_bed_booking(booking: BedBooking) -> dict:
    hosp = booking.hospital
    return {
        "id": str(booking.id),
        "_id": str(booking.id),
        "bookingCode": booking.booking_code,
        "userId": str(booking.user_id) if booking.user_id else None,
        "hospitalId": str(booking.hospital_id),
        "hospitalName": hosp.name if hosp else "",
        "hospitalAddress": hosp.address if hosp else "",
        "hospitalPhone": hosp.phone if hosp else "",
        "hospitalLatitude": hosp.latitude if hosp else None,
        "hospitalLongitude": hosp.longitude if hosp else None,
        "patientName": booking.patient_name,
        "patientPhone": booking.patient_phone,
        "wardType": booking.ward_type,
        "wardLabel": booking.get_ward_type_display(),
        "dailyRateInr": booking.daily_rate_inr,
        "estimatedDays": booking.estimated_days,
        "totalEstimatedInr": booking.total_estimated_inr,
        "admissionDate": booking.admission_date,
        "status": booking.status,
        "notes": booking.notes,
        "createdAt": booking.created_at.isoformat() if booking.created_at else None,
    }


def serialize_doctor(doc: Doctor) -> dict:
    return {
        "id": str(doc.id),
        "_id": str(doc.id),
        "name": doc.name,
        "specialty": doc.specialty,
        "hospitalId": str(doc.hospital_id) if doc.hospital_id else None,
        "hospitalName": doc.hospital.name if doc.hospital else "Medicare+ Specialist Clinic",
        "availabilityStatus": doc.availability_status,
        "queueCount": doc.queue_count,
        "consultationFee": doc.consultation_fee,
        "experienceYears": doc.experience_years,
        "isAvailable": doc.is_available,
    }


def serialize_blood_request(req: BloodRequest, distance=None) -> dict:
    lat = req.hospital.latitude if req.hospital else 31.3260
    lng = req.hospital.longitude if req.hospital else 75.5762
    return {
        "id": str(req.id),
        "_id": str(req.id),
        "hospitalId": str(req.hospital_id) if req.hospital_id else None,
        "hospital": req.hospital_name,
        "bloodType": req.blood_type,
        "units": req.units_needed,
        "unitsNeeded": req.units_needed,
        "urgency": req.urgency,
        "status": req.status,
        "phone": req.contact_phone or (req.hospital.phone if req.hospital else "108"),
        "address": req.hospital.address if req.hospital else "Jalandhar, Punjab",
        "latitude": lat,
        "longitude": lng,
        "distance": f"{distance:.1f} km" if distance is not None else "Nearby",
        "notes": req.notes,
        "requestedBy": req.requested_by.name if req.requested_by else "Hospital Coordinator",
        "createdAt": req.created_at.isoformat() if req.created_at else None,
    }
