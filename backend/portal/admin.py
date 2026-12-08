from django.contrib import admin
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


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ("id", "email", "name", "role", "phone", "blood_type", "is_active")
    search_fields = ("email", "name", "phone")
    list_filter = ("role", "is_active")


@admin.register(Hospital)
class HospitalAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "phone", "available_beds", "total_beds", "is_emergency_available")
    search_fields = ("name", "address")
    list_filter = ("is_emergency_available",)


@admin.register(Ambulance)
class AmbulanceAdmin(admin.ModelAdmin):
    list_display = ("id", "vehicle_number", "driver_name", "vehicle_type", "status", "is_active")
    search_fields = ("vehicle_number", "driver_name")
    list_filter = ("status", "vehicle_type", "is_active")


@admin.register(Emergency)
class EmergencyAdmin(admin.ModelAdmin):
    list_display = ("id", "emergency_type", "priority", "patient_name", "patient_phone", "status", "assigned_hospital", "created_at")
    search_fields = ("patient_name", "emergency_type")
    list_filter = ("priority", "status", "emergency_type")


@admin.register(AmbulanceDispatch)
class AmbulanceDispatchAdmin(admin.ModelAdmin):
    list_display = ("dispatch_id", "ambulance_id", "destination", "eta_minutes", "status", "dispatched_at")
    list_filter = ("status",)


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "doctor_name", "hospital", "date", "time", "status")
    list_filter = ("status", "date")


@admin.register(MedicalRecord)
class MedicalRecordAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "type", "date", "hospital")
    list_filter = ("type",)


@admin.register(HealthMetric)
class HealthMetricAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "heart_rate", "blood_pressure_systolic", "blood_pressure_diastolic", "blood_sugar", "recorded_at")


@admin.register(Reminder)
class ReminderAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "name", "dosage", "time", "taken", "is_active")
    list_filter = ("taken", "is_active", "frequency")


@admin.register(VolunteerDonor)
class VolunteerDonorAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "blood_type", "phone", "city", "total_donations", "is_available")
    list_filter = ("blood_type", "is_available", "city")


@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "generic_name", "category", "dosage", "price_inr", "stock_qty", "requires_prescription")
    search_fields = ("name", "generic_name", "category")
    list_filter = ("category", "requires_prescription")


@admin.register(Prescription)
class PrescriptionAdmin(admin.ModelAdmin):
    list_display = ("id", "rx_code", "user", "doctor_name", "hospital_name", "diagnosis", "issued_date")
    search_fields = ("rx_code", "doctor_name", "diagnosis", "medicines_summary")
    list_filter = ("issued_date",)


@admin.register(BedBooking)
class BedBookingAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "booking_code",
        "hospital",
        "patient_name",
        "ward_type",
        "daily_rate_inr",
        "estimated_days",
        "total_estimated_inr",
        "admission_date",
        "status",
    )
    search_fields = ("booking_code", "patient_name", "patient_phone")
    list_filter = ("ward_type", "status")


@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "specialty", "hospital", "availability_status", "queue_count", "consultation_fee", "is_available")
    search_fields = ("name", "specialty")
    list_filter = ("specialty", "availability_status", "is_available")


@admin.register(BloodBankCenter)
class BloodBankCenterAdmin(admin.ModelAdmin):
    list_display = ("id", "code", "name", "category", "phone", "is_active", "last_verified_at")
    search_fields = ("code", "name", "address")
    list_filter = ("category", "is_active")


@admin.register(BloodCamp)
class BloodCampAdmin(admin.ModelAdmin):
    list_display = ("id", "camp_code", "name", "camp_date", "conducted_by", "is_active")
    search_fields = ("camp_code", "name", "venue")
    list_filter = ("is_active",)


@admin.register(BloodRequest)
class BloodRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "hospital_name", "blood_type", "units_needed", "urgency", "status", "created_at")
    search_fields = ("hospital_name", "blood_type")
    list_filter = ("blood_type", "urgency", "status")
