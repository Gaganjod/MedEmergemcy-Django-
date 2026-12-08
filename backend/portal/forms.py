"""Django Forms implementing validation and CSRF-protected POST workflows (Unit IV)."""

from django import forms
from .models import BedBooking, Emergency, Hospital, MedicalRecord, Prescription


class EmergencyReportForm(forms.ModelForm):
    """Form for submitting an emergency SOS request with custom field validation."""

    EMERGENCY_CHOICES = [
        ("cardiac", "Heart Attack / Chest Pain"),
        ("accident", "Accident / Injury"),
        ("breathing", "Breathing Difficulty"),
        ("stroke", "Stroke Symptoms"),
        ("burn", "Burns"),
        ("poisoning", "Poisoning"),
        ("pregnancy", "Pregnancy Emergency"),
        ("other", "Other Emergency"),
    ]

    emergency_type = forms.ChoiceField(choices=EMERGENCY_CHOICES)

    class Meta:
        model = Emergency
        fields = ["patient_name", "patient_phone", "emergency_type", "address", "notes"]
        widgets = {
            "patient_name": forms.TextInput(attrs={"placeholder": "Full patient name"}),
            "patient_phone": forms.TextInput(attrs={"placeholder": "+91-9876543210"}),
            "address": forms.TextInput(attrs={"placeholder": "Current location / landmark"}),
            "notes": forms.Textarea(attrs={"rows": 3, "placeholder": "Symptoms or critical notes"}),
        }

    def clean_patient_name(self):
        name = (self.cleaned_data.get("patient_name") or "").strip()
        if len(name) < 2:
            raise forms.ValidationError("Patient name must be at least 2 characters.")
        return name

    def clean_patient_phone(self):
        phone = (self.cleaned_data.get("patient_phone") or "").strip()
        digits = [ch for ch in phone if ch.isdigit()]
        if len(digits) < 7:
            raise forms.ValidationError("Enter a valid phone number (at least 7 digits).")
        return phone


class MedicalRecordForm(forms.ModelForm):
    """Django ModelForm for creating a medical record under @login_required."""

    RECORD_TYPES = [
        ("lab_report", "Lab Report"),
        ("diagnostic", "Diagnostic"),
        ("prescription", "Prescription"),
        ("vaccination", "Vaccination"),
        ("surgery", "Surgery"),
        ("other", "Other"),
    ]

    type = forms.ChoiceField(choices=RECORD_TYPES)

    class Meta:
        model = MedicalRecord
        fields = ["title", "date", "type", "doctor", "hospital", "notes"]
        widgets = {
            "title": forms.TextInput(attrs={"placeholder": "e.g., ECG Screening Report"}),
            "date": forms.DateInput(attrs={"type": "date"}),
            "doctor": forms.TextInput(attrs={"placeholder": "Doctor name"}),
            "hospital": forms.TextInput(attrs={"placeholder": "Hospital name"}),
            "notes": forms.Textarea(attrs={"rows": 3, "placeholder": "Clinical notes"}),
        }

    def clean_title(self):
        title = (self.cleaned_data.get("title") or "").strip()
        if len(title) < 3:
            raise forms.ValidationError("Record title must be at least 3 characters.")
        return title


class DjangoLoginForm(forms.Form):
    """Session-based Django login form with CSRF protection (Unit VI)."""

    email = forms.EmailField(
        widget=forms.EmailInput(attrs={"placeholder": "patient@demo.com"})
    )
    password = forms.CharField(
        min_length=4,
        widget=forms.PasswordInput(attrs={"placeholder": "Enter password"}),
    )
    remember_me = forms.BooleanField(required=False, initial=True)


class HospitalBedForm(forms.ModelForm):
    """CSRF-protected ModelForm for updating available and total beds in a hospital."""

    class Meta:
        model = Hospital
        fields = ["available_beds", "total_beds"]
        widgets = {
            "available_beds": forms.NumberInput(attrs={"min": 0}),
            "total_beds": forms.NumberInput(attrs={"min": 0}),
        }

    def clean(self):
        cleaned = super().clean()
        available = cleaned.get("available_beds")
        total = cleaned.get("total_beds")
        if available is not None and available < 0:
            self.add_error("available_beds", "Available beds cannot be negative.")
        if total is not None and total < 0:
            self.add_error("total_beds", "Total beds cannot be negative.")
        if available is not None and total is not None and available > total:
            raise forms.ValidationError("Available beds cannot exceed total hospital beds.")
        return cleaned


class BedBookingForm(forms.ModelForm):
    """CSRF-protected ModelForm for booking a hospital bed (Unit IV & V)."""

    estimated_days = forms.IntegerField(
        min_value=1,
        max_value=30,
        initial=1,
        label="Estimated Stay (Days)",
        widget=forms.NumberInput(attrs={"min": 1, "max": 30}),
    )

    class Meta:
        model = BedBooking
        fields = [
            "hospital",
            "patient_name",
            "patient_phone",
            "ward_type",
            "estimated_days",
            "admission_date",
            "notes",
        ]
        widgets = {
            "patient_name": forms.TextInput(attrs={"placeholder": "Full patient name"}),
            "patient_phone": forms.TextInput(attrs={"placeholder": "+91-9876543210"}),
            "admission_date": forms.DateInput(attrs={"type": "date"}),
            "notes": forms.Textarea(attrs={"rows": 2, "placeholder": "Ward requirements or emergency notes"}),
        }

    def clean(self):
        cleaned = super().clean()
        hospital = cleaned.get("hospital")
        if hospital and hospital.available_beds <= 0:
            raise forms.ValidationError(f"No beds currently available at {hospital.name}.")
        return cleaned


class PrescriptionForm(forms.ModelForm):
    """CSRF-protected ModelForm for recording a patient prescription."""

    class Meta:
        model = Prescription
        fields = ["doctor_name", "hospital_name", "diagnosis", "medicines_summary", "issued_date", "notes"]
        widgets = {
            "doctor_name": forms.TextInput(attrs={"placeholder": "Dr. A. Sharma"}),
            "hospital_name": forms.TextInput(attrs={"placeholder": "City General Hospital"}),
            "diagnosis": forms.TextInput(attrs={"placeholder": "Diagnosis / Condition"}),
            "medicines_summary": forms.Textarea(
                attrs={"rows": 2, "placeholder": "Comma-separated medicines e.g. Dolo 650, Ecosprin 75"}
            ),
            "issued_date": forms.DateInput(attrs={"type": "date"}),
            "notes": forms.Textarea(attrs={"rows": 2, "placeholder": "Dosage schedule & instructions"}),
        }


class EmergencyTriageForm(forms.ModelForm):
    """Authorized staff triage form for classifying emergency priority & arrival status."""

    class Meta:
        model = Emergency
        fields = ["priority", "status", "triage_notes"]
        widgets = {
            "triage_notes": forms.TextInput(attrs={"placeholder": "Triage action / bay assignment"}),
        }
