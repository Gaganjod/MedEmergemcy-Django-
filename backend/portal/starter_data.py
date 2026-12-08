"""Shared helper to seed starter health dashboard records for demo and new user accounts."""

from .models import (
    Appointment,
    BedBooking,
    HealthMetric,
    Hospital,
    MedicalRecord,
    Prescription,
    Reminder,
)


def seed_user_starter_data(target_user, hospitals_list=None) -> None:
    """Populate starter metrics, appointments, records, reminders, prescriptions & bed booking when empty."""
    if hospitals_list is None:
        hospitals_list = list(Hospital.objects.all())

    h1 = hospitals_list[0].name if len(hospitals_list) > 0 else "Patel Hospital, Jalandhar"
    h2 = hospitals_list[1].name if len(hospitals_list) > 1 else "NHS Hospital (Super Speciality)"
    h3 = hospitals_list[2].name if len(hospitals_list) > 2 else "SGL Charitable Hospital"

    if HealthMetric.objects.filter(user=target_user).count() == 0:
        HealthMetric.objects.create(
            user=target_user,
            heart_rate=74,
            blood_pressure_systolic=118,
            blood_pressure_diastolic=78,
            blood_sugar=96,
            weight=71.5,
            height=174.0,
            temperature=98.4,
            oxygen_level=99,
            notes="Resting baseline vitals recorded at clinic checkup.",
        )

    if Appointment.objects.filter(user=target_user).count() == 0:
        Appointment.objects.create(
            user=target_user,
            doctor_name="Dr. S. Iyer",
            specialization="Cardiology",
            hospital=h1,
            date="2026-11-28",
            time="10:30 AM",
            type="Consultation",
            notes="Routine blood pressure & ECG follow-up.",
            status="scheduled",
            staff_notes="Confirmed for Morning Cardiology OPD.",
        )
        Appointment.objects.create(
            user=target_user,
            doctor_name="Dr. A. Sharma",
            specialization="General Physician",
            hospital=h2,
            date="2026-12-03",
            time="04:15 PM",
            type="Follow-up",
            notes="Review lipid profile and seasonal immunity.",
            status="pending",
        )
        Appointment.objects.create(
            user=target_user,
            doctor_name="Dr. R. Mehta",
            specialization="Dermatology",
            hospital=h3,
            date="2026-11-18",
            time="11:00 AM",
            type="Checkup",
            notes="Completed seasonal skin screening.",
            status="completed",
        )

    if MedicalRecord.objects.filter(user=target_user).count() == 0:
        MedicalRecord.objects.create(
            user=target_user,
            title="12-Lead ECG Screening Report",
            date="2026-11-20",
            type="diagnostic",
            doctor="Dr. S. Iyer",
            hospital=h1,
            notes="Normal sinus rhythm; no acute ST-T changes.",
        )
        MedicalRecord.objects.create(
            user=target_user,
            title="Complete Blood Count & Lipid Profile",
            date="2026-11-14",
            type="lab_report",
            doctor="Dr. A. Sharma",
            hospital=h2,
            notes="Hemoglobin 14.2 g/dL, fasting sugar 96 mg/dL.",
        )
        MedicalRecord.objects.create(
            user=target_user,
            title="Influenza & Tetanus Booster",
            date="2026-10-29",
            type="vaccination",
            doctor="Dr. N. Kapoor",
            hospital=h3,
            notes="Routine annual immunization updated.",
        )

    if Reminder.objects.filter(user=target_user).count() == 0:
        Reminder.objects.create(
            user=target_user,
            name="Ecosprin 75",
            dosage="75 mg",
            time="08:00 AM",
            frequency="daily",
            notes="After breakfast",
            taken=True,
        )
        Reminder.objects.create(
            user=target_user,
            name="Dolo 650 (Paracetamol)",
            dosage="650 mg",
            time="01:00 PM",
            frequency="daily",
            notes="Take if mild fever persists",
            taken=False,
        )
        Reminder.objects.create(
            user=target_user,
            name="Atorva 20",
            dosage="20 mg",
            time="09:00 PM",
            frequency="daily",
            notes="Before bedtime",
            taken=False,
        )

    if Prescription.objects.filter(user=target_user).count() == 0:
        prefix = "10" if target_user.email == "patient@demo.com" else f"{target_user.id}0"
        sample_rxs = [
            {
                "rx_code": f"RX-2026-{prefix}1",
                "user": target_user,
                "doctor_name": "Dr. S. Iyer",
                "hospital_name": h1,
                "diagnosis": "Mild Hypertension & Chest Tightness",
                "medicines_list": [
                    {"name": "Ecosprin 75", "dosage": "75mg", "frequency": "Once daily", "duration": "30 days"},
                    {"name": "Atorva 20", "dosage": "20mg", "frequency": "Night", "duration": "30 days"},
                ],
                "medicines_summary": "Ecosprin 75, Atorva 20",
                "issued_date": "2026-11-20",
                "notes": "Monitor BP morning and evening; follow-up in 2 weeks.",
            },
            {
                "rx_code": f"RX-2026-{prefix}2",
                "user": target_user,
                "doctor_name": "Dr. A. Sharma",
                "hospital_name": h2,
                "diagnosis": "Acute Viral Fever & Bronchitis",
                "medicines_list": [
                    {"name": "Dolo 650 (Paracetamol)", "dosage": "650mg", "frequency": "SOS 8hr", "duration": "5 days"},
                    {"name": "Azithral 500", "dosage": "500mg", "frequency": "Once daily", "duration": "3 days"},
                    {"name": "Electral ORS Powder", "dosage": "1 sachet", "frequency": "Twice daily", "duration": "3 days"},
                ],
                "medicines_summary": "Dolo 650 (Paracetamol), Azithral 500, Electral ORS Powder",
                "issued_date": "2026-11-24",
                "notes": "Maintain hydration; visit ER if fever persists beyond 72 hours.",
            },
            {
                "rx_code": f"RX-2026-{prefix}3",
                "user": target_user,
                "doctor_name": "Dr. R. Mehta",
                "hospital_name": h3,
                "diagnosis": "Seasonal Asthma & Allergy",
                "medicines_list": [
                    {"name": "Asthalin Inhaler", "dosage": "2 puffs", "frequency": "As needed", "duration": "30 days"},
                ],
                "medicines_summary": "Asthalin Inhaler",
                "issued_date": "2026-11-25",
                "notes": "Keep rescue inhaler accessible during outdoor activity.",
            },
        ]
        for rx in sample_rxs:
            Prescription.objects.get_or_create(rx_code=rx["rx_code"], defaults=rx)

    if BedBooking.objects.filter(user=target_user).count() == 0 and hospitals_list:
        b_code = "BED-2026-101" if target_user.email == "patient@demo.com" else f"BED-2026-{target_user.id}01"
        starter_hosp = hospitals_list[0]
        general_rate = starter_hosp.get_ward_rate("general")
        BedBooking.objects.get_or_create(
            booking_code=b_code,
            defaults={
                "user": target_user,
                "hospital": starter_hosp,
                "patient_name": target_user.name,
                "patient_phone": target_user.phone or "+91-9876543210",
                "ward_type": "general",
                "daily_rate_inr": general_rate,
                "estimated_days": 1,
                "total_estimated_inr": general_rate,
                "admission_date": "2026-11-29",
                "status": "reserved",
                "notes": "Pre-booked observation ward.",
            },
        )
