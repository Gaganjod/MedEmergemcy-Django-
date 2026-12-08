"""Django MVT Views demonstrating DTL templates, Forms/CSRF, PRG redirects,
URL parameters, regex URLs, cookies, sessions, @login_required, and error handling
(Syllabus Units II, III, IV, V, VI).
"""

from datetime import date
import time

from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import Q, Sum
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render

from .forms import (
    BedBookingForm,
    DjangoLoginForm,
    EmergencyReportForm,
    EmergencyTriageForm,
    HospitalBedForm,
    MedicalRecordForm,
    PrescriptionForm,
)
from .models import (
    Ambulance,
    BedBooking,
    Doctor,
    Emergency,
    Hospital,
    MedicalRecord,
    Medicine,
    Prescription,
    VolunteerDonor,
)
from .authentication import get_user_from_request
from .mongo_sync import log_auth_event
from .views import PRIORITY_RANK, is_authorized_medical_staff


def django_home_view(request):
    """Main Django DTL landing page showing live ORM stats & session visit count."""
    visit_count = request.session.get("django_visits", 0) + 1
    request.session["django_visits"] = visit_count

    context = {
        "hospital_count": Hospital.objects.count(),
        "available_ambulances": Ambulance.objects.filter(
            is_active=True, status="available"
        ).count(),
        "donor_count": VolunteerDonor.objects.filter(is_available=True).count(),
        "recent_emergencies": Emergency.objects.select_related("assigned_hospital")[:5],
        "visit_count": visit_count,
        "preferred_blood": request.COOKIES.get("preferred_blood_type", ""),
        "last_emergency_id": request.session.get("last_emergency_id"),
    }
    return render(request, "portal/home.html", context)


def django_hospitals_view(request):
    """List & filter hospitals via GET query parameters (Unit II & IV)."""
    query = (request.GET.get("q") or "").strip()
    beds_only = request.GET.get("beds_only") == "1"
    hospitals = Hospital.objects.all().order_by("-available_beds")
    if query:
        hospitals = hospitals.filter(
            Q(name__icontains=query) | Q(address__icontains=query)
        )
    if beds_only:
        hospitals = hospitals.filter(available_beds__gt=0)
    totals = hospitals.aggregate(
        total_available=Sum("available_beds"),
        total_capacity=Sum("total_beds"),
    )
    return render(
        request,
        "portal/hospitals.html",
        {
            "hospitals": hospitals,
            "query": query,
            "beds_only": beds_only,
            "total_available_beds": totals["total_available"] or 0,
            "total_capacity_beds": totals["total_capacity"] or 0,
        },
    )


def django_hospital_detail_view(request, hospital_id: int):
    """URL parameter detail view with live bed capacity display and update form."""
    hospital = get_object_or_404(Hospital, id=hospital_id)
    if request.method == "POST":
        bed_form = HospitalBedForm(request.POST, instance=hospital)
        if bed_form.is_valid():
            bed_form.save()
            messages.success(
                request,
                f"Updated beds for {hospital.name}: {hospital.available_beds}/{hospital.total_beds} available.",
            )
            return redirect("django-hospital-detail", hospital_id=hospital.id)
    else:
        bed_form = HospitalBedForm(instance=hospital)

    occupied_beds = max(0, hospital.total_beds - hospital.available_beds)
    occupancy_percent = (
        round((occupied_beds / hospital.total_beds) * 100)
        if hospital.total_beds > 0
        else 0
    )
    return render(
        request,
        "portal/hospital_detail.html",
        {
            "hospital": hospital,
            "bed_form": bed_form,
            "occupied_beds": occupied_beds,
            "occupancy_percent": occupancy_percent,
        },
    )


def django_emergency_view(request):
    """CSRF-protected Django Form with POST-Redirect-GET (PRG) workflow (Unit IV)."""
    if request.method == "POST":
        form = EmergencyReportForm(request.POST)
        if form.is_valid():
            emergency = form.save(commit=False)
            if request.user.is_authenticated:
                emergency.patient = request.user
            emergency.latitude = 31.2554
            emergency.longitude = 75.7049
            emergency.assigned_hospital = Hospital.objects.first()
            emergency.status = "pending"
            emergency.save()

            request.session["last_emergency_id"] = emergency.id
            messages.success(
                request,
                f"SOS #{emergency.id} submitted successfully and saved via Django ORM!",
            )
            return redirect("django-emergency-success", emergency_id=emergency.id)
    else:
        initial = {}
        if request.user.is_authenticated:
            initial = {
                "patient_name": request.user.name,
                "patient_phone": request.user.phone,
                "address": request.user.address,
            }
        form = EmergencyReportForm(initial=initial)

    recent = Emergency.objects.all()[:5]
    return render(
        request,
        "portal/emergency_form.html",
        {"form": form, "recent_emergencies": recent},
    )


