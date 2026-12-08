"""Comprehensive API test suite for Django Medical Emergency Portal (TC-01 to TC-10)."""

import json

from rest_framework import status
from rest_framework.test import APITestCase

from portal.models import Ambulance, Hospital, User


class MedicalEmergencyAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="patient1@test.com",
            name="Test Patient",
            password="password123",
            role="patient",
        )
        self.other_user = User.objects.create_user(
            email="patient2@test.com",
            name="Other Patient",
            password="password123",
            role="patient",
        )
        Hospital.objects.create(
            name="City General Hospital",
            address="123 Healthcare Ave",
            latitude=31.2554,
            longitude=75.7049,
            phone="+91-1824-500100",
            email="contact@citygeneral.com",
            specializations=["Emergency Medicine", "Cardiology"],
            rating=4.8,
            wait_time=10,
            available_beds=20,
            total_beds=100,
            ambulance_count=5,
            is_emergency_available=True,
        )
        Ambulance.objects.create(
            vehicle_number="PB-13-YZ-0124",
            driver_name="Harpreet Singh",
            driver_phone="+91-98765-43222",
            vehicle_type="advanced",
            status="available",
            latitude=31.2554,
            longitude=75.7049,
        )

    def _auth_headers(self, email="patient1@test.com", password="password123"):
        resp = self.client.post(
            "/api/auth/login", {"email": email, "password": password}, format="json"
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        return {"HTTP_AUTHORIZATION": f"Bearer {resp.data['token']}"}

    def test_tc01_and_tc02_authentication(self):
        ok_resp = self.client.post(
            "/api/auth/login",
            {"email": "patient1@test.com", "password": "password123"},
            format="json",
        )
        self.assertEqual(ok_resp.status_code, status.HTTP_200_OK)
        self.assertIn("token", ok_resp.data)

        bad_resp = self.client.post(
            "/api/auth/login",
            {"email": "patient1@test.com", "password": "wrongpassword"},
            format="json",
        )
        self.assertEqual(bad_resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_tc03_sos_emergency_create_and_update(self):
        create_resp = self.client.post(
            "/api/emergency",
            {
                "patientName": "Gagan",
                "patientPhone": "9876543210",
                "emergencyType": "cardiac",
                "symptoms": ["Chest Pain"],
                "location": {"lat": 31.2554, "lng": 75.7049, "address": "LPU Campus"},
            },
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        eid = create_resp.data["emergency"]["id"]
        cancel_token = create_resp.data["cancelToken"]

        # Unauthenticated tampering without cancelToken/JWT is blocked
        unauth_patch = self.client.patch(
            "/api/emergency",
            {"id": eid, "status": "accepted"},
            format="json",
        )
        self.assertEqual(unauth_patch.status_code, status.HTTP_401_UNAUTHORIZED)

        # Guest cancelToken cannot escalate status to accepted
        escalate_patch = self.client.patch(
            "/api/emergency",
            {"id": eid, "status": "accepted", "cancelToken": cancel_token},
            format="json",
        )
        self.assertEqual(escalate_patch.status_code, status.HTTP_403_FORBIDDEN)

        # Staff user can accept & set ETA
        staff = User.objects.create_user(
            email="dispatch_doc@test.com", name="Dr. Dispatch", password="password123", role="doctor", is_staff=True
        )
        staff_headers = self._auth_headers("dispatch_doc@test.com", "password123")
        patch_resp = self.client.patch(
            "/api/emergency",
            {"id": eid, "status": "accepted", "estimatedArrival": 7},
            format="json",
            **staff_headers,
        )
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_resp.data["emergency"]["status"], "accepted")

        # Guest with valid cancelToken can cancel their own SOS
        guest_cancel = self.client.patch(
            "/api/emergency",
            {"id": eid, "status": "cancelled", "cancelToken": cancel_token},
            format="json",
        )
        self.assertEqual(guest_cancel.status_code, status.HTTP_200_OK)
        self.assertEqual(guest_cancel.data["emergency"]["status"], "cancelled")

    def test_tc04_nearby_hospitals_and_ambulances(self):
        hosp_resp = self.client.post(
            "/api/hospitals/nearby",
            {"latitude": 31.2554, "longitude": 75.7049, "radius": 5000},
            format="json",
        )
        self.assertEqual(hosp_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(hosp_resp.data["success"])
        self.assertGreaterEqual(len(hosp_resp.data["hospitals"]), 1)

        amb_resp = self.client.post(
            "/api/ambulances/nearby",
            {"latitude": 31.2554, "longitude": 75.7049},
            format="json",
        )
        self.assertEqual(amb_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(amb_resp.data["ambulances"][0]["vehicleNumber"], "PB-13-YZ-0124")

    def test_tc05_atomic_ambulance_dispatch(self):
        headers = self._auth_headers()
        resp = self.client.post(
            "/api/ambulance/dispatch",
            {
                "emergencyType": "cardiac",
                "location": {"lat": 31.2554, "lng": 75.7049, "address": "LPU Gate 1"},
                "severityLevel": "high",
            },
            format="json",
            **headers,
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data["dispatch"]["status"], "DISPATCHED")
        amb = Ambulance.objects.get(vehicle_number="PB-13-YZ-0124")
        self.assertEqual(amb.status, "on_route")

    def test_tc06_appointments_crud(self):
        headers = self._auth_headers()
        create_resp = self.client.post(
            "/api/appointments",
            {
                "doctorName": "Dr. Sarah Wilson",
                "specialization": "Cardiology",
                "hospital": "City General Hospital",
                "date": "2026-12-01",
                "time": "10:30",
            },
            format="json",
            **headers,
        )
        self.assertEqual(create_resp.status_code, status.HTTP_200_OK)
        aid = create_resp.data["appointment"]["_id"]

        put_resp = self.client.put(
            "/api/appointments",
            {"id": aid, "status": "completed"},
            format="json",
            **headers,
        )
        self.assertEqual(put_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(put_resp.data["appointment"]["status"], "completed")

        del_resp = self.client.delete(f"/api/appointments?id={aid}", **headers)
        self.assertEqual(del_resp.status_code, status.HTTP_200_OK)

    def test_tc07_and_tc08_medical_records_user_isolation(self):
        headers1 = self._auth_headers("patient1@test.com")
        headers2 = self._auth_headers("patient2@test.com")

        rec_resp = self.client.post(
            "/api/medical-records",
            {"title": "ECG Report", "date": "2026-11-20", "type": "diagnostic"},
            format="json",
            **headers1,
        )
        self.assertEqual(rec_resp.status_code, status.HTTP_200_OK)
        rid = rec_resp.data["record"]["_id"]

        list_user2 = self.client.get("/api/medical-records", **headers2)
        self.assertEqual(list_user2.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_user2.data["records"]), 0)

        delete_user2 = self.client.delete(f"/api/medical-records?id={rid}", **headers2)
        self.assertEqual(delete_user2.status_code, status.HTTP_404_NOT_FOUND)

    def test_tc09_and_tc10_metrics_reminders_and_donors(self):
        headers = self._auth_headers()
        metric_resp = self.client.post(
            "/api/health-metrics",
            {"heartRate": 74, "bloodPressureSystolic": 118, "bloodPressureDiastolic": 78, "bloodSugar": 95},
            format="json",
            **headers,
        )
        self.assertEqual(metric_resp.status_code, status.HTTP_201_CREATED)

        rem_resp = self.client.post(
            "/api/reminders",
            {"name": "Aspirin", "dosage": "75mg", "time": "08:00"},
            format="json",
            **headers,
        )
        self.assertEqual(rem_resp.status_code, status.HTTP_200_OK)
        rem_id = rem_resp.data["reminder"]["_id"]

        toggle_resp = self.client.put(
            "/api/reminders",
            {"id": rem_id, "taken": True},
            format="json",
            **headers,
        )
        self.assertTrue(toggle_resp.data["reminder"]["taken"])

        donor_resp = self.client.post(
            "/api/volunteer-donors",
            {"action": "register", "name": "Gagan", "phone": "+91-99999-11111", "bloodType": "O+"},
            format="json",
        )
        self.assertEqual(donor_resp.status_code, status.HTTP_200_OK)
        self.assertIn("_id", donor_resp.data["donor"])

        health_resp = self.client.get("/api/health")
        self.assertEqual(health_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(health_resp.data["backend"], "django")


from django.contrib.auth.models import Group
from django.core.management import call_command
from django.test import Client, TestCase, override_settings

from .models import Hospital, MedicalRecord, User


class SyllabusUnitsMVTTests(TestCase):
    """Covers INT253 Units I-VI: views/URLs/regex/404, DTL templates, CSRF/forms, ORM/groups, cookies/sessions/auth."""

    @classmethod
    def setUpTestData(cls):
        call_command("seed_portal")

    def test_unit2_views_params_regex_and_custom_404(self):
        # HttpResponse plain text view (with and without trailing slash)
        ping_slash = self.client.get("/django/ping/")
        self.assertEqual(ping_slash.status_code, 200)
        ping_no_slash = self.client.get("/django/ping")
        self.assertEqual(ping_no_slash.status_code, 200)

        # Path parameter <int:hospital_id>
        hospital = Hospital.objects.first()
        self.assertIsNotNone(hospital)
        detail = self.client.get(f"/django/hospitals/{hospital.id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertContains(detail, hospital.name)

        detail_no_slash = self.client.get(f"/django/hospitals/{hospital.id}")
        self.assertEqual(detail_no_slash.status_code, 200)

        # Regex URL for blood type + Cookie set
        donors_resp = self.client.get("/django/donors/O+/")
        self.assertEqual(donors_resp.status_code, 200)
        self.assertEqual(donors_resp.cookies["preferred_blood_type"].value, "O+")

        # Custom 404 handler when DEBUG=False
        with override_settings(DEBUG=False):
            missing = self.client.get("/non-existent-route-check-404/")
            self.assertEqual(missing.status_code, 404)
            self.assertTemplateUsed(missing, "portal/404.html")

    def test_unit3_templates_inheritance_and_session_counter(self):
        first = self.client.get("/django/")
        self.assertEqual(first.status_code, 200)
        self.assertTemplateUsed(first, "portal/base.html")
        self.assertTemplateUsed(first, "portal/home.html")
        self.assertEqual(self.client.session["django_visits"], 1)

        second = self.client.get("/django")
        self.assertEqual(second.status_code, 200)
        self.assertEqual(self.client.session["django_visits"], 2)

        hospitals_filtered = self.client.get("/django/hospitals/?q=City")
        self.assertEqual(hospitals_filtered.status_code, 200)

    def test_unit4_csrf_enforcement_form_validation_and_prg(self):
        csrf_client = Client(enforce_csrf_checks=True)
        no_csrf = csrf_client.post(
            "/django/emergency/",
            {
                "patient_name": "Gagan Sharma",
                "patient_phone": "+91-9876543210",
                "emergency_type": "cardiac",
                "address": "Model Town, Phagwara",
            },
        )
        self.assertEqual(no_csrf.status_code, 403)

        page = csrf_client.get("/django/emergency/")
        self.assertEqual(page.status_code, 200)
        self.assertContains(page, "csrfmiddlewaretoken")
        csrf_token = page.cookies["csrftoken"].value

        # Invalid short patient name fails clean_patient_name without redirecting
        invalid_post = csrf_client.post(
            "/django/emergency/",
            {
                "csrfmiddlewaretoken": csrf_token,
                "patient_name": "A",
                "patient_phone": "123",
                "emergency_type": "cardiac",
                "address": "Test",
            },
        )
        self.assertEqual(invalid_post.status_code, 200)

        # Valid submission succeeds with 302 POST-Redirect-GET
        valid_post = csrf_client.post(
            "/django/emergency/",
            {
                "csrfmiddlewaretoken": csrf_token,
                "patient_name": "Gagan Sharma",
                "patient_phone": "+91-9876543210",
                "emergency_type": "cardiac",
                "address": "Model Town, Phagwara",
            },
        )
        self.assertEqual(valid_post.status_code, 302)
        self.assertIn("/django/emergency/success/", valid_post.url)
        follow = csrf_client.get(valid_post.url)
        self.assertEqual(follow.status_code, 200)
        self.assertContains(follow, "Gagan Sharma")

    def test_unit5_and_unit6_groups_permissions_login_and_protected_records(self):
        self.assertTrue(Group.objects.filter(name="Patients").exists())
        self.assertTrue(Group.objects.filter(name="HospitalStaff").exists())
        self.assertTrue(Group.objects.filter(name="Administrators").exists())

        patient = User.objects.get(email="patient@demo.com")
        self.assertTrue(patient.groups.filter(name="Patients").exists())

        # @login_required redirects anonymous requests
        anon_records = self.client.get("/django/records/")
        self.assertEqual(anon_records.status_code, 302)
        self.assertIn("/django/login/", anon_records.url)

        # Session login + remember_me
        login_resp = self.client.post(
            "/django/login/",
            {
                "email": "patient@demo.com",
                "password": "demo123",
                "remember_me": True,
            },
        )
        self.assertEqual(login_resp.status_code, 302)

        authed_records = self.client.get("/django/records/")
        self.assertEqual(authed_records.status_code, 200)

        create_rec = self.client.post(
            "/django/records/",
            {
                "title": "Annual ECG Screening",
                "date": "2026-11-26",
                "type": "lab_report",
                "doctor": "Dr. Mehta",
                "hospital": "City General Hospital",
                "notes": "Normal sinus rhythm",
            },
        )
        self.assertEqual(create_rec.status_code, 302)
        self.assertTrue(MedicalRecord.objects.filter(user=patient, title="Annual ECG Screening").exists())

        logout_resp = self.client.get("/django/logout/")
        self.assertEqual(logout_resp.status_code, 302)
        after_logout = self.client.get("/django/records/")
        self.assertEqual(after_logout.status_code, 302)

    def test_hospital_bed_counts_and_update_workflow(self):
        # REST API exposes availableBeds, totalBeds, occupiedBeds
        api_list = self.client.get("/api/hospitals")
        self.assertEqual(api_list.status_code, 200)
        first_hosp = api_list.json()["hospitals"][0]
        self.assertIn("availableBeds", first_hosp)
        self.assertIn("totalBeds", first_hosp)
        self.assertIn("occupiedBeds", first_hosp)
        self.assertEqual(
            first_hosp["occupiedBeds"],
            max(0, first_hosp["totalBeds"] - first_hosp["availableBeds"]),
        )

        # Django MVT directory + ?beds_only=1 filter
        hospital = Hospital.objects.first()
        dir_resp = self.client.get("/django/hospitals/?beds_only=1")
        self.assertEqual(dir_resp.status_code, 200)
        self.assertContains(dir_resp, str(hospital.total_beds))

        # Validation rejects available_beds > total_beds without saving
        bad_update = self.client.post(
            f"/django/hospitals/{hospital.id}/",
            {"available_beds": 999, "total_beds": 100},
        )
        self.assertEqual(bad_update.status_code, 200)
        hospital.refresh_from_db()
        self.assertNotEqual(hospital.available_beds, 999)

        # Valid CSRF POST updates bed count and redirects
        csrf_client = Client(enforce_csrf_checks=True)
        detail_page = csrf_client.get(f"/django/hospitals/{hospital.id}/")
        self.assertEqual(detail_page.status_code, 200)
        token = detail_page.cookies["csrftoken"].value
        good_update = csrf_client.post(
            f"/django/hospitals/{hospital.id}/",
            {"csrfmiddlewaretoken": token, "available_beds": 55, "total_beds": 220},
        )
        self.assertEqual(good_update.status_code, 302)
        hospital.refresh_from_db()
        self.assertEqual(hospital.available_beds, 55)
        self.assertEqual(hospital.total_beds, 220)

    def test_medicine_prescription_bed_booking_specialists_and_queue_rbac(self):
        import json
        from .authentication import create_jwt_token
        from .models import BedBooking, Doctor, Emergency, Medicine, Prescription

        # 1. Medicine Search (API + MVT)
        self.assertGreaterEqual(Medicine.objects.count(), 5)
        med_api = self.client.get("/api/medicines?q=Paracetamol")
        self.assertEqual(med_api.status_code, 200)
        self.assertGreaterEqual(len(med_api.json()["medicines"]), 1)
        med_mvt = self.client.get("/django/medicines/?category=Cardiac")
        self.assertEqual(med_mvt.status_code, 200)
        self.assertContains(med_mvt, "Ecosprin")

        # 2. Prescription Search (JWT API + @login_required MVT)
        patient = User.objects.get(email="patient@demo.com")
        staff = User.objects.get(email="staff@demo.com")
        patient_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(patient)}"}
        staff_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(staff)}"}

        self.assertEqual(self.client.get("/api/prescriptions").status_code, 401)
        rx_search = self.client.get("/api/prescriptions?q=Ecosprin", **patient_jwt)
        self.assertEqual(rx_search.status_code, 200)
        self.assertEqual(len(rx_search.json()["prescriptions"]), 1)

        self.assertEqual(self.client.get("/django/prescriptions/").status_code, 302)
        self.client.force_login(patient)
        rx_mvt = self.client.get("/django/prescriptions/?q=RX-2026-101")
        self.assertEqual(rx_mvt.status_code, 200)
        self.assertContains(rx_mvt, "Dr. S. Iyer")
        self.client.logout()

        # 3. Atomic Bed Booking & Cancel Restoration
        hospital = Hospital.objects.first()
        before_beds = hospital.available_beds
        booking_resp = self.client.post(
            "/api/bed-bookings",
            data=json.dumps({
                "hospitalId": hospital.id,
                "patientName": "Test Patient",
                "patientPhone": "+91-9811112222",
                "wardType": "icu",
                "admissionDate": "2026-11-27",
            }),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(booking_resp.status_code, 201)
        hospital.refresh_from_db()
        self.assertEqual(hospital.available_beds, before_beds - 1)
        bid = booking_resp.json()["booking"]["id"]

        cancel_resp = self.client.patch(
            "/api/bed-bookings",
            data=json.dumps({"id": bid, "status": "cancelled"}),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(cancel_resp.status_code, 200)
        hospital.refresh_from_db()
        self.assertEqual(hospital.available_beds, before_beds)

        # 4. Specialist Care Directory (API + MVT)
        doc_api = self.client.get("/api/doctors?specialty=Cardiology")
        self.assertEqual(doc_api.status_code, 200)
        self.assertGreaterEqual(len(doc_api.json()["doctors"]), 1)
        doc_mvt = self.client.get("/django/specialists/?specialty=Dermatology")
        self.assertEqual(doc_mvt.status_code, 200)
        self.assertContains(doc_mvt, "Dr. R. Mehta")

        # 5. Emergency Queue Management + Staff RBAC Enforcement
        emg = Emergency.objects.first()
        self.assertIsNotNone(emg)

        # Regular patient CANNOT view or classify hospital ER queue (403)
        self.assertEqual(self.client.get("/api/emergency/queue").status_code, 403)
        self.assertEqual(self.client.get("/api/emergency/queue", **patient_jwt).status_code, 403)
        self.assertEqual(self.client.get("/api/emergency/queue", **staff_jwt).status_code, 200)

        patient_triage = self.client.patch(
            "/api/emergency/queue",
            data=json.dumps({"id": emg.id, "priority": "low"}),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(patient_triage.status_code, 403)

        # Authorized medical staff CAN classify priority & arrival status (200)
        staff_triage = self.client.patch(
            "/api/emergency/queue",
            data=json.dumps({
                "id": emg.id,
                "priority": "critical",
                "status": "arrived",
                "triageNotes": "Admitted to Trauma Bay 1",
            }),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(staff_triage.status_code, 200)
        emg.refresh_from_db()
        self.assertEqual(emg.priority, "critical")
        self.assertEqual(emg.status, "arrived")
        self.assertEqual(emg.triaged_by_id, staff.id)

        # MVT Queue RBAC: patient receives 403 on triage POST; staff succeeds with 302
        self.client.force_login(patient)
        self.assertEqual(
            self.client.post("/django/queue/", {"emergency_id": emg.id, "priority": "low", "status": "pending"}).status_code,
            403,
        )
        self.client.force_login(staff)
        self.assertEqual(
            self.client.post("/django/queue/", {"emergency_id": emg.id, "priority": "high", "status": "completed"}).status_code,
            302,
        )
        self.client.logout()

    def test_register_phone_group_session_logout_and_health_mongo(self):
        import json

        reg = self.client.post(
            "/api/auth/register",
            data=json.dumps({
                "email": "newpatient@demo.com",
                "password": "password123",
                "name": "New Patient",
                "phone": "+91-9812345678",
                "role": "patient",
            }),
            content_type="application/json",
        )
        self.assertEqual(reg.status_code, 201)
        reg_json = reg.json()
        self.assertEqual(reg_json["user"]["phone"], "+91-9812345678")
        created_user = User.objects.get(email="newpatient@demo.com")
        self.assertTrue(created_user.groups.filter(name="Patients").exists())
        new_jwt = {"HTTP_AUTHORIZATION": f"Bearer {reg_json['token']}"}
        self.assertGreaterEqual(len(self.client.get("/api/reminders", **new_jwt).json().get("reminders", [])), 3)
        self.assertGreaterEqual(len(self.client.get("/api/prescriptions", **new_jwt).json().get("prescriptions", [])), 3)

        # Registration also established a Django session -> /django/records/ returns 200 without redirect
        self.assertEqual(self.client.get("/django/records/").status_code, 200)

        # Sign out via /api/auth/logout clears Django session
        out = self.client.post("/api/auth/logout")
        self.assertEqual(out.status_code, 200)
        self.assertEqual(self.client.get("/django/records/").status_code, 302)

        # /api/health reports both SQLite & mongo object
        health = self.client.get("/api/health").json()
        self.assertEqual(health["sqlite"], "connected")
        self.assertIn("mongo", health)
        self.assertEqual(health["mongo"]["database"], "MedicalDjango")

        # Patient dashboard APIs contain seeded metrics, appointments, records & reminders
        from .authentication import create_jwt_token
        p_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(User.objects.get(email='patient@demo.com'))}"}
        self.assertIsNotNone(self.client.get("/api/health-metrics", **p_jwt).json().get("metric"))
        self.assertGreaterEqual(len(self.client.get("/api/appointments", **p_jwt).json().get("appointments", [])), 2)
        self.assertGreaterEqual(len(self.client.get("/api/medical-records", **p_jwt).json().get("records", [])), 2)
        self.assertGreaterEqual(len(self.client.get("/api/reminders", **p_jwt).json().get("reminders", [])), 2)

        # Jalandhar nearby hospital seed verification
        self.assertGreaterEqual(Hospital.objects.filter(address__icontains="Jalandhar").count(), 7)
        near = self.client.post(
            "/api/hospitals/nearby",
            {"latitude": 31.3260, "longitude": 75.5762, "radius": 15000},
            format="json",
        )
        self.assertEqual(near.status_code, 200)
        self.assertGreaterEqual(len(near.json()["hospitals"]), 8)
        self.assertIn("Jalandhar", near.json()["hospitals"][0]["address"])

    def test_staff_ambulance_dispatch_and_appointment_approval_workflow(self):
        import json
        from .authentication import create_jwt_token
        from .models import Ambulance, Appointment, Emergency

        patient = User.objects.get(email="patient@demo.com")
        staff = User.objects.get(email="staff@demo.com")
        patient_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(patient)}"}
        staff_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(staff)}"}

        # 1. Patient requests an SOS ambulance -> starts as pending
        sos_resp = self.client.post(
            "/api/emergency",
            data=json.dumps({
                "patientName": "Patient SOS Test",
                "patientPhone": "+91-9811122334",
                "emergencyType": "cardiac",
                "location": {"lat": 31.3260, "lng": 75.5762, "address": "Model Town, Jalandhar"},
            }),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(sos_resp.status_code, 201)
        eid = sos_resp.json()["emergency"]["id"]
        self.assertEqual(sos_resp.json()["emergency"]["status"], "pending")

        # 2. Patient cannot view Staff Overview or dispatch their own ambulance
        self.assertEqual(self.client.get("/api/staff/overview", **patient_jwt).status_code, 403)
        self.assertEqual(self.client.get("/api/staff/overview", **staff_jwt).status_code, 200)

        # 3. Staff approves & dispatches an available ambulance
        dispatch_resp = self.client.patch(
            "/api/emergency/queue",
            data=json.dumps({"id": eid, "action": "approve_dispatch", "estimatedArrival": 6}),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(dispatch_resp.status_code, 200)
        self.assertEqual(dispatch_resp.json()["emergency"]["status"], "ambulance_dispatched")
        amb_no = dispatch_resp.json()["emergency"]["assignedAmbulanceId"]
        self.assertIsNotNone(amb_no)
        self.assertEqual(Ambulance.objects.get(vehicle_number=amb_no).status, "on_route")

        # Patient polling by id sees live status and assigned ambulance details
        poll_resp = self.client.get(f"/api/emergency?id={eid}")
        self.assertEqual(poll_resp.status_code, 200)
        self.assertEqual(poll_resp.json()["emergency"]["status"], "ambulance_dispatched")
        self.assertEqual(
            poll_resp.json()["emergency"]["assignedAmbulance"]["vehicleNumber"], amb_no
        )

        # Completing case releases the ambulance back to available
        done_resp = self.client.patch(
            "/api/emergency/queue",
            data=json.dumps({"id": eid, "status": "completed"}),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(done_resp.status_code, 200)
        self.assertEqual(Ambulance.objects.get(vehicle_number=amb_no).status, "available")

        # 4. Patient books appointment -> starts as pending; patient cannot self-approve
        appt_resp = self.client.post(
            "/api/appointments",
            data=json.dumps({
                "doctorName": "Dr. S. Iyer",
                "specialization": "Cardiology",
                "hospital": "Patel Hospital, Jalandhar",
                "date": "2026-12-10",
                "time": "10:00",
            }),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(appt_resp.status_code, 200)
        aid = appt_resp.json()["appointment"]["id"]
        self.assertEqual(appt_resp.json()["appointment"]["status"], "pending")

        self_approve = self.client.put(
            "/api/appointments",
            data=json.dumps({"id": aid, "status": "scheduled"}),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(self_approve.status_code, 403)
        self.assertEqual(
            self.client.get("/api/staff/appointments", **patient_jwt).status_code, 403
        )

        # 5. Staff approves appointment -> status changes to scheduled with approver & notes
        staff_approve = self.client.patch(
            "/api/staff/appointments",
            data=json.dumps({"id": aid, "action": "approve", "staffNotes": "OPD Room 4 confirmed"}),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(staff_approve.status_code, 200)
        self.assertEqual(staff_approve.json()["appointment"]["status"], "scheduled")
        self.assertEqual(staff_approve.json()["appointment"]["approvedBy"], staff.name)
        self.assertEqual(staff_approve.json()["appointment"]["staffNotes"], "OPD Room 4 confirmed")

        # 6. Staff Blood Bank requests & donor RBAC
        from .models import VolunteerDonor

        hosp = Hospital.objects.first()
        # Patient cannot post or fulfill hospital blood requests (403)
        self.assertEqual(
            self.client.post(
                "/api/blood-requests",
                data=json.dumps({"hospitalId": hosp.id, "bloodType": "O-", "unitsNeeded": 2}),
                content_type="application/json",
                **patient_jwt,
            ).status_code,
            403,
        )
        # Staff CAN post blood request -> visible on open /api/blood-requests -> staff can fulfill
        br_create = self.client.post(
            "/api/blood-requests",
            data=json.dumps({"hospitalId": hosp.id, "bloodType": "O-", "unitsNeeded": 2, "urgency": "critical"}),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(br_create.status_code, 201)
        brid = br_create.json()["request"]["id"]
        open_reqs = self.client.get("/api/blood-requests?status=open")
        self.assertEqual(open_reqs.status_code, 200)
        self.assertTrue(any(r["id"] == brid for r in open_reqs.json()["requests"]))

        donor = VolunteerDonor.objects.first()
        self.assertIsNotNone(donor)
        before_donations = donor.total_donations
        donor_patch = self.client.patch(
            "/api/volunteer-donors",
            data=json.dumps({"id": donor.id, "action": "record_donation"}),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(donor_patch.status_code, 200)
        self.assertEqual(donor_patch.json()["donor"]["totalDonations"], before_donations + 1)

        # 7. Dual-portal login isolation: staff email in patient portal acts strictly as patient
        staff_as_patient = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": "staff@demo.com", "password": "demo123", "portal": "patient"}),
            content_type="application/json",
        )
        self.assertEqual(staff_as_patient.status_code, 200)
        sap_data = staff_as_patient.json()
        self.assertEqual(sap_data["user"]["role"], "patient")
        self.assertEqual(sap_data["user"]["activePortal"], "patient")
        sap_jwt = {"HTTP_AUTHORIZATION": f"Bearer {sap_data['token']}"}
        self.assertEqual(
            self.client.get("/api/profile", **sap_jwt).json()["user"]["role"],
            "patient",
        )
        self.assertEqual(
            self.client.get("/api/staff/overview", **sap_jwt).status_code,
            403,
        )

        # Same staff email in staff portal retains doctor role and staff access
        staff_as_staff = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": "staff@demo.com", "password": "demo123", "portal": "staff"}),
            content_type="application/json",
        )
        self.assertEqual(staff_as_staff.status_code, 200)
        sas_data = staff_as_staff.json()
        self.assertEqual(sas_data["user"]["role"], "doctor")
        self.assertEqual(sas_data["user"]["activePortal"], "staff")
        sas_jwt = {"HTTP_AUTHORIZATION": f"Bearer {sas_data['token']}"}
        self.assertEqual(
            self.client.get("/api/staff/overview", **sas_jwt).status_code,
            200,
        )

        # Regular patient cannot log into staff portal
        patient_in_staff = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": "patient@demo.com", "password": "demo123", "portal": "staff"}),
            content_type="application/json",
        )
        self.assertEqual(patient_in_staff.status_code, 403)

    def test_security_401_escalation_validation_and_pagination(self):
        import json
        from .authentication import create_jwt_token

        # 1. Invalid/expired Bearer JWT returns 401 Unauthorized (not 403)
        bad_jwt = {"HTTP_AUTHORIZATION": "Bearer invalid.jwt.token"}
        self.assertEqual(self.client.get("/api/appointments", **bad_jwt).status_code, 401)
        self.assertEqual(self.client.get("/api/profile", **bad_jwt).status_code, 401)

        # 2. Public registration prevents privilege escalation to admin/doctor
        esc_reg = self.client.post(
            "/api/auth/register",
            data=json.dumps({
                "email": "attacker@demo.com",
                "password": "password123",
                "name": "Escalation Test",
                "role": "admin",
            }),
            content_type="application/json",
        )
        self.assertEqual(esc_reg.status_code, 201)
        self.assertEqual(esc_reg.json()["user"]["role"], "patient")
        self.assertFalse(User.objects.get(email="attacker@demo.com").is_staff)

        # 3. Anonymous callers cannot read global emergencies/bed bookings or modify hospitals
        anon_client = self.client_class()
        self.assertEqual(anon_client.get("/api/emergency").status_code, 401)
        self.assertEqual(anon_client.get("/api/bed-bookings").status_code, 401)
        self.assertEqual(
            anon_client.post("/api/hospitals", data=json.dumps({"name": "Rogue"}), content_type="application/json").status_code,
            401,
        )

        # 4. Cross-user bed booking protection & patient admit block
        patient = User.objects.get(email="patient@demo.com")
        attacker = User.objects.get(email="attacker@demo.com")
        patient_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(patient)}"}
        attacker_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(attacker)}"}
        hosp = Hospital.objects.first()
        b_resp = self.client.post(
            "/api/bed-bookings",
            data=json.dumps({"hospitalId": hosp.id, "patientName": "John", "patientPhone": "9876543210"}),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(b_resp.status_code, 201)
        bid = b_resp.json()["booking"]["id"]
        self.assertEqual(
            self.client.patch(
                "/api/bed-bookings",
                data=json.dumps({"id": bid, "status": "cancelled"}),
                content_type="application/json",
                **attacker_jwt,
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.patch(
                "/api/bed-bookings",
                data=json.dumps({"id": bid, "status": "admitted"}),
                content_type="application/json",
                **patient_jwt,
            ).status_code,
            403,
        )

        # 5. Bounds & numeric validation returns 400 instead of 500
        self.assertEqual(
            self.client.post(
                "/api/hospitals/nearby",
                data=json.dumps({"latitude": 999, "longitude": 75.5}),
                content_type="application/json",
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                "/api/health-metrics",
                data=json.dumps({"heartRate": "not_a_number"}),
                content_type="application/json",
                **patient_jwt,
            ).status_code,
            400,
        )

        # 6. Optional pagination metadata & slice correctness
        paged = self.client.get("/api/hospitals?page=1&limit=2")
        self.assertEqual(paged.status_code, 200)
        self.assertEqual(len(paged.json()["hospitals"]), 2)
        self.assertEqual(paged.json()["pagination"]["limit"], 2)

    def test_bed_booking_ward_pricing_and_server_tariff_lock(self):
        """Per-hospital wardRates are exposed and locked server-side regardless of client payload."""
        import json
        from .authentication import create_jwt_token
        from .models import BedBooking

        patient = User.objects.get(email="patient@demo.com")
        staff = User.objects.get(email="staff@demo.com")
        patient_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(patient)}"}
        staff_jwt = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(staff)}"}

        hospital = Hospital.objects.first()
        # Staff updates hospital ward rates with valid values
        patch_resp = self.client.patch(
            "/api/hospitals",
            data=json.dumps({
                "id": hospital.id,
                "wardRates": {"general": 1750, "oxygen": 3250, "emergency": 4900, "icu": 8800},
            }),
            content_type="application/json",
            **staff_jwt,
        )
        self.assertEqual(patch_resp.status_code, 200)
        hosp_json = patch_resp.json()["hospital"]
        self.assertEqual(hosp_json["wardRates"]["icu"], 8800)
        self.assertEqual(hosp_json["startingBedPriceInr"], 1750)

        # Invalid wardRates (negative or unknown key) rejected with 400
        self.assertEqual(
            self.client.patch(
                "/api/hospitals",
                data=json.dumps({"id": hospital.id, "wardRates": {"icu": -100}}),
                content_type="application/json",
                **staff_jwt,
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.patch(
                "/api/hospitals",
                data=json.dumps({"id": hospital.id, "wardRates": {"penthouse": 5000}}),
                content_type="application/json",
                **staff_jwt,
            ).status_code,
            400,
        )

        # Client attempting to spoof price or dailyRateInr cannot override server calculation
        booking_resp = self.client.post(
            "/api/bed-bookings",
            data=json.dumps({
                "hospitalId": hospital.id,
                "patientName": "Tariff Lock Patient",
                "patientPhone": "+91-9811119999",
                "wardType": "icu",
                "estimatedDays": 3,
                "dailyRateInr": 1,
                "totalEstimatedInr": 1,
            }),
            content_type="application/json",
            **patient_jwt,
        )
        self.assertEqual(booking_resp.status_code, 201)
        booked = booking_resp.json()["booking"]
        self.assertEqual(booked["dailyRateInr"], 8800)
        self.assertEqual(booked["estimatedDays"], 3)
        self.assertEqual(booked["totalEstimatedInr"], 26400)

        # Invalid estimatedDays or wardType returns 400
        self.assertEqual(
            self.client.post(
                "/api/bed-bookings",
                data=json.dumps({
                    "hospitalId": hospital.id,
                    "patientName": "Bad Days",
                    "patientPhone": "+91-9811119999",
                    "wardType": "icu",
                    "estimatedDays": 45,
                }),
                content_type="application/json",
                **patient_jwt,
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                "/api/bed-bookings",
                data=json.dumps({
                    "hospitalId": hospital.id,
                    "patientName": "Bad Ward",
                    "patientPhone": "+91-9811119999",
                    "wardType": "vip_suite",
                }),
                content_type="application/json",
                **patient_jwt,
            ).status_code,
            400,
        )

        # Django MVT book-bed form locks rate & total server-side too
        csrf_client = self.client_class(enforce_csrf_checks=True)
        mvt_page = csrf_client.get("/django/book-bed/")
        self.assertEqual(mvt_page.status_code, 200)
        token = csrf_client.cookies["csrftoken"].value
        post_mvt = csrf_client.post(
            "/django/book-bed/",
            {
                "csrfmiddlewaretoken": token,
                "hospital": hospital.id,
                "patient_name": "MVT Tariff Patient",
                "patient_phone": "+91-9822233344",
                "ward_type": "oxygen",
                "estimated_days": 2,
                "admission_date": "2026-12-04",
                "notes": "Requires O2 concentrator",
            },
        )
        self.assertEqual(post_mvt.status_code, 302)
        from .models import BedBooking
        latest_mvt = BedBooking.objects.filter(patient_name="MVT Tariff Patient").first()
        self.assertIsNotNone(latest_mvt)
        self.assertEqual(latest_mvt.daily_rate_inr, 3250)
        self.assertEqual(latest_mvt.estimated_days, 2)
        self.assertEqual(latest_mvt.total_estimated_inr, 6500)

    def test_hospital_directions_endpoint_and_booking_coordinates(self):
        """In-app hospital directions endpoint returns route steps, bounds validation, and booking coordinates."""
        import json

        hospital = Hospital.objects.first()
        resp = self.client.post(
            "/api/hospitals/directions",
            data=json.dumps({
                "hospitalId": hospital.id,
                "originLat": 31.2554,
                "originLng": 75.7049,
                "mode": "driving",
            }),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["originSource"], "gps")
        self.assertGreaterEqual(len(body["steps"]), 2)
        self.assertIn("googleMapsUrl", body)
        self.assertIn("origin=31.2554,75.7049", body["googleMapsUrl"])
        self.assertIn("osmEmbedUrl", body)
        self.assertEqual(body["destination"]["lat"], hospital.latitude)

        # GET mode=walking with default city reference origin
        get_resp = self.client.get(f"/api/hospitals/directions?hospitalId={hospital.id}&mode=walking")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.json()["originSource"], "default")
        self.assertNotIn("origin=", get_resp.json()["googleMapsUrl"])

        # Validation rejects invalid mode, out-of-range coordinates, or unknown hospital
        self.assertEqual(
            self.client.post(
                "/api/hospitals/directions",
                data=json.dumps({"hospitalId": hospital.id, "mode": "flying"}),
                content_type="application/json",
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                "/api/hospitals/directions",
                data=json.dumps({"hospitalId": hospital.id, "originLat": 120, "originLng": 75.5}),
                content_type="application/json",
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.get("/api/hospitals/directions?hospitalId=999999").status_code,
            404,
        )

        # BedBooking serializer exposes hospital coordinates so reservations link to directions
        booking_resp = self.client.post(
            "/api/bed-bookings",
            data=json.dumps({
                "hospitalId": hospital.id,
                "patientName": "Route Reservation Patient",
                "patientPhone": "+91-9833344455",
            }),
            content_type="application/json",
        )
        self.assertEqual(booking_resp.status_code, 201)
        booked = booking_resp.json()["booking"]
        self.assertEqual(booked["hospitalLatitude"], hospital.latitude)
        self.assertEqual(booked["hospitalLongitude"], hospital.longitude)
        self.assertIn("routeCoordinates", body)
        self.assertGreaterEqual(len(body["routeCoordinates"]), 2)

    def test_cookie_auth_password_reset_record_upload_blood_db_and_admin_rbac(self):
        """Verify HttpOnly cookie auth, password reset, record file upload isolation, DB blood banks, and /api/admin RBAC."""
        import json
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.test import override_settings

        patient = User.objects.get(email="patient@demo.com")
        staff = User.objects.get(email="staff@demo.com")
        admin = User.objects.get(email="admin@demo.com")

        # 1. Login sets HttpOnly cookie & allows authenticated requests without explicit Bearer header
        cookie_client = self.client_class()
        login_res = cookie_client.post(
            "/api/auth/login",
            data=json.dumps({"email": "patient@demo.com", "password": "demo123", "portal": "patient"}),
            content_type="application/json",
        )
        self.assertEqual(login_res.status_code, 200)
        self.assertIn("med_auth_token", cookie_client.cookies)
        self.assertEqual(cookie_client.cookies["med_portal"].value, "patient")
        self.assertEqual(cookie_client.get("/api/profile").status_code, 200)

        # 2. Medical record file upload + owner-isolated file download
        upload_file = SimpleUploadedFile(
            "cbc_report.pdf", b"%PDF-1.4 test lab document", content_type="application/pdf"
        )
        rec_res = cookie_client.post(
            "/api/medical-records",
            {
                "title": "CBC Diagnostic Scan",
                "date": "2026-12-08",
                "type": "lab_report",
                "doctor": "Dr. A. Sharma",
                "file": upload_file,
            },
        )
        self.assertEqual(rec_res.status_code, 200)
        rec_payload = rec_res.json()["record"]
        self.assertTrue(rec_payload["hasAttachment"])
        file_url = rec_payload["attachmentUrl"]
        self.assertTrue(file_url.endswith("/file"))
        dl_owner = cookie_client.get(file_url)
        self.assertEqual(dl_owner.status_code, 200)
        self.assertEqual(dl_owner.content, b"%PDF-1.4 test lab document")

        # Another patient gets 403 Forbidden on this record file
        User.objects.create_user(
            email="isolated_patient@test.com",
            name="Isolated Patient",
            password="password123",
            role="patient",
        )
        other_client = self.client_class()
        self.assertEqual(
            other_client.post(
                "/api/auth/login",
                data=json.dumps({"email": "isolated_patient@test.com", "password": "password123"}),
                content_type="application/json",
            ).status_code,
            200,
        )
        self.assertEqual(other_client.get(file_url).status_code, 403)

        # Logout clears auth cookies
        out_res = cookie_client.post("/api/auth/logout")
        self.assertEqual(out_res.status_code, 200)
        self.assertEqual(cookie_client.cookies["med_auth_token"].value, "")

        # 3. Single-use password reset token flow
        with override_settings(DEBUG=True, EMAIL_HOST=""):
            fp_res = self.client.post(
                "/api/auth/forgot-password",
                data=json.dumps({"email": "isolated_patient@test.com"}),
                content_type="application/json",
            )
        self.assertEqual(fp_res.status_code, 200)
        dev_url = fp_res.json().get("devResetUrl", "")
        self.assertIn("token=", dev_url)
        reset_tok = dev_url.split("token=")[-1]

        rp_res = self.client.post(
            "/api/auth/reset-password",
            data=json.dumps({"token": reset_tok, "newPassword": "newpassword123"}),
            content_type="application/json",
        )
        self.assertEqual(rp_res.status_code, 200)
        # Re-using the same token fails
        self.assertEqual(
            self.client.post(
                "/api/auth/reset-password",
                data=json.dumps({"token": reset_tok, "newPassword": "anotherpassword"}),
                content_type="application/json",
            ).status_code,
            400,
        )
        # Login succeeds with updated password
        self.assertEqual(
            self.client.post(
                "/api/auth/login",
                data=json.dumps({"email": "isolated_patient@test.com", "password": "newpassword123"}),
                content_type="application/json",
            ).status_code,
            200,
        )

        # 4. PlatformStats & BloodBank verified network fallback (zero synthetic "mock-" IDs)
        stats_res = self.client.get("/api/platform-stats")
        self.assertEqual(stats_res.status_code, 200)
        self.assertEqual(stats_res.json()["stats"]["database"], "MedicalDjango")
        self.assertGreaterEqual(stats_res.json()["stats"]["hospitals"], 1)

        bb_res = self.client.get("/api/blood-banks?latitude=31.326&longitude=75.576")
        self.assertEqual(bb_res.status_code, 200)
        self.assertEqual(bb_res.json()["source"], "verified_network")
        self.assertGreaterEqual(len(bb_res.json()["bloodBanks"]), 1)
        self.assertFalse(str(bb_res.json()["bloodBanks"][0]["id"]).startswith("mock-"))

        # 5. Admin RBAC: patient & non-admin doctor receive 403 on /api/admin/*, admin succeeds
        from .authentication import create_jwt_token

        p_hdr = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(patient)}"}
        s_hdr = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(staff)}"}
        a_hdr = {"HTTP_AUTHORIZATION": f"Bearer {create_jwt_token(admin, portal='staff')}"}

        self.assertEqual(self.client.get("/api/admin/overview", **p_hdr).status_code, 403)
        self.assertEqual(self.client.get("/api/admin/overview", **s_hdr).status_code, 403)
        adm_ov = self.client.get("/api/admin/overview", **a_hdr)
        self.assertEqual(adm_ov.status_code, 200)
        self.assertGreaterEqual(adm_ov.json()["metrics"]["totalUsers"], 3)

        new_staff = self.client.post(
            "/api/admin/users",
            data=json.dumps({
                "name": "Nurse Priya",
                "email": "priya.staff@test.com",
                "password": "staffpass123",
                "role": "hospital",
            }),
            content_type="application/json",
            **a_hdr,
        )
        self.assertEqual(new_staff.status_code, 201)
        self.assertEqual(new_staff.json()["user"]["role"], "hospital")

    def test_auth_me_session_sync_portal_isolation_and_logout(self):
        admin_user = User.objects.create_user(
            email="portal_admin@test.com",
            name="Portal Admin",
            password="password123",
            role="admin",
            is_staff=True,
            is_superuser=True,
        )
        doctor_user = User.objects.create_user(
            email="portal_doc@test.com",
            name="Portal Doctor",
            password="password123",
            role="doctor",
            is_staff=True,
        )
        patient_user = User.objects.create_user(
            email="portal_pat@test.com",
            name="Portal Patient",
            password="password123",
            role="patient",
        )
        inactive_user = User.objects.create_user(
            email="inactive_staff@test.com",
            name="Inactive Staff",
            password="password123",
            role="hospital",
            is_staff=True,
            is_active=False,
        )

        # Anonymous /api/auth/me returns authenticated=False
        anon_me = self.client.get("/api/auth/me")
        self.assertEqual(anon_me.status_code, 200)
        self.assertFalse(anon_me.json()["authenticated"])

        # Inactive user cannot sign in
        inactive_resp = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": inactive_user.email, "password": "password123", "portal": "staff"}),
            content_type="application/json",
        )
        self.assertEqual(inactive_resp.status_code, 403)

        # Patient cannot sign into staff portal
        pat_staff_login = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": patient_user.email, "password": "password123", "portal": "staff"}),
            content_type="application/json",
        )
        self.assertEqual(pat_staff_login.status_code, 403)

        # Admin & Doctor login with portal='staff' sets med_portal='staff' cookie and verifies via /api/auth/me
        adm_client = self.client_class()
        adm_login = adm_client.post(
            "/api/auth/login",
            data=json.dumps({"email": admin_user.email, "password": "password123", "portal": "staff"}),
            content_type="application/json",
        )
        self.assertEqual(adm_login.status_code, 200)
        self.assertEqual(adm_login.json()["portal"], "staff")
        self.assertEqual(adm_login.json()["user"]["role"], "admin")
        self.assertEqual(adm_client.cookies["med_portal"].value, "staff")

        adm_me = adm_client.get("/api/auth/me")
        self.assertEqual(adm_me.status_code, 200)
        self.assertTrue(adm_me.json()["authenticated"])
        self.assertEqual(adm_me.json()["user"]["role"], "admin")

        # Bearer-only header triggers /api/auth/me cookie synchronization
        from .authentication import create_jwt_token

        doc_token = create_jwt_token(doctor_user, portal="staff")
        bearer_client = self.client_class()
        sync_res = bearer_client.get("/api/auth/me", HTTP_AUTHORIZATION=f"Bearer {doc_token}")
        self.assertEqual(sync_res.status_code, 200)
        self.assertTrue(sync_res.json()["authenticated"])
        self.assertEqual(bearer_client.cookies["med_auth_token"].value, doc_token)
        self.assertEqual(bearer_client.cookies["med_portal"].value, "staff")

        # Logout clears both med_auth_token and med_portal and /api/auth/me returns unauthenticated
        out_res = adm_client.post("/api/auth/logout")
        self.assertEqual(out_res.status_code, 200)
        self.assertEqual(adm_client.cookies["med_auth_token"].value, "")
        self.assertEqual(adm_client.cookies["med_portal"].value, "")
        after_out = adm_client.get("/api/auth/me")
        self.assertFalse(after_out.json()["authenticated"])

        # Signup preserves passwords consistently with LoginSerializer and /api/health reports persistence metadata
        space_email = "spacepass@test.com"
        reg_space = self.client.post(
            "/api/auth/register",
            data=json.dumps({
                "email": space_email,
                "password": "pass with space ",
                "name": "Space Pass User",
                "role": "patient",
            }),
            content_type="application/json",
        )
        self.assertEqual(reg_space.status_code, 201)
        login_space = self.client.post(
            "/api/auth/login",
            data=json.dumps({"email": space_email, "password": "pass with space ", "portal": "patient"}),
            content_type="application/json",
        )
        self.assertEqual(login_space.status_code, 200)

        health = self.client.get("/api/health").json()
        self.assertIn("persistent", health)
        self.assertIn("storageMode", health)
