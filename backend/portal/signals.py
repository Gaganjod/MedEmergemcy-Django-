"""Django ORM signals to automatically sync writes into MongoDB database `MedicalDjango`."""

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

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
from .mongo_sync import delete_mongo_doc, model_to_mongo_doc, upsert_mongo_doc

SYNCED_MODELS = (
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
)


for _model in SYNCED_MODELS:
    @receiver(post_save, sender=_model, weak=False)
    def _sync_on_save(sender, instance, **kwargs):
        col, payload = model_to_mongo_doc(instance)
        if col and getattr(instance, "id", None) is not None:
            upsert_mongo_doc(col, instance.id, payload)

    @receiver(post_delete, sender=_model, weak=False)
    def _sync_on_delete(sender, instance, **kwargs):
        col, _ = model_to_mongo_doc(instance)
        if col and getattr(instance, "id", None) is not None:
            delete_mongo_doc(col, instance.id)