def django_emergency_success_view(request, emergency_id: int):
    """Redirect target after successful SOS form POST (PRG pattern)."""
    emergency = get_object_or_404(Emergency, id=emergency_id)
    return render(
        request, "portal/emergency_success.html", {"emergency": emergency}
    )


def django_donors_view(request, blood_type=None):
    """Regex URL & cookie-backed blood donor directory (Units II & VI)."""
    selected_type = blood_type or (request.GET.get("blood_type") or "").strip()
    donors = VolunteerDonor.objects.filter(is_available=True)
    if selected_type:
        donors = donors.filter(blood_type=selected_type)

    blood_groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    response = render(
        request,
        "portal/donors.html",
        {
            "donors": donors,
            "blood_groups": blood_groups,
            "selected_type": selected_type,
            "saved_cookie": request.COOKIES.get("preferred_blood_type", ""),
        },
    )
    if selected_type:
        response.set_cookie("preferred_blood_type", selected_type, max_age=7 * 24 * 3600)
    return response


@login_required(login_url="/django/login/")
def django_records_view(request):
    """Session-authenticated records page protected by @login_required (Unit VI)."""
    if request.method == "POST":
        form = MedicalRecordForm(request.POST)
        if form.is_valid():
            record = form.save(commit=False)
            record.user = request.user
            record.save()
            messages.success(request, "Medical record added using Django ModelForm!")
            return redirect("django-records")
    else:
        form = MedicalRecordForm()

    records = MedicalRecord.objects.filter(user=request.user)
    return render(
        request,
        "portal/records.html",
        {
            "form": form,
            "records": records,
            "user_groups": list(request.user.groups.values_list("name", flat=True)),
        },
    )


def django_login_view(request):
    """Django session login view using CSRF token and cookies (Unit VI)."""
    if request.method == "POST":
        form = DjangoLoginForm(request.POST)
        if form.is_valid():
            email = form.cleaned_data["email"].lower().strip()
            password = form.cleaned_data["password"]
            user = authenticate(request, username=email, password=password)
            if user is not None:
                login(request, user)
                log_auth_event("login_mvt", user.email, user.id, user.role)
                if not form.cleaned_data.get("remember_me"):
                    request.session.set_expiry(0)
                messages.success(request, f"Logged in via Django session as {user.name}!")
                next_url = request.POST.get("next") or request.GET.get("next") or "django-records"
                return redirect(next_url)
            form.add_error(None, "Invalid email or password.")
    else:
        form = DjangoLoginForm()

    return render(request, "portal/login.html", {"form": form})


def django_logout_view(request):
    """Django session logout view (Unit VI)."""
    if request.user.is_authenticated:
        log_auth_event("logout_mvt", getattr(request.user, "email", ""), getattr(request.user, "id", None), getattr(request.user, "role", ""))
    logout(request)
    messages.info(request, "You have been logged out of your Django session.")
    return redirect("django-home")


def django_ping_text_view(request):
    """Minimal HttpResponse demonstration view (Unit II)."""
    return HttpResponse("Django Medical Emergency Portal MVT Engine Active", content_type="text/plain")


def custom_404_view(request, exception=None):
    """Custom Django 404 error handler (Unit II)."""
    return render(request, "portal/404.html", status=404)


def django_medicines_view(request):
    """Medicine Search & Pharmacy Availability view (Units II & IV)."""
    query = (request.GET.get("q") or "").strip()
    selected_category = (request.GET.get("category") or "").strip()
    medicines = Medicine.objects.all()
    if query:
        medicines = medicines.filter(
            Q(name__icontains=query)
            | Q(generic_name__icontains=query)
            | Q(category__icontains=query)
            | Q(description__icontains=query)
        )
    if selected_category:
        medicines = medicines.filter(category__iexact=selected_category)

    return render(
        request,
        "portal/medicines.html",
        {
            "medicines": medicines,
            "query": query,
            "selected_category": selected_category,
            "categories": [c[0] for c in Medicine.CATEGORY_CHOICES],
        },
    )


@login_required(login_url="/django/login/")
def django_prescriptions_view(request):
    """Prescription Search & ModelForm submission protected by @login_required."""
    query = (request.GET.get("q") or "").strip()
    if request.method == "POST":
        form = PrescriptionForm(request.POST)
        if form.is_valid():
            rx = form.save(commit=False)
            rx.user = request.user
            rx.rx_code = f"RX-{int(time.time()) % 100000}"
            rx.medicines_list = [
                {"name": item.strip(), "dosage": "As directed", "frequency": "Daily", "duration": "5 days"}
                for item in (rx.medicines_summary or "").split(",")
                if item.strip()
            ]
            rx.save()
            messages.success(request, f"Prescription {rx.rx_code} saved successfully!")
            return redirect("django-prescriptions")
    else:
        form = PrescriptionForm(initial={"issued_date": date.today().isoformat()})

    if is_authorized_medical_staff(request.user):
        qs = Prescription.objects.select_related("user").all()
    else:
        qs = Prescription.objects.select_related("user").filter(user=request.user)

    if query:
        qs = qs.filter(
            Q(rx_code__icontains=query)
            | Q(doctor_name__icontains=query)
            | Q(hospital_name__icontains=query)
            | Q(diagnosis__icontains=query)
            | Q(medicines_summary__icontains=query)
        )

    return render(
        request,
        "portal/prescriptions.html",
        {"form": form, "prescriptions": qs, "query": query},
    )


