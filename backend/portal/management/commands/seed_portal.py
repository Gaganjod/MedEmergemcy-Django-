"""Django management command to seed demo users, groups, permissions, hospitals, ambulances, and blood donors."""

from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand

from portal.models import (
    Ambulance,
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
from portal.mongo_sync import sync_all_portal_data
from portal.starter_data import seed_user_starter_data
from portal.views import INDIAN_AMBULANCE_DRIVERS, INDIAN_DONORS, SEED_HOSPITALS


SEED_MEDICINES = [
    {
        "name": "Dolo 650 (Paracetamol)",
        "generic_name": "Paracetamol IP 650mg",
        "category": "Pain Relief",
        "dosage": "650 mg Tablet",
        "manufacturer": "Micro Labs",
        "price_inr": 34.0,
        "stock_qty": 240,
        "requires_prescription": False,
        "description": "Fast relief from fever, body pain, and post-vaccination discomfort.",
    },
    {
        "name": "Ecosprin 75",
        "generic_name": "Aspirin 75mg",
        "category": "Cardiac",
        "dosage": "75 mg Tablet",
        "manufacturer": "USV Pvt Ltd",
        "price_inr": 18.0,
        "stock_qty": 180,
        "requires_prescription": True,
        "description": "Antiplatelet cardioprotective tablet often used in cardiac care.",
    },
    {
        "name": "Azithral 500",
        "generic_name": "Azithromycin 500mg",
        "category": "Antibiotic",
        "dosage": "500 mg Tablet",
        "manufacturer": "Alembic Pharma",
        "price_inr": 119.0,
        "stock_qty": 95,
        "requires_prescription": True,
        "description": "Broad-spectrum macrolide antibiotic for respiratory infections.",
    },
    {
        "name": "Glycomet 500 SR",
        "generic_name": "Metformin Hydrochloride 500mg",
        "category": "Diabetes",
        "dosage": "500 mg SR Tablet",
        "manufacturer": "USV Pvt Ltd",
        "price_inr": 45.0,
        "stock_qty": 160,
        "requires_prescription": True,
        "description": "Sustained-release blood glucose control therapy for type-2 diabetes.",
    },
    {
        "name": "Asthalin Inhaler",
        "generic_name": "Salbutamol 100mcg",
        "category": "Respiratory",
        "dosage": "100 mcg Metered Inhaler",
        "manufacturer": "Cipla",
        "price_inr": 165.0,
        "stock_qty": 48,
        "requires_prescription": True,
        "description": "Rapid bronchodilator inhaler for acute asthma & breathing distress.",
    },
    {
        "name": "Electral ORS Powder",
        "generic_name": "WHO Oral Rehydration Salts",
        "category": "First Aid",
        "dosage": "21.8 g Sachet",
        "manufacturer": "FDC Limited",
        "price_inr": 22.0,
        "stock_qty": 310,
        "requires_prescription": False,
        "description": "Instant electrolyte rehydration formula for dehydration & heat exhaustion.",
    },
    {
        "name": "Atorva 20",
        "generic_name": "Atorvastatin 20mg",
        "category": "Cardiac",
        "dosage": "20 mg Tablet",
        "manufacturer": "Zydus Lifesciences",
        "price_inr": 140.0,
        "stock_qty": 75,
        "requires_prescription": True,
        "description": "Lipid-lowering statin prescribed for cholesterol and cardiovascular prevention.",
    },
    {
        "name": "Betadine Antiseptic Solution",
        "generic_name": "Povidone-Iodine 5% w/v",
        "category": "First Aid",
        "dosage": "100 ml Bottle",
        "manufacturer": "Win-Medicare",
        "price_inr": 115.0,
        "stock_qty": 14,
        "requires_prescription": False,
        "description": "Topical surgical antiseptic for emergency cuts, burns, and wounds.",
    },
]

SEED_DOCTORS = [
    {"name": "Dr. A. Sharma", "specialty": "General Physician", "availability_status": "Next available", "queue_count": 1, "consultation_fee": 400, "experience_years": 11},
    {"name": "Dr. R. Mehta", "specialty": "Dermatology", "availability_status": "Queue updates", "queue_count": 3, "consultation_fee": 600, "experience_years": 9},
    {"name": "Dr. S. Iyer", "specialty": "Cardiology", "availability_status": "Follow-ups", "queue_count": 2, "consultation_fee": 900, "experience_years": 15},
    {"name": "Dr. N. Kapoor", "specialty": "Pediatrics", "availability_status": "Next available", "queue_count": 1, "consultation_fee": 500, "experience_years": 10},
    {"name": "Dr. V. Nair", "specialty": "Orthopedics", "availability_status": "Queue updates", "queue_count": 4, "consultation_fee": 750, "experience_years": 13},
    {"name": "Dr. P. Rao", "specialty": "Mental Wellness", "availability_status": "Follow-ups", "queue_count": 2, "consultation_fee": 700, "experience_years": 8},
]


SEED_BLOOD_BANKS = [
    {
        "code": "BB-PB-JAL-01",
        "name": "Civil Hospital Regional Blood Centre",
        "address": "GT Road, Civil Lines, Jalandhar, Punjab 144001",
        "phone": "+91-181-222-4505",
        "email": "bloodbank.civiljalandhar@punjabhealth.in",
        "category": "Government",
        "latitude": 31.3268,
        "longitude": 75.5734,
        "stock_units": {"A+": 16, "A-": 4, "B+": 22, "B-": 5, "AB+": 8, "AB-": 2, "O+": 24, "O-": 6},
    },
    {
        "code": "BB-PB-JAL-02",
        "name": "Patel Hospital Transfusion Medicine Unit",
        "address": "Civil Lines, Jalandhar, Punjab 144001",
        "phone": "+91-181-204-1050",
        "email": "bloodbank@patelhospital.com",
        "category": "Hospital",
        "latitude": 31.3249,
        "longitude": 75.5768,
        "stock_units": {"A+": 12, "A-": 3, "B+": 18, "B-": 4, "AB+": 6, "AB-": 2, "O+": 15, "O-": 5},
    },
    {
        "code": "BB-PB-JAL-03",
        "name": "Indian Red Cross Blood Centre Jalandhar",
        "address": "Lajpat Nagar Red Cross Bhawan, Jalandhar, Punjab 144001",
        "phone": "+91-181-222-5621",
        "email": "redcross.jalandhar@indianredcross.org",
        "category": "Red Cross",
        "latitude": 31.3189,
        "longitude": 75.5812,
        "stock_units": {"A+": 14, "A-": 5, "B+": 19, "B-": 4, "AB+": 7, "AB-": 3, "O+": 21, "O-": 7},
    },
    {
        "code": "BB-PB-PHG-04",
        "name": "Phagwara Civil & Trauma Blood Storage Unit",
        "address": "Hargobind Nagar, Phagwara, Punjab 144401",
        "phone": "+91-1824-260-310",
        "email": "bloodunit.phagwara@punjabhealth.in",
        "category": "Government",
        "latitude": 31.2240,
        "longitude": 75.7708,
        "stock_units": {"A+": 9, "A-": 2, "B+": 13, "B-": 3, "AB+": 5, "AB-": 1, "O+": 14, "O-": 4},
    },
    {
        "code": "BB-PB-JAL-05",
        "name": "SGL Charitable Blood Bank",
        "address": "Garha Road, Subhanpur Link, Jalandhar, Punjab 144022",
        "phone": "+91-181-244-0900",
        "email": "bloodbank@sglhospital.org",
        "category": "Charitable",
        "latitude": 31.3095,
        "longitude": 75.5798,
        "stock_units": {"A+": 11, "A-": 3, "B+": 15, "B-": 3, "AB+": 6, "AB-": 2, "O+": 17, "O-": 4},
    },
]

SEED_BLOOD_CAMPS = [
    {
        "camp_code": "CAMP-PB-2026-01",
        "name": "Jalandhar District Voluntary Blood Drive",
        "venue": "Red Cross Bhawan, Lajpat Nagar, Jalandhar",
        "phone": "+91-181-222-5621",
        "conducted_by": "Indian Red Cross Society, Jalandhar",
        "organized_by": "District Health & Transfusion Council",
        "time_window": "09:30-16:30",
        "camp_date": "2026-12-18",
        "latitude": 31.3189,
        "longitude": 75.5812,
    },
    {
        "camp_code": "CAMP-PB-2026-02",
        "name": "Campus & Community Emergency Donor Camp",
        "venue": "Student Activity Wing, NH-44 GT Road, Phagwara",
        "phone": "+91-1824-260-200",
        "conducted_by": "Civil Hospital Jalandhar Blood Unit",
        "organized_by": "Punjab Voluntary Blood Donors Network",
        "time_window": "10:00-17:00",
        "camp_date": "2026-12-22",
        "latitude": 31.2554,
        "longitude": 75.7049,
    },
    {
        "camp_code": "CAMP-PB-2026-03",
        "name": "Model Town Platelet & Rare Type Screening Camp",
        "venue": "Community Health Hall, Model Town, Jalandhar",
        "phone": "+91-181-244-0900",
        "conducted_by": "SGL Charitable Blood Bank",
        "organized_by": "Jalandhar Care Alliance",
        "time_window": "09:00-14:30",
        "camp_date": "2026-12-29",
        "latitude": 31.3105,
        "longitude": 75.5769,
    },
]


class Command(BaseCommand):
    help = "Seed initial Medical Emergency Portal data, Django Groups, and Permissions"

    def handle(self, *args, **options):
        patient_group, _ = Group.objects.get_or_create(name="Patients")
        staff_group, _ = Group.objects.get_or_create(name="HospitalStaff")
        admin_group, _ = Group.objects.get_or_create(name="Administrators")

        # Assign model permissions to Django Groups (Unit V: Users, Groups & Permissions)
        emergency_ct = ContentType.objects.get_for_model(Emergency)
        record_ct = ContentType.objects.get_for_model(MedicalRecord)
        hospital_ct = ContentType.objects.get_for_model(Hospital)
        booking_ct = ContentType.objects.get_for_model(BedBooking)
        prescription_ct = ContentType.objects.get_for_model(Prescription)

        patient_perms = Permission.objects.filter(
            content_type__in=[emergency_ct, record_ct, booking_ct, prescription_ct],
            codename__in=[
                "add_emergency",
                "view_emergency",
                "add_medicalrecord",
                "view_medicalrecord",
                "add_bedbooking",
                "view_bedbooking",
                "view_prescription",
            ],
        )
        patient_group.permissions.set(patient_perms)

        staff_perms = Permission.objects.filter(
            content_type__in=[emergency_ct, hospital_ct, booking_ct, prescription_ct]
        )
        staff_group.permissions.set(staff_perms)
        admin_group.permissions.set(Permission.objects.all())

        patient_user, created_p = User.objects.get_or_create(
            email="patient@demo.com",
            defaults={
                "name": "John Patient",
                "role": "patient",
                "phone": "+91-9876543210",
                "blood_type": "O+",
                "address": "Jalandhar, Punjab",
                "emergency_contact": "+91-9876500000",
            },
        )
        if created_p:
            patient_user.set_password("demo123")
            patient_user.save()
        patient_user.groups.add(patient_group)

        staff_user, created_s = User.objects.get_or_create(
            email="staff@demo.com",
            defaults={
                "name": "Dr. Ananya Sharma",
                "role": "doctor",
                "phone": "+91-9811100222",
                "is_staff": True,
            },
        )
        if created_s:
            staff_user.set_password("demo123")
            staff_user.save()
        staff_user.groups.add(staff_group)

        admin_user, created_a = User.objects.get_or_create(
            email="admin@demo.com",
            defaults={
                "name": "System Admin",
                "role": "admin",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created_a:
            admin_user.set_password("demo123")
            admin_user.save()
        admin_user.groups.add(admin_group)

        created_hospitals = []
        for item in SEED_HOSPITALS:
            hosp_obj, _ = Hospital.objects.get_or_create(
                name=item["name"],
                defaults=item,
            )
            if not hosp_obj.ward_rates and item.get("ward_rates"):
                hosp_obj.ward_rates = item["ward_rates"]
                hosp_obj.save(update_fields=["ward_rates", "updated_at"])
            created_hospitals.append(hosp_obj)

        legacy_addresses = [
            "123 Healthcare Avenue, Medical District",
            "456 Wellness Boulevard, Downtown",
            "789 Care Street, Eastside",
        ]
        legacy_qs = Hospital.objects.filter(address__in=legacy_addresses)
        if legacy_qs.exists() and created_hospitals:
            fallback_hosp = created_hospitals[0]
            Emergency.objects.filter(assigned_hospital__in=legacy_qs).update(assigned_hospital=fallback_hosp)
            BedBooking.objects.filter(hospital__in=legacy_qs).update(hospital=fallback_hosp)
            Doctor.objects.filter(hospital__in=legacy_qs).update(hospital=fallback_hosp)
            legacy_qs.delete()

        if Ambulance.objects.count() == 0:
            locations = [
                (31.3260, 75.5762),
                (31.3186, 75.5766),
                (31.3095, 75.5798),
                (31.2554, 75.7049),
            ]
            for idx, drv in enumerate(INDIAN_AMBULANCE_DRIVERS):
                lat, lng = locations[idx % len(locations)]
                Ambulance.objects.create(
                    vehicle_number=drv["vehicle_number"],
                    driver_name=drv["driver_name"],
                    driver_phone=drv["driver_phone"],
                    vehicle_type=drv["vehicle_type"],
                    status="available" if idx % 3 != 2 else "busy",
                    latitude=lat,
                    longitude=lng,
                    is_active=True,
                )

        if VolunteerDonor.objects.count() == 0:
            for donor in INDIAN_DONORS:
                VolunteerDonor.objects.create(**donor, is_available=True)

        for bank in SEED_BLOOD_BANKS:
            BloodBankCenter.objects.update_or_create(
                code=bank["code"],
                defaults={**bank, "is_active": True},
            )

        for camp in SEED_BLOOD_CAMPS:
            BloodCamp.objects.update_or_create(
                camp_code=camp["camp_code"],
                defaults={**camp, "is_active": True},
            )

        if Medicine.objects.count() == 0:
            for med in SEED_MEDICINES:
                Medicine.objects.create(**med)

        hospitals_list = list(Hospital.objects.all())
        if Doctor.objects.count() == 0:
            for idx, doc in enumerate(SEED_DOCTORS):
                hosp = hospitals_list[idx % len(hospitals_list)] if hospitals_list else None
                Doctor.objects.create(**doc, hospital=hosp, is_available=True)

        if Emergency.objects.count() == 0 and hospitals_list:
            Emergency.objects.create(
                patient=patient_user,
                patient_name="Rohan Verma",
                patient_phone="+91-98140-55112",
                emergency_type="cardiac",
                symptoms=["Chest Pain", "Shortness of breath"],
                latitude=31.2554,
                longitude=75.7049,
                address="Model Town, Phagwara",
                status="in_transit",
                priority="critical",
                assigned_hospital=hospitals_list[0],
                assigned_ambulance_id="PB-13-YZ-0124",
                estimated_arrival=6,
                triage_notes="Immediate ECG bay prepared.",
                triaged_by=staff_user,
            )
            Emergency.objects.create(
                patient=patient_user,
                patient_name="Meera Gill",
                patient_phone="+91-98760-11223",
                emergency_type="accident",
                symptoms=["Fracture", "Bleeding"],
                latitude=31.2580,
                longitude=75.7010,
                address="GT Road Near LPU Gate",
                status="accepted",
                priority="high",
                assigned_hospital=hospitals_list[min(1, len(hospitals_list) - 1)],
                estimated_arrival=11,
                triage_notes="Orthopedic team notified.",
                triaged_by=staff_user,
            )
            Emergency.objects.create(
                patient=patient_user,
                patient_name="Arjun Malhotra",
                patient_phone="+91-98550-77889",
                emergency_type="breathing",
                symptoms=["Wheezing"],
                latitude=31.2512,
                longitude=75.7088,
                address="Urban Estate Phase 2",
                status="pending",
                priority="medium",
                assigned_hospital=hospitals_list[0],
                estimated_arrival=15,
            )

        for target_user in User.objects.filter(role__in=["patient", "doctor"]):
            seed_user_starter_data(target_user, hospitals_list)

        if BloodRequest.objects.count() == 0 and hospitals_list:
            BloodRequest.objects.create(
                hospital=hospitals_list[0],
                hospital_name=hospitals_list[0].name,
                blood_type="O-",
                units_needed=2,
                urgency="critical",
                status="open",
                contact_phone=hospitals_list[0].phone,
                notes="Required urgently for Trauma Bay emergency surgery.",
                requested_by=staff_user,
            )
            BloodRequest.objects.create(
                hospital=hospitals_list[min(1, len(hospitals_list) - 1)],
                hospital_name=hospitals_list[min(1, len(hospitals_list) - 1)].name,
                blood_type="B+",
                units_needed=3,
                urgency="urgent",
                status="open",
                contact_phone=hospitals_list[min(1, len(hospitals_list) - 1)].phone,
                notes="Orthopedic ward cross-match requirement.",
                requested_by=staff_user,
            )
            BloodRequest.objects.create(
                hospital=hospitals_list[min(2, len(hospitals_list) - 1)],
                hospital_name=hospitals_list[min(2, len(hospitals_list) - 1)].name,
                blood_type="AB+",
                units_needed=1,
                urgency="normal",
                status="open",
                contact_phone=hospitals_list[min(2, len(hospitals_list) - 1)].phone,
                notes="Routine scheduled elective procedure reserve.",
                requested_by=staff_user,
            )

        if not Appointment.objects.filter(status="pending").exists() and hospitals_list:
            Appointment.objects.create(
                user=patient_user,
                doctor_name="Dr. V. Nair",
                specialization="Orthopedics",
                hospital=hospitals_list[0].name,
                date="2026-12-05",
                time="11:30 AM",
                type="Consultation",
                notes="Knee pain follow-up evaluation requested by patient.",
                status="pending",
            )

        synced_mongo = sync_all_portal_data()
        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete (Users, Staff, Groups/Permissions, Hospitals, Ambulances, Donors, Medicines, Prescriptions, Doctors, Queue; MongoDB synced docs: {synced_mongo})."
            )
        )
