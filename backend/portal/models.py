"""Django ORM models for Medical Emergency Portal (preserving all domain entities)."""

from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom manager using email as the unique login identifier."""

    def create_user(self, email, name, password=None, **extra_fields):
        if not email:
            raise ValueError("Email address is required")
        normalized_email = self.normalize_email(email).lower().strip()
        user = self.model(email=normalized_email, name=name.strip(), **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, email, name, password=None, **extra_fields):
        extra_fields.setdefault("role", "admin")
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        return self.create_user(email, name, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ("patient", "Patient"),
        ("doctor", "Doctor"),
        ("hospital", "Hospital"),
        ("admin", "Administrator"),
    ]

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="patient")
    phone = models.CharField(max_length=32, blank=True, default="")
    height = models.FloatField(null=True, blank=True)
    weight = models.FloatField(null=True, blank=True)
    blood_type = models.CharField(max_length=10, blank=True, default="")
    date_of_birth = models.DateField(null=True, blank=True)
    address = models.TextField(blank=True, default="")
    emergency_contact = models.CharField(max_length=100, blank=True, default="")
    medical_conditions = models.JSONField(default=list, blank=True)
    allergies = models.JSONField(default=list, blank=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    def __str__(self):
        return f"{self.name} <{self.email}> ({self.role})"


DEFAULT_WARD_RATES = {
    "general": 1500,
    "oxygen": 3000,
    "emergency": 4500,
    "icu": 8000,
}
VALID_WARD_TYPES = frozenset(DEFAULT_WARD_RATES.keys())


def normalize_ward_rates(raw_rates=None) -> dict[str, int]:
    """Return a complete INR daily rate map for all supported bed ward types."""
    source = raw_rates if isinstance(raw_rates, dict) else {}
    normalized: dict[str, int] = {}
    for ward, default_rate in DEFAULT_WARD_RATES.items():
        val = source.get(ward, default_rate)
        try:
            parsed = int(val)
            if parsed < 0:
                parsed = default_rate
        except (TypeError, ValueError):
            parsed = default_rate
        normalized[ward] = parsed
    return normalized


class Hospital(models.Model):
    name = models.CharField(max_length=200)
    address = models.TextField()
    latitude = models.FloatField()
    longitude = models.FloatField()
    phone = models.CharField(max_length=40)
    email = models.EmailField()
    specializations = models.JSONField(default=list, blank=True)
    ward_rates = models.JSONField(default=dict, blank=True)
    rating = models.FloatField(default=0.0)
    wait_time = models.IntegerField(default=0)
    available_beds = models.IntegerField(default=0)
    total_beds = models.IntegerField(default=0)
    ambulance_count = models.IntegerField(default=0)
    is_emergency_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def get_ward_rates(self) -> dict[str, int]:
        return normalize_ward_rates(self.ward_rates)

    def get_ward_rate(self, ward_type: str) -> int:
        return self.get_ward_rates().get(ward_type, DEFAULT_WARD_RATES["general"])

    def __str__(self):
        return self.name


class Ambulance(models.Model):
    STATUS_CHOICES = [
        ("available", "Available"),
        ("on_route", "On Route"),
        ("busy", "Busy"),
    ]
    VEHICLE_TYPE_CHOICES = [
        ("basic", "Basic"),
        ("advanced", "Advanced"),
        ("critical", "Critical"),
    ]

    vehicle_number = models.CharField(max_length=50, unique=True)
    driver_name = models.CharField(max_length=150)
    driver_phone = models.CharField(max_length=40)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    hospital_id = models.CharField(max_length=64, blank=True, default="")
    vehicle_type = models.CharField(
        max_length=20, choices=VEHICLE_TYPE_CHOICES, default="basic"
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["is_active", "status"], name="amb_active_status_idx"),
        ]

    def __str__(self):
        return f"{self.vehicle_number} ({self.driver_name} - {self.status})"


class Emergency(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("ambulance_dispatched", "Ambulance Dispatched"),
        ("in_transit", "In Transit"),
        ("arrived", "Arrived"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]
    PRIORITY_CHOICES = [
        ("critical", "Critical"),
        ("high", "High"),
        ("medium", "Medium"),
        ("low", "Low"),
    ]

    patient = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="emergencies"
    )
    patient_name = models.CharField(max_length=150)
    patient_phone = models.CharField(max_length=40)
    emergency_type = models.CharField(max_length=80)
    symptoms = models.JSONField(default=list, blank=True)
    latitude = models.FloatField()
    longitude = models.FloatField()
    address = models.TextField(blank=True, default="")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="pending")
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default="high")
    assigned_hospital = models.ForeignKey(
        Hospital, null=True, blank=True, on_delete=models.SET_NULL, related_name="emergencies"
    )
    assigned_ambulance_id = models.CharField(max_length=64, blank=True, default="")
    estimated_arrival = models.IntegerField(null=True, blank=True)
    notes = models.TextField(blank=True, default="")
    triage_notes = models.TextField(blank=True, default="")
    triaged_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="triaged_emergencies"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "priority"], name="emg_status_prio_idx"),
            models.Index(fields=["patient", "status"], name="emg_patient_status_idx"),
        ]

    def __str__(self):
        return f"{self.emergency_type} - {self.patient_name} ({self.status})"


class AmbulanceDispatch(models.Model):
    STATUS_CHOICES = [
        ("DISPATCHED", "Dispatched"),
        ("EN_ROUTE", "En Route"),
        ("ARRIVED", "Arrived"),
        ("COMPLETED", "Completed"),
    ]

    dispatch_id = models.CharField(max_length=64, unique=True)
    patient_id = models.CharField(max_length=64)
    ambulance_id = models.CharField(max_length=64)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="DISPATCHED")
    dispatched_at = models.DateTimeField(default=timezone.now)
    eta_minutes = models.IntegerField(default=5)
    destination = models.CharField(max_length=200)
    latitude = models.FloatField()
    longitude = models.FloatField()
    address = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-dispatched_at"]

    def __str__(self):
        return f"{self.dispatch_id} -> {self.ambulance_id} ({self.status})"


class Appointment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending Approval"),
        ("scheduled", "Approved"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="appointments")
    doctor_name = models.CharField(max_length=150)
    specialization = models.CharField(max_length=150)
    hospital = models.CharField(max_length=200)
    date = models.CharField(max_length=32)
    time = models.CharField(max_length=32)
    type = models.CharField(max_length=80, default="Consultation")
    notes = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    approved_by = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_appointments",
    )
    staff_notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "time"]
        indexes = [
            models.Index(fields=["user", "status"], name="appt_user_status_idx"),
            models.Index(fields=["status", "date"], name="appt_status_date_idx"),
        ]

    def __str__(self):
        return f"{self.doctor_name} ({self.date} {self.time})"


class MedicalRecord(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="medical_records")
    title = models.CharField(max_length=200)
    date = models.CharField(max_length=32)
    type = models.CharField(max_length=80, default="other")
    doctor = models.CharField(max_length=150, blank=True, default="")
    hospital = models.CharField(max_length=200, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    file_url = models.CharField(max_length=500, blank=True, default="")
    attachment_name = models.CharField(max_length=255, blank=True, default="")
    attachment_mime = models.CharField(max_length=120, blank=True, default="")
    attachment_size = models.IntegerField(default=0)
    attachment_data = models.BinaryField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        indexes = [
            models.Index(fields=["user", "date"], name="rec_user_date_idx"),
        ]

    def __str__(self):
        return f"{self.title} ({self.user.email})"


class HealthMetric(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="health_metrics")
    heart_rate = models.FloatField(null=True, blank=True)
    blood_pressure_systolic = models.FloatField(null=True, blank=True)
    blood_pressure_diastolic = models.FloatField(null=True, blank=True)
    blood_sugar = models.FloatField(null=True, blank=True)
    weight = models.FloatField(null=True, blank=True)
    height = models.FloatField(null=True, blank=True)
    temperature = models.FloatField(null=True, blank=True)
    oxygen_level = models.FloatField(null=True, blank=True)
    notes = models.TextField(blank=True, default="")
    recorded_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-recorded_at"]

    def __str__(self):
        return f"Metrics for {self.user.email} @ {self.recorded_at:%Y-%m-%d}"


class Reminder(models.Model):
    FREQUENCY_CHOICES = [
        ("daily", "Daily"),
        ("weekly", "Weekly"),
        ("monthly", "Monthly"),
        ("as_needed", "As Needed"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reminders")
    name = models.CharField(max_length=150)
    dosage = models.CharField(max_length=100)
    time = models.CharField(max_length=32)
    frequency = models.CharField(max_length=20, choices=FREQUENCY_CHOICES, default="daily")
    notes = models.TextField(blank=True, default="")
    taken = models.BooleanField(default=False)
    taken_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["time"]
        indexes = [
            models.Index(fields=["user", "is_active"], name="rem_user_active_idx"),
        ]

    def __str__(self):
        return f"{self.name} ({self.time})"


class VolunteerDonor(models.Model):
    BLOOD_TYPES = [
        ("A+", "A+"),
        ("A-", "A-"),
        ("B+", "B+"),
        ("B-", "B-"),
        ("AB+", "AB+"),
        ("AB-", "AB-"),
        ("O+", "O+"),
        ("O-", "O-"),
    ]

    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=40, unique=True)
    blood_type = models.CharField(max_length=5, choices=BLOOD_TYPES)
    is_available = models.BooleanField(default=True)
    total_donations = models.IntegerField(default=0)
    last_donation_date = models.CharField(max_length=32, null=True, blank=True)
    city = models.CharField(max_length=100, default="Mumbai")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-total_donations"]

    def __str__(self):
        return f"{self.name} ({self.blood_type})"


class Medicine(models.Model):
    CATEGORY_CHOICES = [
        ("Pain Relief", "Pain Relief"),
        ("Cardiac", "Cardiac"),
        ("Antibiotic", "Antibiotic"),
        ("Diabetes", "Diabetes"),
        ("Respiratory", "Respiratory"),
        ("First Aid", "First Aid"),
    ]

    name = models.CharField(max_length=160)
    generic_name = models.CharField(max_length=160)
    category = models.CharField(max_length=60, choices=CATEGORY_CHOICES, default="Pain Relief")
    dosage = models.CharField(max_length=80)
    manufacturer = models.CharField(max_length=120, blank=True, default="")
    price_inr = models.FloatField(default=0.0)
    stock_qty = models.IntegerField(default=0)
    requires_prescription = models.BooleanField(default=False)
    description = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["category", "stock_qty"], name="med_cat_stock_idx"),
        ]

    def __str__(self):
        return f"{self.name} ({self.dosage})"


class Prescription(models.Model):
    rx_code = models.CharField(max_length=40, unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="prescriptions")
    doctor_name = models.CharField(max_length=150)
    hospital_name = models.CharField(max_length=200, blank=True, default="")
    diagnosis = models.CharField(max_length=200)
    medicines_list = models.JSONField(default=list, blank=True)
    medicines_summary = models.TextField(blank=True, default="")
    issued_date = models.CharField(max_length=32)
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-issued_date", "-created_at"]

    def __str__(self):
        return f"{self.rx_code} - {self.diagnosis}"


class BedBooking(models.Model):
    WARD_CHOICES = [
        ("general", "General Ward"),
        ("icu", "ICU Bed"),
        ("emergency", "Emergency / ER Bed"),
        ("oxygen", "Oxygen Support Bed"),
    ]
    STATUS_CHOICES = [
        ("reserved", "Reserved"),
        ("admitted", "Admitted"),
        ("cancelled", "Cancelled"),
    ]

    booking_code = models.CharField(max_length=40, unique=True)
    user = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="bed_bookings"
    )
    hospital = models.ForeignKey(
        Hospital, on_delete=models.CASCADE, related_name="bed_bookings"
    )
    patient_name = models.CharField(max_length=150)
    patient_phone = models.CharField(max_length=40)
    ward_type = models.CharField(max_length=20, choices=WARD_CHOICES, default="general")
    daily_rate_inr = models.IntegerField(default=1500)
    estimated_days = models.IntegerField(default=1)
    total_estimated_inr = models.IntegerField(default=1500)
    admission_date = models.CharField(max_length=32)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="reserved")
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["hospital", "status"], name="bed_hosp_status_idx"),
            models.Index(fields=["user", "created_at"], name="bed_user_created_idx"),
        ]

    def __str__(self):
        return f"{self.booking_code} - {self.hospital.name} ({self.status})"


class Doctor(models.Model):
    SPECIALTY_CHOICES = [
        ("General Physician", "General Physician"),
        ("Pediatrics", "Pediatrics"),
        ("Dermatology", "Dermatology"),
        ("Cardiology", "Cardiology"),
        ("Orthopedics", "Orthopedics"),
        ("Mental Wellness", "Mental Wellness"),
    ]
    STATUS_CHOICES = [
        ("Next available", "Next available"),
        ("Queue updates", "Queue updates"),
        ("Follow-ups", "Follow-ups"),
    ]

    name = models.CharField(max_length=150)
    specialty = models.CharField(max_length=80, choices=SPECIALTY_CHOICES, default="General Physician")
    hospital = models.ForeignKey(
        Hospital, null=True, blank=True, on_delete=models.SET_NULL, related_name="doctors"
    )
    availability_status = models.CharField(max_length=40, choices=STATUS_CHOICES, default="Next available")
    queue_count = models.IntegerField(default=2)
    consultation_fee = models.IntegerField(default=500)
    experience_years = models.IntegerField(default=8)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["queue_count", "name"]

    def __str__(self):
        return f"{self.name} ({self.specialty})"


class BloodRequest(models.Model):
    URGENCY_CHOICES = [
        ("critical", "Critical"),
        ("urgent", "Urgent"),
        ("normal", "Normal"),
    ]
    STATUS_CHOICES = [
        ("open", "Open"),
        ("fulfilled", "Fulfilled"),
        ("cancelled", "Cancelled"),
    ]

    hospital = models.ForeignKey(
        Hospital, null=True, blank=True, on_delete=models.SET_NULL, related_name="blood_requests"
    )
    hospital_name = models.CharField(max_length=200)
    blood_type = models.CharField(max_length=5, choices=VolunteerDonor.BLOOD_TYPES)
    units_needed = models.IntegerField(default=1)
    urgency = models.CharField(max_length=20, choices=URGENCY_CHOICES, default="urgent")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    contact_phone = models.CharField(max_length=40, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    requested_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name="blood_requests"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "blood_type"], name="br_status_btype_idx"),
            models.Index(fields=["urgency", "created_at"], name="br_urgency_created_idx"),
        ]

    def __str__(self):
        return f"{self.blood_type} ({self.units_needed}u) - {self.hospital_name} ({self.status})"


class BloodBankCenter(models.Model):
    """Verified regional blood bank inventory persisted in ORM and synced to MongoDB MedicalDjango."""

    code = models.CharField(max_length=64, unique=True)
    name = models.CharField(max_length=200)
    address = models.TextField()
    phone = models.CharField(max_length=40)
    email = models.EmailField(blank=True, default="")
    category = models.CharField(max_length=50, default="Hospital")
    latitude = models.FloatField()
    longitude = models.FloatField()
    stock_units = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    last_verified_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.category})"


class BloodCamp(models.Model):
    """Regional blood donation drives persisted in ORM and synced to MongoDB MedicalDjango."""

    camp_code = models.CharField(max_length=64, unique=True)
    name = models.CharField(max_length=200)
    venue = models.TextField()
    phone = models.CharField(max_length=40)
    conducted_by = models.CharField(max_length=160)
    organized_by = models.CharField(max_length=160)
    time_window = models.CharField(max_length=60, default="09:00-17:00")
    camp_date = models.CharField(max_length=32)
    latitude = models.FloatField()
    longitude = models.FloatField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["camp_date", "name"]

    def __str__(self):
        return f"{self.name} ({self.camp_date})"


class PasswordResetToken(models.Model):
    """Single-use password reset token with expiration."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
    token_hash = models.CharField(max_length=128, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def is_valid(self) -> bool:
        return self.used_at is None and self.expires_at > timezone.now()

    def __str__(self):
        return f"ResetToken({self.user.email}, used={bool(self.used_at)})"