def django_book_bed_view(request):
    """CSRF-protected atomic hospital bed booking & cancellation view."""
    if request.method == "POST":
        cancel_id = request.POST.get("cancel_id")
        if cancel_id:
            with transaction.atomic():
                booking = get_object_or_404(BedBooking.objects.select_related("hospital"), id=cancel_id)
                if booking.status != "cancelled":
                    booking.status = "cancelled"
                    booking.save(update_fields=["status", "updated_at"])
                    hosp = Hospital.objects.select_for_update().get(id=booking.hospital_id)
                    hosp.available_beds = min(hosp.total_beds, hosp.available_beds + 1)
                    hosp.save(update_fields=["available_beds", "updated_at"])
                    messages.info(request, f"Booking {booking.booking_code} cancelled; bed restored.")
            return redirect("django-book-bed")

        form = BedBookingForm(request.POST)
        if form.is_valid():
            with transaction.atomic():
                hospital = Hospital.objects.select_for_update().get(id=form.cleaned_data["hospital"].id)
                if hospital.available_beds <= 0:
                    form.add_error(None, f"No available beds left at {hospital.name}.")
                else:
                    hospital.available_beds -= 1
                    hospital.save(update_fields=["available_beds", "updated_at"])
                    booking = form.save(commit=False)
                    booking.booking_code = f"BED-{int(time.time() * 1000) % 1000000}"
                    booking.daily_rate_inr = hospital.get_ward_rate(booking.ward_type)
                    days = max(1, int(booking.estimated_days or 1))
                    booking.estimated_days = days
                    booking.total_estimated_inr = booking.daily_rate_inr * days
                    if request.user.is_authenticated:
                        booking.user = request.user
                    booking.save()
                    messages.success(
                        request,
                        f"Bed {booking.booking_code} booked at {hospital.name} (Est. ₹{booking.total_estimated_inr} for {days}d, {hospital.available_beds} left)!",
                    )
                    return redirect("django-book-bed")
    else:
        initial = {"admission_date": date.today().isoformat()}
        if request.user.is_authenticated:
            initial.update({"patient_name": request.user.name, "patient_phone": request.user.phone})
        hid = request.GET.get("hospital")
        if hid and str(hid).isdigit():
            initial["hospital"] = int(hid)
        form = BedBookingForm(initial=initial)

    bookings = BedBooking.objects.select_related("hospital").all()[:10]
    hospitals = Hospital.objects.all().order_by("-available_beds")
    return render(
        request,
        "portal/book_bed.html",
        {"form": form, "bookings": bookings, "hospitals": hospitals},
    )


def django_specialists_view(request):
    """Specialist Care & Doctor Queue directory matching uploaded UI spec."""
    selected_specialty = (request.GET.get("specialty") or "").strip()
    doctors = Doctor.objects.select_related("hospital").filter(is_available=True)
    if selected_specialty:
        doctors = doctors.filter(specialty__iexact=selected_specialty)

    return render(
        request,
        "portal/specialists.html",
        {
            "doctors": doctors,
            "specialties": [c[0] for c in Doctor.SPECIALTY_CHOICES],
            "selected_specialty": selected_specialty,
        },
    )


def django_emergency_queue_view(request):
    """Emergency Queue Management with staff-restricted priority classification (Unit V)."""
    can_manage = is_authorized_medical_staff(request.user)
    if request.method == "POST":
        if not can_manage:
            return HttpResponse(
                "403 Forbidden: Only authorized medical staff can classify emergency priority.",
                status=403,
            )
        eid = request.POST.get("emergency_id")
        emergency = get_object_or_404(Emergency, id=eid)
        triage_form = EmergencyTriageForm(request.POST, instance=emergency)
        if triage_form.is_valid():
            updated = triage_form.save(commit=False)
            updated.triaged_by = request.user
            updated.save()
            messages.success(
                request,
                f"Case #{updated.id} classified as {updated.priority.upper()} ({updated.status}).",
            )
            return redirect("django-queue")

    ordered = (
        sorted(
            list(Emergency.objects.select_related("assigned_hospital", "triaged_by").all()),
            key=lambda e: (
                1 if e.status in {"completed", "cancelled"} else 0,
                PRIORITY_RANK.get(e.priority, 99),
                -e.id,
            ),
        )
        if can_manage
        else []
    )
    return render(
        request,
        "portal/queue.html",
        {
            "emergencies": ordered,
            "can_manage": can_manage,
            "priority_choices": Emergency.PRIORITY_CHOICES,
            "status_choices": Emergency.STATUS_CHOICES,
        },
    )
