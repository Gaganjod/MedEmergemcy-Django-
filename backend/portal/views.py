"""Django REST Framework views replicating every Medical Emergency Portal API."""

import hashlib
import json
import logging
import math
import os
import secrets
import time
import uuid
import zlib
from datetime import date, timedelta

import requests
from django.conf import settings
from django.contrib.auth import login as django_login, logout as django_logout
from django.contrib.auth.models import Group
from django.core.mail import send_mail
from django.db import connection, transaction
from django.db.models import Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .authentication import (
    AUTH_COOKIE_NAME,
    PORTAL_COOKIE_NAME,
    attach_auth_cookies,
    clear_auth_cookies,
    create_emergency_access_token,
    create_jwt_token,
    get_user_from_request,
    verify_emergency_access_token,
)
from .mongo_sync import MONGO_DB_NAME, get_mongo_status, log_auth_event, sync_user_from_mongo
from .starter_data import seed_user_starter_data
from .models import (
    DEFAULT_WARD_RATES,
    VALID_WARD_TYPES,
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
    PasswordResetToken,
    Prescription,
    Reminder,
    User,
    VolunteerDonor,
    normalize_ward_rates,
)
from .serializers import (
    LoginSerializer,
    RegisterSerializer,
    build_ambulance_map,
    serialize_ambulance,
    serialize_appointment,
    serialize_bed_booking,
    serialize_blood_request,
    serialize_dispatch,
    serialize_doctor,
    serialize_emergency,
    serialize_health_metric,
    serialize_hospital,
    serialize_medical_record,
    serialize_medicine,
    serialize_prescription,
    serialize_reminder,
    serialize_user_profile,
    serialize_user_summary,
    serialize_volunteer_donor,
)

logger = logging.getLogger("portal.views")


class AuthRateThrottle(ScopedRateThrottle):
    scope = "auth"

ERAKTKOSH_BANK_URL = (
    "https://www.eraktkosh.in/JERC/umang/apisetu/dept/eraktkoshapi/ws1/stocknearby"
)
ERAKTKOSH_CAMP_URL = (
    "https://apigw.umangapp.in/externalapi/ws1/eraktkoshApi/campnearby"
)

ALLOWED_RECORD_UPLOAD_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
}
MAX_RECORD_UPLOAD_BYTES = 2 * 1024 * 1024 + 512 * 1024  # 2.5 MB


def _ensure_regional_blood_data():
    """Populate BloodBankCenter & BloodCamp tables from verified regional seed data if empty."""
    from .management.commands.seed_portal import SEED_BLOOD_BANKS, SEED_BLOOD_CAMPS

    if not BloodBankCenter.objects.exists():
        for bank in SEED_BLOOD_BANKS:
            BloodBankCenter.objects.update_or_create(
                code=bank["code"],
                defaults={**bank, "is_active": True},
            )
    if not BloodCamp.objects.exists():
        for camp in SEED_BLOOD_CAMPS:
            BloodCamp.objects.update_or_create(
                camp_code=camp["camp_code"],
                defaults={**camp, "is_active": True},
            )


SEED_HOSPITALS = [
    {
        "name": "Patel Hospital, Jalandhar",
        "address": "Civil Lines, Near Nakodar Chowk, Jalandhar, Punjab 144001",
        "latitude": 31.3186,
        "longitude": 75.5766,
        "phone": "+91-181-244-1000",
        "email": "emergency@patelhospital.com",
        "specializations": ["Cardiology", "Oncology", "Critical Care", "Emergency Medicine"],
        "ward_rates": {"general": 1800, "oxygen": 3500, "emergency": 5000, "icu": 9000},
        "rating": 4.8,
        "wait_time": 12,
        "available_beds": 38,
        "total_beds": 220,
        "ambulance_count": 7,
        "is_emergency_available": True,
    },
    {
        "name": "NHS Hospital (Super Speciality)",
        "address": "GT Road, Near Model Town, Jalandhar, Punjab 144003",
        "latitude": 31.3095,
        "longitude": 75.5798,
        "phone": "+91-181-468-8000",
        "email": "care@nhshospital.in",
        "specializations": ["Neurology", "Orthopedics", "Trauma", "Cardiology"],
        "ward_rates": {"general": 2000, "oxygen": 3800, "emergency": 5500, "icu": 9500},
        "rating": 4.8,
        "wait_time": 10,
        "available_beds": 44,
        "total_beds": 200,
        "ambulance_count": 6,
        "is_emergency_available": True,
    },
    {
        "name": "SGL Charitable Hospital",
        "address": "Garha Road, Near Bus Stand, Jalandhar, Punjab 144022",
        "latitude": 31.3114,
        "longitude": 75.5955,
        "phone": "+91-181-248-0100",
        "email": "helpdesk@sglhospital.org",
        "specializations": ["General Medicine", "Pediatrics", "Gynecology", "Emergency Medicine"],
        "ward_rates": {"general": 900, "oxygen": 1800, "emergency": 3000, "icu": 5500},
        "rating": 4.6,
        "wait_time": 15,
        "available_beds": 52,
        "total_beds": 250,
        "ambulance_count": 8,
        "is_emergency_available": True,
    },
    {
        "name": "Sacred Heart Hospital, Jalandhar",
        "address": "Maqsudan, GT Road, Jalandhar, Punjab 144008",
        "latitude": 31.3512,
        "longitude": 75.5489,
        "phone": "+91-181-267-0011",
        "email": "contact@sacredheartjalandhar.com",
        "specializations": ["Cardiology", "Pulmonology", "Surgery", "Emergency Medicine"],
        "ward_rates": {"general": 1500, "oxygen": 3000, "emergency": 4500, "icu": 8000},
        "rating": 4.7,
        "wait_time": 14,
        "available_beds": 34,
        "total_beds": 180,
        "ambulance_count": 5,
        "is_emergency_available": True,
    },
    {
        "name": "Johal Multi-Speciality Hospital",
        "address": "Hoshiarpur Road, Rama Mandi, Jalandhar, Punjab 144005",
        "latitude": 31.2981,
        "longitude": 75.6305,
        "phone": "+91-181-241-1000",
        "email": "info@johalhospital.com",
        "specializations": ["Trauma", "Orthopedics", "ICU Care", "Neurology"],
        "ward_rates": {"general": 1600, "oxygen": 3200, "emergency": 4800, "icu": 8500},
        "rating": 4.5,
        "wait_time": 11,
        "available_beds": 26,
        "total_beds": 140,
        "ambulance_count": 5,
        "is_emergency_available": True,
    },
    {
        "name": "Capitol Hospital, Jalandhar",
        "address": "Jalandhar-Pathankot Road, Near Kishangarh, Jalandhar, Punjab 144012",
        "latitude": 31.3785,
        "longitude": 75.5912,
        "phone": "+91-181-505-5555",
        "email": "emergency@capitolhospital.in",
        "specializations": ["Cardiology", "Oncology", "Nephrology", "Emergency Medicine"],
        "ward_rates": {"general": 2200, "oxygen": 4000, "emergency": 6000, "icu": 10500},
        "rating": 4.8,
        "wait_time": 9,
        "available_beds": 49,
        "total_beds": 300,
        "ambulance_count": 9,
        "is_emergency_available": True,
    },
    {
        "name": "Civil Hospital Jalandhar",
        "address": "GT Road, Civil Lines, Jalandhar, Punjab 144001",
        "latitude": 31.3268,
        "longitude": 75.5734,
        "phone": "+91-181-222-4500",
        "email": "smo.jalandhar@punjab.gov.in",
        "specializations": ["24/7 Trauma", "Emergency Medicine", "Pediatrics", "General Medicine"],
        "ward_rates": {"general": 400, "oxygen": 900, "emergency": 1500, "icu": 3000},
        "rating": 4.3,
        "wait_time": 18,
        "available_beds": 64,
        "total_beds": 350,
        "ambulance_count": 10,
        "is_emergency_available": True,
    },
    {
        "name": "Apex Hospital Phagwara (Near LPU)",
        "address": "GT Road, Chaheru, Phagwara (Near Jalandhar), Punjab 144411",
        "latitude": 31.2554,
        "longitude": 75.7049,
        "phone": "+91-1824-260-200",
        "email": "emergency@apexphagwara.in",
        "specializations": ["Emergency Medicine", "Trauma", "Orthopedics", "Cardiology"],
        "ward_rates": {"general": 1400, "oxygen": 2800, "emergency": 4200, "icu": 7500},
        "rating": 4.6,
        "wait_time": 8,
        "available_beds": 22,
        "total_beds": 110,
        "ambulance_count": 4,
        "is_emergency_available": True,
    },
]

INDIAN_AMBULANCE_DRIVERS = [
    {"vehicle_number": "MH-01-AB-1234", "driver_name": "Rajesh Kumar", "driver_phone": "+91-98765-43210", "vehicle_type": "advanced"},
    {"vehicle_number": "MH-02-CD-5678", "driver_name": "Amit Sharma", "driver_phone": "+91-98765-43211", "vehicle_type": "basic"},
    {"vehicle_number": "MH-03-EF-9012", "driver_name": "Suresh Patel", "driver_phone": "+91-98765-43212", "vehicle_type": "critical"},
    {"vehicle_number": "DL-04-GH-3456", "driver_name": "Vikram Singh", "driver_phone": "+91-98765-43213", "vehicle_type": "advanced"},
    {"vehicle_number": "DL-05-IJ-7890", "driver_name": "Pradeep Reddy", "driver_phone": "+91-98765-43214", "vehicle_type": "basic"},
    {"vehicle_number": "KA-06-KL-2345", "driver_name": "Arun Gupta", "driver_phone": "+91-98765-43215", "vehicle_type": "critical"},
    {"vehicle_number": "KA-07-MN-6789", "driver_name": "Ramesh Nair", "driver_phone": "+91-98765-43216", "vehicle_type": "advanced"},
    {"vehicle_number": "TN-08-OP-0123", "driver_name": "Sanjay Rao", "driver_phone": "+91-98765-43217", "vehicle_type": "basic"},
    {"vehicle_number": "TN-09-QR-4567", "driver_name": "Mahesh Iyer", "driver_phone": "+91-98765-43218", "vehicle_type": "critical"},
    {"vehicle_number": "GJ-10-ST-8901", "driver_name": "Deepak Desai", "driver_phone": "+91-98765-43219", "vehicle_type": "advanced"},
    {"vehicle_number": "UP-11-UV-2346", "driver_name": "Manoj Verma", "driver_phone": "+91-98765-43220", "vehicle_type": "basic"},
    {"vehicle_number": "RJ-12-WX-6780", "driver_name": "Ashok Joshi", "driver_phone": "+91-98765-43221", "vehicle_type": "critical"},
    {"vehicle_number": "PB-13-YZ-0124", "driver_name": "Harpreet Singh", "driver_phone": "+91-98765-43222", "vehicle_type": "advanced"},
    {"vehicle_number": "WB-14-AB-4568", "driver_name": "Anand Chatterjee", "driver_phone": "+91-98765-43223", "vehicle_type": "basic"},
    {"vehicle_number": "AP-15-CD-8902", "driver_name": "Krishna Murthy", "driver_phone": "+91-98765-43224", "vehicle_type": "critical"},
    {"vehicle_number": "MP-16-EF-2347", "driver_name": "Ravi Jain", "driver_phone": "+91-98765-43225", "vehicle_type": "advanced"},
    {"vehicle_number": "HR-17-GH-6781", "driver_name": "Naveen Kumar", "driver_phone": "+91-98765-43226", "vehicle_type": "basic"},
    {"vehicle_number": "BR-18-IJ-0125", "driver_name": "Ajay Sinha", "driver_phone": "+91-98765-43227", "vehicle_type": "critical"},
    {"vehicle_number": "OR-19-KL-4569", "driver_name": "Dinesh Mishra", "driver_phone": "+91-98765-43228", "vehicle_type": "advanced"},
    {"vehicle_number": "JH-20-MN-8903", "driver_name": "Pankaj Das", "driver_phone": "+91-98765-43229", "vehicle_type": "basic"},
]

INDIAN_DONORS = [
    {"name": "Rajesh Kumar", "phone": "+91 98765 43210", "blood_type": "A+", "total_donations": 15, "last_donation_date": "2024-10-15", "city": "Mumbai"},
    {"name": "Priya Sharma", "phone": "+91 87654 32109", "blood_type": "O-", "total_donations": 12, "last_donation_date": "2024-11-02", "city": "Delhi"},
    {"name": "Amit Patel", "phone": "+91 76543 21098", "blood_type": "B+", "total_donations": 8, "last_donation_date": "2024-09-20", "city": "Ahmedabad"},
    {"name": "Sunita Reddy", "phone": "+91 65432 10987", "blood_type": "AB+", "total_donations": 6, "last_donation_date": "2024-11-10", "city": "Hyderabad"},
    {"name": "Vikram Singh", "phone": "+91 54321 09876", "blood_type": "O+", "total_donations": 20, "last_donation_date": "2024-10-28", "city": "Jaipur"},
    {"name": "Anjali Nair", "phone": "+91 43210 98765", "blood_type": "A-", "total_donations": 10, "last_donation_date": "2024-11-05", "city": "Kochi"},
    {"name": "Suresh Menon", "phone": "+91 32109 87654", "blood_type": "B-", "total_donations": 5, "last_donation_date": "2024-08-15", "city": "Bangalore"},
]


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c * 10) / 10


def _compass_bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> str:
    """Return human compass direction from origin coordinates to destination."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_lon = math.radians(lon2 - lon1)
    x = math.sin(d_lon) * math.cos(phi2)
    y = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(d_lon)
    deg = (math.degrees(math.atan2(x, y)) + 360.0) % 360.0
    dirs = (
        "North",
        "Northeast",
        "East",
        "Southeast",
        "South",
        "Southwest",
        "West",
        "Northwest",
    )
    return dirs[int((deg + 22.5) // 45) % 8]


def _format_distance_text(meters: float) -> str:
    m = max(0, int(round(meters)))
    if m >= 1000:
        return f"{round(m / 1000.0, 1)} km"
    return f"{m} m"


def _format_osrm_instruction(step: dict, dest_name: str) -> str:
    maneuver = step.get("maneuver") or {}
    m_type = maneuver.get("type") or "continue"
    modifier = (maneuver.get("modifier") or "").replace("_", " ").strip()
    street = (step.get("name") or "").strip()
    onto = f" onto {street}" if street else ""
    if m_type == "depart":
        return f"Start heading {modifier or 'forward'}{onto}".strip()
    if m_type == "arrive":
        return f"Arrive at {dest_name}"
    if m_type in {"roundabout", "rotary"}:
        exit_num = maneuver.get("exit")
        exit_part = f" (take exit {exit_num})" if exit_num else ""
        return f"Enter roundabout{exit_part}{onto}"
    if m_type == "turn":
        return f"Turn {modifier or 'ahead'}{onto}".strip()
    if m_type in {"new name", "continue"}:
        return f"Continue {modifier or 'straight'}{onto}".strip()
    if m_type == "merge":
        return f"Merge {modifier or 'ahead'}{onto}".strip()
    if m_type == "fork":
        return f"Keep {modifier or 'straight'} at fork{onto}".strip()
    if m_type in {"on ramp", "off ramp"}:
        return f"Take the ramp {modifier}{onto}".strip()
    return f"{m_type.replace('_', ' ').title()} {modifier}{onto}".strip()


def _build_directions_payload(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    dest_name: str,
    dest_address: str = "",
    dest_phone: str = "",
    mode: str = "driving",
    origin_source: str = "gps",
) -> dict:
    """Resolve turn-by-turn steps via OSRM with reliable Haversine+compass fallback."""
    direct_km = _haversine_km(origin_lat, origin_lng, dest_lat, dest_lng)
    bearing = _compass_bearing(origin_lat, origin_lng, dest_lat, dest_lng)
    osrm_profile = "foot" if mode == "walking" else "driving"

    provider = "estimated"
    distance_km = direct_km
    avg_speed_kmh = 4.8 if mode == "walking" else 30.0
    duration_minutes = max(1, int(round((max(distance_km, 0.1) / avg_speed_kmh) * 60)))
    steps = []
    route_coordinates = [[origin_lat, origin_lng], [dest_lat, dest_lng]]

    try:
        osrm_url = (
            f"https://router.project-osrm.org/route/v1/{osrm_profile}/"
            f"{origin_lng},{origin_lat};{dest_lng},{dest_lat}"
            "?overview=full&geometries=geojson&steps=true"
        )
        resp = requests.get(osrm_url, timeout=4)
        if resp.ok:
            routes = resp.json().get("routes") or []
            if routes:
                route = routes[0]
                geom_coords = (route.get("geometry") or {}).get("coordinates") or []
                if len(geom_coords) >= 2:
                    route_coordinates = [
                        [float(c[1]), float(c[0])]
                        for c in geom_coords
                        if isinstance(c, (list, tuple)) and len(c) >= 2
                    ]
                raw_steps = []
                for leg in route.get("legs") or []:
                    raw_steps.extend(leg.get("steps") or [])
                if raw_steps:
                    provider = "osrm"
                    distance_km = round((route.get("distance") or 0) / 1000.0, 2)
                    duration_minutes = max(1, int(round((route.get("duration") or 60) / 60.0)))
                    for idx, st in enumerate(raw_steps, start=1):
                        man = st.get("maneuver") or {}
                        st_dist = float(st.get("distance") or 0)
                        st_dur = float(st.get("duration") or 0)
                        steps.append(
                            {
                                "index": idx,
                                "instruction": _format_osrm_instruction(st, dest_name),
                                "streetName": (st.get("name") or "").strip(),
                                "distanceMeters": int(round(st_dist)),
                                "distanceText": _format_distance_text(st_dist),
                                "durationMinutes": max(0, int(round(st_dur / 60.0))),
                                "maneuverType": man.get("type") or "continue",
                                "modifier": (man.get("modifier") or "").strip(),
                            }
                        )
    except requests.RequestException as exc:
        logger.info("OSRM route lookup unavailable, using Haversine fallback: %s", exc)

    if not steps:
        steps = [
            {
                "index": 1,
                "instruction": (
                    "Start from your detected GPS coordinates"
                    if origin_source == "gps"
                    else "Start from city center reference point (enable GPS for exact door-to-door turn steps)"
                ),
                "streetName": "",
                "distanceMeters": 0,
                "distanceText": "0 m",
                "durationMinutes": 0,
                "maneuverType": "depart",
                "modifier": "",
            },
            {
                "index": 2,
                "instruction": f"Head {bearing} toward {dest_name} via main connecting road (~{direct_km:.1f} km)",
                "streetName": dest_address,
                "distanceMeters": int(round(direct_km * 1000)),
                "distanceText": _format_distance_text(direct_km * 1000),
                "durationMinutes": duration_minutes,
                "maneuverType": "continue",
                "modifier": bearing.lower(),
            },
            {
                "index": 3,
                "instruction": f"Arrive at {dest_name}" + (f" ({dest_address})" if dest_address else ""),
                "streetName": dest_address,
                "distanceMeters": 0,
                "distanceText": "0 m",
                "durationMinutes": 0,
                "maneuverType": "arrive",
                "modifier": "",
            },
        ]

    gmaps_origin = f"&origin={origin_lat},{origin_lng}" if origin_source == "gps" else ""
    google_maps_url = (
        f"https://www.google.com/maps/dir/?api=1{gmaps_origin}"
        f"&destination={dest_lat},{dest_lng}&travelmode={mode}"
    )
    pad_lat, pad_lng = 0.012, 0.016
    osm_embed_url = (
        "https://www.openstreetmap.org/export/embed.html"
        f"?bbox={dest_lng - pad_lng:.5f}%2C{dest_lat - pad_lat:.5f}%2C"
        f"{dest_lng + pad_lng:.5f}%2C{dest_lat + pad_lat:.5f}"
        f"&layer=mapnik&marker={dest_lat:.5f}%2C{dest_lng:.5f}"
    )
    osm_route_engine = "fossgis_osrm_foot" if mode == "walking" else "fossgis_osrm_car"
    osm_directions_url = (
        f"https://www.openstreetmap.org/directions?engine={osm_route_engine}"
        f"&route={origin_lat}%2C{origin_lng}%3B{dest_lat}%2C{dest_lng}"
    )

    return {
        "success": True,
        "provider": provider,
        "mode": mode,
        "originSource": origin_source,
        "origin": {"lat": origin_lat, "lng": origin_lng},
        "destination": {
            "name": dest_name,
            "address": dest_address,
            "phone": dest_phone,
            "lat": dest_lat,
            "lng": dest_lng,
        },
        "distanceKm": distance_km,
        "durationMinutes": duration_minutes,
        "bearing": bearing,
        "steps": steps,
        "routeCoordinates": route_coordinates,
        "googleMapsUrl": google_maps_url,
        "osmEmbedUrl": osm_embed_url,
        "osmDirectionsUrl": osm_directions_url,
    }


def _validate_ward_rates(raw_rates, existing_rates=None):
    """Validate optional staff-supplied wardRates map and merge into normalized defaults."""
    merged = normalize_ward_rates(existing_rates)
    if raw_rates is None:
        return merged, None
    if not isinstance(raw_rates, dict):
        return None, "wardRates must be an object mapping ward types to daily INR rates"
    for ward_key, val in raw_rates.items():
        if ward_key not in VALID_WARD_TYPES:
            return None, f"Unsupported ward type in wardRates: {ward_key}"
        if isinstance(val, bool):
            return None, f"Invalid daily rate for {ward_key}"
        parsed = _parse_int(val, 0, 200000)
        if parsed is None:
            return None, f"Daily rate for {ward_key} must be an integer between 0 and 200000"
        merged[ward_key] = parsed
    return merged, None


def _parse_int(value, min_val=None, max_val=None):
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        return None
    if min_val is not None and parsed < min_val:
        return None
    if max_val is not None and parsed > max_val:
        return None
    return parsed


def _parse_float(value, min_val=None, max_val=None):
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(parsed):
        return None
    if min_val is not None and parsed < min_val:
        return None
    if max_val is not None and parsed > max_val:
        return None
    return parsed


def _paginate_items(items, request):
    """Apply optional ?page=&limit= slicing without breaking default unpaginated callers."""
    page_raw = request.query_params.get("page")
    limit_raw = request.query_params.get("limit")
    items_list = list(items)
    total = len(items_list)
    if page_raw is None and limit_raw is None:
        return items_list, {"page": 1, "limit": total, "total": total, "totalPages": 1}

    limit = _parse_int(limit_raw, 1, 200) or 20
    page = _parse_int(page_raw, 1) or 1
    total_pages = max(1, math.ceil(total / limit))
    start = (page - 1) * limit
    return items_list[start : start + limit], {
        "page": page,
        "limit": limit,
        "total": total,
        "totalPages": total_pages,
    }


def _require_user(request):
    user = get_user_from_request(request)
    if not user:
        return None, Response(
            {"success": False, "error": "Unauthorized. Please sign in to continue."},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    return user, None


def _require_staff(request, message="Forbidden: Authorized medical staff access required"):
    user, err = _require_user(request)
    if err:
        return None, err
    if not is_authorized_medical_staff(user):
        return None, Response(
            {"success": False, "error": message},
            status=status.HTTP_403_FORBIDDEN,
        )
    return user, None


class HealthCheckView(APIView):
    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
            mongo_info = get_mongo_status()
            db_engine = settings.DATABASES["default"]["ENGINE"]
            if "postgresql" in db_engine:
                storage_mode = "postgres"
                persistent = True
            elif mongo_info.get("connected"):
                storage_mode = "mongodb"
                persistent = True
            elif os.environ.get("VERCEL"):
                storage_mode = "ephemeral_sqlite"
                persistent = False
            else:
                storage_mode = "local_sqlite"
                persistent = True
            return Response(
                {
                    "status": "ok",
                    "backend": "django",
                    "sqlite": "connected",
                    "database": MONGO_DB_NAME,
                    "persistent": persistent,
                    "storageMode": storage_mode,
                    "mongo": mongo_info,
                    "message": f"Connected to Django REST backend + MongoDB {MONGO_DB_NAME}",
                }
            )
        except Exception as exc:
            return Response(
                {"status": "error", "error": str(exc)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class PlatformStatsView(APIView):
    """Public live clinical network telemetry backed by Django ORM & MongoDB MedicalDjango."""

    def get(self, request):
        hospitals = list(Hospital.objects.all())
        total_beds = sum(h.total_beds for h in hospitals)
        available_beds = sum(h.available_beds for h in hospitals)
        wait_times = [h.wait_time for h in hospitals if (h.wait_time or 0) > 0]
        median_wait = (
            sorted(wait_times)[len(wait_times) // 2] if wait_times else 8
        )
        return Response(
            {
                "success": True,
                "stats": {
                    "hospitals": len(hospitals),
                    "totalBeds": total_beds,
                    "availableBeds": available_beds,
                    "doctors": Doctor.objects.filter(is_available=True).count(),
                    "ambulances": Ambulance.objects.filter(is_active=True).count(),
                    "availableAmbulances": Ambulance.objects.filter(
                        is_active=True, status="available"
                    ).count(),
                    "bloodBanks": BloodBankCenter.objects.filter(is_active=True).count(),
                    "volunteerDonors": VolunteerDonor.objects.filter(
                        is_available=True
                    ).count(),
                    "completedResponses": Emergency.objects.filter(
                        status__in=["completed", "arrived", "ambulance_dispatched", "in_transit"]
                    ).count(),
                    "medianWaitMinutes": median_wait,
                    "database": MONGO_DB_NAME,
                },
            }
        )


class LoginView(APIView):
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Email and password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = serializer.validated_data["email"].lower().strip()
        password = serializer.validated_data["password"]
        portal = (request.data.get("portal") or "").strip().lower()
        if portal and portal not in {"patient", "staff"}:
            return Response(
                {"error": "Invalid portal selection"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email=email).first()
        if not user:
            user = sync_user_from_mongo(email=email)
        if not user:
            return Response(
                {"error": "Invalid credentials"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.check_password(password):
            refreshed = sync_user_from_mongo(email=email)
            if refreshed:
                user = refreshed
        if not user.check_password(password):
            return Response(
                {"error": "Invalid credentials"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {"error": "This account is deactivated. Contact your system administrator."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if portal == "staff" and not is_authorized_medical_staff(user):
            return Response(
                {"error": "Access denied: Use Patient Portal Login for patient accounts."},
                status=status.HTTP_403_FORBIDDEN,
            )

        effective_portal = portal or (
            "staff" if user.role in {"doctor", "hospital", "admin"} else "patient"
        )
        django_login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        request.session["active_portal"] = effective_portal
        user._token_portal = effective_portal
        log_auth_event("login", user.email, user.id, "patient" if effective_portal == "patient" else user.role)
        token = create_jwt_token(user, portal=effective_portal)
        resp = Response(
            {
                "user": serialize_user_profile(user),
                "token": token,
                "portal": effective_portal,
                "message": "Login successful",
            }
        )
        return attach_auth_cookies(resp, user, token, portal=effective_portal, request=request)


class RegisterView(APIView):
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        email = (request.data.get("email") or "").lower().strip()
        password = request.data.get("password") or ""
        name = (request.data.get("name") or "").strip()

        if not email or not password or not name:
            return Response(
                {"error": "Email, password, and name are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(email=email).exists() or sync_user_from_mongo(email=email):
            return Response(
                {"error": "User with this email already exists"},
                status=status.HTTP_409_CONFLICT,
            )

        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Invalid registration details"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        password = serializer.validated_data["password"]

        caller = get_user_from_request(request)
        requested_role = serializer.validated_data.get("role", "patient")
        if caller and (caller.is_superuser or caller.role == "admin"):
            role = requested_role
        else:
            # Public sign-up is strictly limited to patient accounts to prevent privilege escalation.
            role = "patient"

        user = User.objects.create_user(
            email=email,
            name=name,
            password=password,
            role=role,
            phone=serializer.validated_data.get("phone", ""),
            is_staff=(role in {"doctor", "hospital", "admin"}),
        )

        group_name = (
            "Administrators"
            if role == "admin"
            else ("HospitalStaff" if role in {"doctor", "hospital"} else "Patients")
        )
        group_obj, _ = Group.objects.get_or_create(name=group_name)
        user.groups.add(group_obj)
        if role in {"patient", "doctor"}:
            seed_user_starter_data(user)

        django_login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        effective_portal = "patient" if role == "patient" else "staff"
        request.session["active_portal"] = effective_portal
        log_auth_event("register", user.email, user.id, user.role)
        token = create_jwt_token(user, portal=effective_portal)
        resp = Response(
            {
                "user": serialize_user_profile(user),
                "token": token,
                "portal": effective_portal,
                "message": "Registration successful",
            },
            status=status.HTTP_201_CREATED,
        )
        return attach_auth_cookies(resp, user, token, portal=effective_portal, request=request)


class LogoutView(APIView):
    def post(self, request):
        user = get_user_from_request(request) or (request.user if request.user.is_authenticated else None)
        if user:
            log_auth_event("logout", getattr(user, "email", ""), getattr(user, "id", None), getattr(user, "role", ""))
        django_logout(request)
        resp = Response({"success": True, "message": "Signed out successfully"})
        return clear_auth_cookies(resp, request=request)


class AuthMeView(APIView):
    """Verify current JWT / cookie session and synchronize portal cookies."""

    def get(self, request):
        user = get_user_from_request(request)
        if not user and getattr(request, "user", None) and request.user.is_authenticated and request.user.is_active:
            user = request.user
            session_portal = request.session.get("active_portal")
            if session_portal in {"patient", "staff"}:
                user._token_portal = session_portal

        if not user or not user.is_active:
            resp = Response({"authenticated": False, "user": None, "portal": None})
            return clear_auth_cookies(resp, request=request)

        token_portal = getattr(user, "_token_portal", None)
        effective_portal = (
            token_portal
            if token_portal in {"patient", "staff"}
            else ("staff" if user.role in {"doctor", "hospital", "admin"} else "patient")
        )
        if effective_portal == "staff" and not is_authorized_medical_staff(user):
            resp = Response({"authenticated": False, "user": None, "portal": None})
            return clear_auth_cookies(resp, request=request)

        auth_header = request.headers.get("Authorization") or request.META.get("HTTP_AUTHORIZATION", "")
        header_token = auth_header.split(" ", 1)[1].strip() if auth_header.startswith("Bearer ") else ""
        cookie_token = (request.COOKIES.get(AUTH_COOKIE_NAME) or "").strip()
        active_token = header_token or cookie_token or create_jwt_token(user, portal=effective_portal)

        resp = Response(
            {
                "authenticated": True,
                "user": serialize_user_profile(user),
                "portal": effective_portal,
                "token": active_token,
            }
        )
        if cookie_token != active_token or request.COOKIES.get(PORTAL_COOKIE_NAME) != effective_portal:
            attach_auth_cookies(resp, user, active_token, portal=effective_portal, request=request)
        else:
            resp["Cache-Control"] = "no-store"
        return resp


class ForgotPasswordView(APIView):
    """Issue a single-use expiring password reset token and email instructions."""

    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        email = (request.data.get("email") or "").lower().strip()
        if not email:
            return Response(
                {"success": False, "error": "Email address is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email=email, is_active=True).first()
        raw_token = None
        if user:
            raw_token = secrets.token_urlsafe(32)
            token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
            PasswordResetToken.objects.filter(user=user, used_at__isnull=True).update(
                used_at=timezone.now()
            )
            PasswordResetToken.objects.create(
                user=user,
                token_hash=token_hash,
                expires_at=timezone.now() + timedelta(minutes=20),
            )
            log_auth_event("password_reset_requested", user.email, user.id, user.role)
            origin = (request.headers.get("Origin") or "").rstrip("/")
            reset_link = (
                f"{origin}/reset-password?token={raw_token}"
                if origin
                else f"/reset-password?token={raw_token}"
            )
            send_mail(
                subject="MedEmergency Password Reset Instructions",
                message=(
                    f"Hello {user.name},\n\n"
                    f"Use this single-use link within 20 minutes to reset your password:\n{reset_link}\n\n"
                    "If you did not request this, you can safely ignore this message."
                ),
                from_email=getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@medemergency.in"),
                recipient_list=[user.email],
                fail_silently=True,
            )

        payload = {
            "success": True,
            "message": "If an active account matches that email, password reset instructions have been sent.",
        }
        if settings.DEBUG and not getattr(settings, "EMAIL_HOST", "") and raw_token:
            payload["devResetUrl"] = f"/reset-password?token={raw_token}"
        return Response(payload)


class ResetPasswordView(APIView):
    """Consume a single-use reset token and update the user's password."""

    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        raw_token = (request.data.get("token") or "").strip()
        new_password = request.data.get("newPassword") or ""
        if not raw_token or len(new_password) < 6:
            return Response(
                {
                    "success": False,
                    "error": "Valid reset token and new password (6+ characters) are required",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        record = (
            PasswordResetToken.objects.select_related("user")
            .filter(token_hash=token_hash)
            .first()
        )
        if not record or not record.is_valid():
            return Response(
                {"success": False, "error": "Reset link is invalid or has expired"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            record.user.set_password(new_password)
            record.user.save(update_fields=["password", "updated_at"])
            now = timezone.now()
            record.used_at = now
            record.save(update_fields=["used_at"])
            PasswordResetToken.objects.filter(user=record.user, used_at__isnull=True).update(
                used_at=now
            )
            log_auth_event("password_reset_completed", record.user.email, record.user.id, record.user.role)

        return Response({"success": True, "message": "Password updated. You can now sign in."})


class ChangePasswordView(APIView):
    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        current_password = request.data.get("currentPassword")
        new_password = request.data.get("newPassword")

        if not current_password or not new_password:
            return Response(
                {"success": False, "error": "Current and new password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 6:
            return Response(
                {
                    "success": False,
                    "error": "New password must be at least 6 characters",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.check_password(current_password):
            return Response(
                {"success": False, "error": "Current password is incorrect"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save()
        return Response({"success": True, "message": "Password changed successfully"})


class ProfileView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        return Response({"success": True, "user": serialize_user_profile(user)})

    def put(self, request):
        user, err = _require_user(request)
        if err:
            return err

        field_map = {
            "name": "name",
            "phone": "phone",
            "height": "height",
            "weight": "weight",
            "bloodType": "blood_type",
            "address": "address",
            "emergencyContact": "emergency_contact",
            "medicalConditions": "medical_conditions",
            "allergies": "allergies",
        }
        for json_key, attr in field_map.items():
            if json_key in request.data and request.data[json_key] is not None:
                setattr(user, attr, request.data[json_key])

        if "dateOfBirth" in request.data:
            dob = request.data.get("dateOfBirth")
            if dob:
                try:
                    user.date_of_birth = date.fromisoformat(str(dob).split("T")[0])
                except ValueError:
                    return Response(
                        {"error": "Invalid dateOfBirth format"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            else:
                user.date_of_birth = None

        user.save()
        return Response({"success": True, "user": serialize_user_profile(user)})


class HospitalListView(APIView):
    def get(self, request):
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")
        specialization = request.query_params.get("specialization")

        hospitals = list(Hospital.objects.all())
        if specialization:
            hospitals = [
                h for h in hospitals if specialization in (h.specializations or [])
            ]

        if lat and lng:
            lat_f = _parse_float(lat, -90, 90)
            lng_f = _parse_float(lng, -180, 180)
            if lat_f is None or lng_f is None:
                return Response(
                    {"error": "Invalid latitude or longitude"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            serialized = [
                serialize_hospital(
                    h, distance=_haversine_km(lat_f, lng_f, h.latitude, h.longitude)
                )
                for h in hospitals
            ]
            serialized.sort(key=lambda item: item["distance"])
        else:
            serialized = [serialize_hospital(h) for h in hospitals]

        paged, pagination = _paginate_items(serialized, request)
        return Response({"hospitals": paged, "pagination": pagination})

    def post(self, request):
        user, err = _require_staff(request, "Forbidden: Only authorized medical staff can create hospitals")
        if err:
            return err
        data = request.data
        loc = data.get("location") or {}
        lat = _parse_float(loc.get("lat", data.get("latitude", 0.0)), -90, 90)
        lng = _parse_float(loc.get("lng", data.get("longitude", 0.0)), -180, 180)
        if lat is None or lng is None:
            return Response(
                {"error": "Valid latitude (-90..90) and longitude (-180..180) are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        rating = _parse_float(data.get("rating", 0), 0, 5)
        wait_time = _parse_int(data.get("waitTime", 0), 0, 1440)
        available_beds = _parse_int(data.get("availableBeds", 0), 0)
        total_beds = _parse_int(data.get("totalBeds", 0), 0)
        ambulance_count = _parse_int(data.get("ambulanceCount", 0), 0)
        if None in (rating, wait_time, available_beds, total_beds, ambulance_count):
            return Response(
                {"error": "Numeric hospital metrics must be valid non-negative numbers"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if available_beds > total_beds:
            return Response(
                {"error": "availableBeds cannot exceed totalBeds"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ward_rates, rate_err = _validate_ward_rates(data.get("wardRates"))
        if rate_err:
            return Response({"error": rate_err}, status=status.HTTP_400_BAD_REQUEST)
        hospital = Hospital.objects.create(
            name=(data.get("name") or "Hospital").strip(),
            address=(data.get("address") or "").strip(),
            latitude=lat,
            longitude=lng,
            phone=(data.get("phone") or "").strip(),
            email=(data.get("email") or "contact@hospital.org").strip(),
            specializations=data.get("specializations") or [],
            ward_rates=ward_rates,
            rating=rating,
            wait_time=wait_time,
            available_beds=available_beds,
            total_beds=total_beds,
            ambulance_count=ambulance_count,
            is_emergency_available=bool(data.get("isEmergencyAvailable", True)),
        )
        return Response(
            {
                "hospital": serialize_hospital(hospital),
                "message": "Hospital created successfully",
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        user, err = _require_staff(request, "Forbidden: Only authorized medical staff can update hospitals")
        if err:
            return err
        hid = _parse_int(request.data.get("id"))
        if not hid:
            return Response(
                {"error": "Hospital ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            hospital = Hospital.objects.get(id=hid)
        except Hospital.DoesNotExist:
            return Response(
                {"error": "Hospital not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        updates = {
            "name": "name",
            "address": "address",
            "phone": "phone",
            "email": "email",
            "specializations": "specializations",
            "isEmergencyAvailable": "is_emergency_available",
        }
        for key, attr in updates.items():
            if key in request.data:
                setattr(hospital, attr, request.data[key])
        for num_key, attr, parser, bounds in (
            ("rating", "rating", _parse_float, (0, 5)),
            ("waitTime", "wait_time", _parse_int, (0, 1440)),
            ("availableBeds", "available_beds", _parse_int, (0, None)),
            ("totalBeds", "total_beds", _parse_int, (0, None)),
            ("ambulanceCount", "ambulance_count", _parse_int, (0, None)),
        ):
            if num_key in request.data:
                parsed = parser(request.data[num_key], bounds[0], bounds[1])
                if parsed is None:
                    return Response(
                        {"error": f"Invalid value for {num_key}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                setattr(hospital, attr, parsed)
        if "wardRates" in request.data:
            ward_rates, rate_err = _validate_ward_rates(
                request.data.get("wardRates"), existing_rates=hospital.ward_rates
            )
            if rate_err:
                return Response({"error": rate_err}, status=status.HTTP_400_BAD_REQUEST)
            hospital.ward_rates = ward_rates
        if hospital.available_beds > hospital.total_beds:
            return Response(
                {"error": "availableBeds cannot exceed totalBeds"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        hospital.save()
        return Response(
            {
                "hospital": serialize_hospital(hospital),
                "message": "Hospital updated successfully",
            }
        )


class HospitalNearbyView(APIView):
    def post(self, request):
        latitude = request.data.get("latitude")
        longitude = request.data.get("longitude")
        radius = _parse_float(request.data.get("radius", 5000), 100, 100000) or 5000

        if latitude is None or longitude is None:
            return Response(
                {"success": False, "message": "Latitude and longitude are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        lat_f = _parse_float(latitude, -90, 90)
        lng_f = _parse_float(longitude, -180, 180)
        if lat_f is None or lng_f is None:
            return Response(
                {"success": False, "message": "Valid latitude (-90..90) and longitude (-180..180) are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        api_key = getattr(settings, "GOOGLE_PLACES_API_KEY", "")
        if api_key:
            try:
                resp = requests.post(
                    "https://places.googleapis.com/v1/places:searchNearby",
                    headers={
                        "Content-Type": "application/json",
                        "X-Goog-Api-Key": api_key,
                        "X-Goog-FieldMask": (
                            "places.id,places.displayName,places.formattedAddress,"
                            "places.location,places.rating,places.userRatingCount,"
                            "places.nationalPhoneNumber,places.internationalPhoneNumber,"
                            "places.regularOpeningHours,places.currentOpeningHours,places.photos"
                        ),
                    },
                    json={
                        "includedTypes": ["hospital"],
                        "maxResultCount": 10,
                        "locationRestriction": {
                            "circle": {
                                "center": {"latitude": lat_f, "longitude": lng_f},
                                "radius": float(radius),
                            }
                        },
                        "rankPreference": "DISTANCE",
                    },
                    timeout=5,
                )
                if resp.ok:
                    places = resp.json().get("places", [])
                    if places:
                        hospitals = []
                        for place in places:
                            current_open = (place.get("currentOpeningHours") or {}).get("openNow")
                            reg_open = (place.get("regularOpeningHours") or {}).get("openNow")
                            is_open = current_open if current_open is not None else (reg_open if reg_open is not None else True)
                            loc = place.get("location") or {}
                            place_name = (place.get("displayName") or {}).get("text", "Unknown Hospital")
                            place_id = place.get("id") or place_name
                            db_match = Hospital.objects.filter(name__iexact=place_name).first()
                            if db_match:
                                total_beds = db_match.total_beds
                                available_beds = db_match.available_beds
                                place_ward_rates = normalize_ward_rates(db_match.ward_rates)
                            else:
                                seed_num = zlib.crc32(str(place_id).encode("utf-8"))
                                total_beds = 80 + (seed_num % 17) * 10
                                available_beds = 6 + ((seed_num >> 4) % max(10, total_beds // 3))
                                if not is_open:
                                    available_beds = 0
                                place_ward_rates = normalize_ward_rates(None)
                            hospitals.append(
                                {
                                    "id": place.get("id"),
                                    "name": place_name,
                                    "address": place.get("formattedAddress", "Address not available"),
                                    "latitude": loc.get("latitude"),
                                    "longitude": loc.get("longitude"),
                                    "rating": place.get("rating", 0),
                                    "totalRatings": place.get("userRatingCount", 0),
                                    "phone": place.get("nationalPhoneNumber") or place.get("internationalPhoneNumber") or "",
                                    "isEmergencyAvailable": is_open,
                                    "availableBeds": available_beds,
                                    "totalBeds": total_beds,
                                    "occupiedBeds": max(0, total_beds - available_beds),
                                    "wardRates": place_ward_rates,
                                    "startingBedPriceInr": min(place_ward_rates.values()),
                                    "photoReference": (place.get("photos") or [{}])[0].get("name"),
                                }
                            )
                        return Response(
                            {"success": True, "hospitals": hospitals, "count": len(hospitals)}
                        )
            except requests.RequestException as exc:
                logger.warning("Google Places lookup failed, using local hospital directory: %s", exc)

        # Fallback to seeded Django Hospital models
        db_hospitals = list(Hospital.objects.all())
        if not db_hospitals:
            for item in SEED_HOSPITALS:
                db_hospitals.append(Hospital.objects.create(**item))

        serialized = [
            serialize_hospital(
                h, distance=_haversine_km(lat_f, lng_f, h.latitude, h.longitude)
            )
            for h in db_hospitals
        ]
        serialized.sort(key=lambda item: item["distance"])
        return Response(
            {"success": True, "hospitals": serialized, "count": len(serialized)}
        )


class HospitalSeedView(APIView):
    def post(self, request):
        _, err = _require_staff(request, "Forbidden: Only authorized medical staff can seed hospitals")
        if err:
            return err
        existing_count = Hospital.objects.count()
        if existing_count > 0:
            return Response(
                {"message": "Database already seeded", "count": existing_count}
            )

        created = [Hospital.objects.create(**item) for item in SEED_HOSPITALS]
        return Response(
            {
                "message": "Database seeded successfully",
                "hospitals": [serialize_hospital(h) for h in created],
            },
            status=status.HTTP_201_CREATED,
        )


class HospitalDirectionsView(APIView):
    """Return turn-by-turn directions, distance, ETA, and map URLs to a hospital."""

    def _handle(self, params):
        mode = (params.get("mode") or "driving").strip().lower()
        if mode not in {"driving", "walking"}:
            return Response(
                {"success": False, "error": "mode must be 'driving' or 'walking'"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        hospital_obj = None
        raw_hid = params.get("hospitalId")
        if raw_hid is not None and str(raw_hid).strip() != "":
            hid = _parse_int(raw_hid)
            if hid:
                hospital_obj = Hospital.objects.filter(id=hid).first()
                if not hospital_obj:
                    return Response(
                        {"success": False, "error": "Hospital not found"},
                        status=status.HTTP_404_NOT_FOUND,
                    )

        if hospital_obj:
            dest_lat = hospital_obj.latitude
            dest_lng = hospital_obj.longitude
            dest_name = hospital_obj.name
            dest_address = hospital_obj.address
            dest_phone = hospital_obj.phone
        else:
            dest_lat = _parse_float(params.get("destLat"), -90, 90)
            dest_lng = _parse_float(params.get("destLng"), -180, 180)
            if dest_lat is None or dest_lng is None:
                return Response(
                    {"success": False, "error": "Valid hospitalId or destLat/destLng coordinates are required"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            dest_name = (params.get("destName") or "Destination Hospital").strip()
            dest_address = (params.get("destAddress") or "").strip()
            dest_phone = (params.get("destPhone") or "").strip()

        raw_olat = params.get("originLat")
        raw_olng = params.get("originLng")
        if raw_olat is not None and raw_olng is not None and str(raw_olat).strip() != "" and str(raw_olng).strip() != "":
            origin_lat = _parse_float(raw_olat, -90, 90)
            origin_lng = _parse_float(raw_olng, -180, 180)
            if origin_lat is None or origin_lng is None:
                return Response(
                    {"success": False, "error": "originLat (-90..90) and originLng (-180..180) must be valid coordinates"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            origin_source = "gps"
        else:
            origin_lat, origin_lng = 31.3260, 75.5762
            origin_source = "default"

        payload = _build_directions_payload(
            origin_lat=origin_lat,
            origin_lng=origin_lng,
            dest_lat=dest_lat,
            dest_lng=dest_lng,
            dest_name=dest_name,
            dest_address=dest_address,
            dest_phone=dest_phone,
            mode=mode,
            origin_source=origin_source,
        )
        if hospital_obj:
            payload["hospital"] = serialize_hospital(
                hospital_obj,
                distance=payload["distanceKm"],
            )
        return Response(payload)

    def get(self, request):
        return self._handle(request.query_params)

    def post(self, request):
        return self._handle(request.data)


class AmbulanceNearbyView(APIView):
    def post(self, request):
        latitude = request.data.get("latitude")
        longitude = request.data.get("longitude")
        if latitude is None or longitude is None:
            return Response(
                {"success": False, "error": "Latitude and longitude are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ambulances = list(
            Ambulance.objects.filter(is_active=True, status="available")[:10]
        )
        return Response(
            {
                "success": True,
                "ambulances": [
                    {
                        "id": str(a.id),
                        "vehicleNumber": a.vehicle_number,
                        "driverName": a.driver_name,
                        "driverPhone": a.driver_phone,
                        "status": a.status,
                        "vehicleType": a.vehicle_type,
                    }
                    for a in ambulances
                ],
                "count": len(ambulances),
            }
        )


class AmbulanceSeedView(APIView):
    def post(self, request):
        _, err = _require_staff(request, "Forbidden: Only authorized medical staff can reset ambulance fleet")
        if err:
            return err
        locations = [
            (19.0760, 72.8777),
            (28.7041, 77.1025),
            (12.9716, 77.5946),
            (13.0827, 80.2707),
            (23.0225, 72.5714),
            (26.9124, 75.7873),
            (30.7333, 76.7794),
            (22.5726, 88.3639),
            (17.3850, 78.4867),
            (23.2599, 77.4126),
        ]
        with transaction.atomic():
            Ambulance.objects.all().delete()
            created = []
            for idx, driver in enumerate(INDIAN_AMBULANCE_DRIVERS):
                lat, lng = locations[idx % len(locations)]
                amb_status = "available" if idx % 3 != 2 else "busy"
                created.append(
                    Ambulance.objects.create(
                        vehicle_number=driver["vehicle_number"],
                        driver_name=driver["driver_name"],
                        driver_phone=driver["driver_phone"],
                        vehicle_type=driver["vehicle_type"],
                        status=amb_status,
                        latitude=lat,
                        longitude=lng,
                        is_active=True,
                    )
                )
        return Response(
            {
                "success": True,
                "message": f"Successfully seeded {len(created)} ambulance drivers",
                "count": len(created),
            }
        )


class AmbulanceDispatchView(APIView):
    def _resolve_patient_id(self, request):
        auth_header = request.headers.get("Authorization") or request.META.get(
            "HTTP_AUTHORIZATION", ""
        )
        if not auth_header.startswith("Bearer "):
            return "testUser", None
        user = get_user_from_request(request)
        if not user:
            return None, Response(
                {"success": False, "error": "Unauthorized"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return str(user.id), None

    def get(self, request):
        patient_id, err = self._resolve_patient_id(request)
        if err:
            return err
        records = AmbulanceDispatch.objects.filter(patient_id=patient_id)[:20]
        return Response(
            {"success": True, "records": [serialize_dispatch(r) for r in records]}
        )

    def post(self, request):
        patient_id, err = self._resolve_patient_id(request)
        if err:
            return err

        location = request.data.get("location") or {}
        lat_f = _parse_float(location.get("lat"), -90, 90)
        lng_f = _parse_float(location.get("lng"), -180, 180)
        if lat_f is None or lng_f is None:
            return Response(
                {"success": False, "error": "Invalid location coordinates"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            available_amb = Ambulance.objects.filter(
                is_active=True, status="available"
            ).first()
            ambulance_id = available_amb.vehicle_number if available_amb else "AMB-001"
            if available_amb:
                available_amb.status = "on_route"
                available_amb.save(update_fields=["status", "updated_at"])

            nearest_hospital = Hospital.objects.first()
            destination = (
                nearest_hospital.name if nearest_hospital else "City General Hospital"
            )

            dispatch = AmbulanceDispatch.objects.create(
                dispatch_id=f"DISP-{int(time.time() * 1000)}",
                patient_id=patient_id,
                ambulance_id=ambulance_id,
                status="DISPATCHED",
                eta_minutes=5,
                destination=destination,
                latitude=lat_f,
                longitude=lng_f,
                address=location.get("address", ""),
            )

        return Response(
            {"success": True, "dispatch": serialize_dispatch(dispatch)},
            status=status.HTTP_201_CREATED,
        )


class EmergencyView(APIView):
    def get(self, request):
        eid = _parse_int(request.query_params.get("id"))
        if eid:
            try:
                emergency = Emergency.objects.select_related("assigned_hospital", "triaged_by").get(id=eid)
            except Emergency.DoesNotExist:
                return Response(
                    {"success": False, "error": "Emergency not found"},
                    status=status.HTTP_404_NOT_FOUND,
                )
            serialized = serialize_emergency(emergency)
            return Response(
                {
                    "success": True,
                    "emergency": serialized,
                    "emergencies": [serialized],
                }
            )

        status_filter = request.query_params.get("status")
        patient_id = request.query_params.get("patientId")
        user = get_user_from_request(request)

        qs = Emergency.objects.select_related("assigned_hospital", "triaged_by").all()
        if status_filter:
            qs = qs.filter(status=status_filter)

        if patient_id == "me":
            qs = qs.filter(patient=user) if user else qs.none()
        elif not is_authorized_medical_staff(user):
            if not user:
                return Response(
                    {"success": False, "error": "Authentication required to list emergencies"},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            qs = qs.filter(patient=user)
        elif patient_id and _parse_int(patient_id):
            qs = qs.filter(patient_id=_parse_int(patient_id))

        emergencies = list(qs)
        amb_map = build_ambulance_map(emergencies)
        serialized_list = [serialize_emergency(e, ambulance_map=amb_map) for e in emergencies]
        paged, pagination = _paginate_items(serialized_list, request)
        return Response(
            {
                "success": True,
                "emergencies": paged,
                "pagination": pagination,
            }
        )

    def post(self, request):
        patient_name = (request.data.get("patientName") or "").strip()
        patient_phone = (request.data.get("patientPhone") or "").strip()
        emergency_type = (request.data.get("emergencyType") or "").strip()
        location = request.data.get("location") or {}
        lat_f = _parse_float(location.get("lat"), -90, 90)
        lng_f = _parse_float(location.get("lng"), -180, 180)

        if (
            not patient_name
            or not patient_phone
            or not emergency_type
            or lat_f is None
            or lng_f is None
        ):
            return Response(
                {"success": False, "error": "Missing or invalid required SOS fields"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = get_user_from_request(request)
        assigned_hospital = None
        hid = _parse_int(request.data.get("assignedHospitalId"))
        if hid:
            assigned_hospital = Hospital.objects.filter(id=hid).first()
        if assigned_hospital is None:
            candidates = list(Hospital.objects.filter(is_emergency_available=True))
            if candidates:
                candidates.sort(
                    key=lambda h: _haversine_km(lat_f, lng_f, h.latitude, h.longitude)
                )
                assigned_hospital = candidates[0]

        priority = request.data.get("priority")
        if priority not in {"critical", "high", "medium", "low"}:
            priority = "critical" if emergency_type in {"cardiac", "stroke", "breathing"} else "high"

        emergency = Emergency.objects.create(
            patient=user,
            patient_name=patient_name,
            patient_phone=patient_phone,
            emergency_type=emergency_type,
            symptoms=request.data.get("symptoms") or [],
            latitude=lat_f,
            longitude=lng_f,
            address=location.get("address", ""),
            status="pending",
            priority=priority,
            assigned_hospital=assigned_hospital,
            notes=request.data.get("notes") or request.data.get("description") or "",
        )
        return Response(
            {
                "success": True,
                "emergency": serialize_emergency(emergency),
                "cancelToken": create_emergency_access_token(emergency.id),
                "message": "Emergency request created and awaiting medical staff dispatch",
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        eid = _parse_int(request.data.get("id"))
        if not eid:
            return Response(
                {"error": "Emergency ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            emergency = Emergency.objects.select_related("assigned_hospital", "triaged_by").get(id=eid)
        except Emergency.DoesNotExist:
            return Response(
                {"error": "Emergency not found"}, status=status.HTTP_404_NOT_FOUND
            )

        user = get_user_from_request(request)
        cancel_token = request.data.get("cancelToken") or request.headers.get("X-SOS-Token", "")
        is_staff = is_authorized_medical_staff(user)
        is_owner = bool(
            (user and emergency.patient_id == user.id)
            or verify_emergency_access_token(cancel_token, emergency.id)
        )
        if not is_staff and not is_owner:
            return Response(
                {"success": False, "error": "Forbidden: You cannot modify this emergency request"},
                status=status.HTTP_403_FORBIDDEN if (user or cancel_token) else status.HTTP_401_UNAUTHORIZED,
            )

        new_status = request.data.get("status")
        valid_statuses = {
            "pending",
            "accepted",
            "ambulance_dispatched",
            "in_transit",
            "arrived",
            "completed",
            "cancelled",
        }
        if new_status:
            if new_status not in valid_statuses:
                return Response(
                    {"error": "Invalid emergency status"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not is_staff and new_status != "cancelled":
                return Response(
                    {"success": False, "error": "Forbidden: Only authorized medical staff can advance SOS status"},
                    status=status.HTTP_403_FORBIDDEN,
                )
            emergency.status = new_status

        if is_staff:
            if request.data.get("assignedHospitalId"):
                hid = _parse_int(request.data["assignedHospitalId"])
                if hid:
                    emergency.assigned_hospital_id = hid
            if request.data.get("assignedAmbulanceId"):
                emergency.assigned_ambulance_id = str(request.data["assignedAmbulanceId"])
            if request.data.get("estimatedArrival") is not None:
                eta = _parse_int(request.data["estimatedArrival"], 1, 180)
                if eta is None:
                    return Response(
                        {"error": "estimatedArrival must be between 1 and 180 minutes"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                emergency.estimated_arrival = eta

        if new_status in {"completed", "cancelled"} and emergency.assigned_ambulance_id:
            Ambulance.objects.filter(
                vehicle_number=emergency.assigned_ambulance_id
            ).update(status="available")

        emergency.save()
        emergency.refresh_from_db()
        return Response(
            {
                "success": True,
                "emergency": serialize_emergency(emergency),
                "message": "Emergency updated successfully",
            }
        )


class AppointmentView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        appointments = [
            serialize_appointment(a)
            for a in Appointment.objects.select_related("user", "approved_by").filter(user=user)
        ]
        paged, pagination = _paginate_items(appointments, request)
        return Response(
            {
                "success": True,
                "appointments": paged,
                "pagination": pagination,
            }
        )

    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        doctor_name = request.data.get("doctorName")
        specialization = request.data.get("specialization")
        hospital = request.data.get("hospital")
        appt_date = request.data.get("date")
        appt_time = request.data.get("time")

        if not all([doctor_name, specialization, hospital, appt_date, appt_time]):
            return Response(
                {"success": False, "error": "Missing required fields"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        appointment = Appointment.objects.create(
            user=user,
            doctor_name=doctor_name,
            specialization=specialization,
            hospital=hospital,
            date=appt_date,
            time=appt_time,
            type=request.data.get("type") or "Consultation",
            notes=request.data.get("notes") or "",
            status="pending",
        )
        return Response(
            {"success": True, "appointment": serialize_appointment(appointment)}
        )

    def put(self, request):
        user, err = _require_user(request)
        if err:
            return err

        aid = _parse_int(request.data.get("id"))
        if not aid:
            return Response(
                {"success": False, "error": "Appointment ID required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            appointment = Appointment.objects.get(id=aid, user=user)
        except Appointment.DoesNotExist:
            return Response(
                {"success": False, "error": "Appointment not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        requested_status = request.data.get("status")
        if requested_status == "scheduled" and not is_authorized_medical_staff(user):
            return Response(
                {
                    "success": False,
                    "error": "Only authorized medical staff can approve appointments",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        field_map = {
            "doctorName": "doctor_name",
            "specialization": "specialization",
            "hospital": "hospital",
            "date": "date",
            "time": "time",
            "type": "type",
            "notes": "notes",
            "status": "status",
        }
        for key, attr in field_map.items():
            if key in request.data and request.data[key] is not None:
                setattr(appointment, attr, request.data[key])
        appointment.save()
        return Response(
            {"success": True, "appointment": serialize_appointment(appointment)}
        )

    def delete(self, request):
        user, err = _require_user(request)
        if err:
            return err

        aid = _parse_int(request.query_params.get("id"))
        if not aid:
            return Response(
                {"success": False, "error": "Appointment ID required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted, _ = Appointment.objects.filter(id=aid, user=user).delete()
        if not deleted:
            return Response(
                {"success": False, "error": "Appointment not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"success": True, "message": "Appointment deleted"})


class MedicalRecordView(APIView):
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        records = [serialize_medical_record(r) for r in MedicalRecord.objects.filter(user=user)]
        paged, pagination = _paginate_items(records, request)
        return Response(
            {
                "success": True,
                "records": paged,
                "pagination": pagination,
            }
        )

    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        title = (request.data.get("title") or "").strip()
        rec_date = (request.data.get("date") or "").strip()
        rec_type = (request.data.get("type") or "").strip()
        if not title or not rec_date or not rec_type:
            return Response(
                {"success": False, "error": "Title, date and type are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uploaded = request.FILES.get("file") if hasattr(request, "FILES") else None
        att_name = ""
        att_mime = ""
        att_size = 0
        att_data = None
        if uploaded:
            att_mime = (getattr(uploaded, "content_type", "") or "").lower()
            if att_mime not in ALLOWED_RECORD_UPLOAD_TYPES:
                return Response(
                    {"success": False, "error": "Only PDF, PNG, JPG, or WEBP attachments are supported"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if uploaded.size > MAX_RECORD_UPLOAD_BYTES:
                return Response(
                    {"success": False, "error": "Attachment size cannot exceed 2.5 MB"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            att_name = (uploaded.name or "document")[:250]
            att_size = int(uploaded.size)
            att_data = uploaded.read()

        record = MedicalRecord.objects.create(
            user=user,
            title=title,
            date=rec_date,
            type=rec_type,
            doctor=(request.data.get("doctor") or "").strip(),
            hospital=(request.data.get("hospital") or "").strip(),
            notes=(request.data.get("notes") or "").strip(),
            file_url=(request.data.get("fileUrl") or "").strip(),
            attachment_name=att_name,
            attachment_mime=att_mime,
            attachment_size=att_size,
            attachment_data=att_data,
        )
        return Response({"success": True, "record": serialize_medical_record(record)})

    def put(self, request):
        user, err = _require_user(request)
        if err:
            return err

        rid = _parse_int(request.data.get("id"))
        if not rid:
            return Response(
                {"success": False, "error": "Record ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            record = MedicalRecord.objects.get(id=rid, user=user)
        except MedicalRecord.DoesNotExist:
            return Response(
                {"success": False, "error": "Record not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        field_map = {
            "title": "title",
            "date": "date",
            "type": "type",
            "doctor": "doctor",
            "hospital": "hospital",
            "notes": "notes",
            "fileUrl": "file_url",
        }
        for key, attr in field_map.items():
            if key in request.data and request.data[key] is not None:
                setattr(record, attr, request.data[key])
        record.save()
        return Response({"success": True, "record": serialize_medical_record(record)})

    def delete(self, request):
        user, err = _require_user(request)
        if err:
            return err

        rid = _parse_int(request.query_params.get("id"))
        if not rid:
            return Response(
                {"success": False, "error": "Record ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted, _ = MedicalRecord.objects.filter(id=rid, user=user).delete()
        if not deleted:
            return Response(
                {"success": False, "error": "Record not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"success": True, "message": "Record deleted"})


class MedicalRecordFileView(APIView):
    """Owner or authorized clinical staff download/preview for an uploaded MedicalRecord attachment."""

    def get(self, request, record_id):
        user, err = _require_user(request)
        if err:
            return err
        try:
            record = MedicalRecord.objects.get(id=int(record_id))
        except (MedicalRecord.DoesNotExist, ValueError, TypeError):
            return Response({"error": "Medical record not found"}, status=status.HTTP_404_NOT_FOUND)

        if record.user_id != user.id and not is_authorized_medical_staff(user):
            return Response({"error": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)

        if not record.attachment_data:
            return Response({"error": "No uploaded document attached"}, status=status.HTTP_404_NOT_FOUND)

        resp = HttpResponse(
            bytes(record.attachment_data),
            content_type=record.attachment_mime or "application/octet-stream",
        )
        safe_name = (record.attachment_name or f"record-{record.id}").replace('"', "")
        resp["Content-Disposition"] = f'inline; filename="{safe_name}"'
        resp["X-Content-Type-Options"] = "nosniff"
        return resp


class HealthMetricView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        latest = HealthMetric.objects.filter(user=user).first()
        return Response(
            {
                "success": True,
                "metric": serialize_health_metric(latest) if latest else None,
            }
        )

    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        parsed = {}
        for json_key, attr, bounds in (
            ("heartRate", "heart_rate", (20, 300)),
            ("bloodPressureSystolic", "blood_pressure_systolic", (40, 300)),
            ("bloodPressureDiastolic", "blood_pressure_diastolic", (20, 200)),
            ("bloodSugar", "blood_sugar", (20, 1000)),
            ("weight", "weight", (1, 500)),
            ("height", "height", (30, 300)),
            ("temperature", "temperature", (80, 115)),
            ("oxygenLevel", "oxygen_level", (40, 100)),
        ):
            raw = request.data.get(json_key)
            if raw not in (None, ""):
                val = _parse_float(raw, bounds[0], bounds[1])
                if val is None:
                    return Response(
                        {"success": False, "error": f"Invalid value for {json_key}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                parsed[attr] = val
            else:
                parsed[attr] = None

        metric = HealthMetric.objects.create(
            user=user,
            notes=request.data.get("notes") or "",
            **parsed,
        )
        return Response(
            {"success": True, "metric": serialize_health_metric(metric)},
            status=status.HTTP_201_CREATED,
        )

    def put(self, request):
        user, err = _require_user(request)
        if err:
            return err

        mid = _parse_int(request.data.get("id"))
        if not mid:
            return Response(
                {"success": False, "error": "Metric ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            metric = HealthMetric.objects.get(id=mid, user=user)
        except HealthMetric.DoesNotExist:
            return Response(
                {"success": False, "error": "Metric not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        field_map = {
            "heartRate": "heart_rate",
            "bloodPressureSystolic": "blood_pressure_systolic",
            "bloodPressureDiastolic": "blood_pressure_diastolic",
            "bloodSugar": "blood_sugar",
            "weight": "weight",
            "height": "height",
            "temperature": "temperature",
            "oxygenLevel": "oxygen_level",
            "notes": "notes",
        }
        for key, attr in field_map.items():
            if key in request.data:
                setattr(metric, attr, request.data[key])
        metric.save()
        return Response({"success": True, "metric": serialize_health_metric(metric)})


class ReminderView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        reminders = Reminder.objects.filter(user=user, is_active=True)
        return Response(
            {
                "success": True,
                "reminders": [serialize_reminder(r) for r in reminders],
            }
        )

    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        name = request.data.get("name")
        dosage = request.data.get("dosage")
        rem_time = request.data.get("time")
        if not name or not dosage or not rem_time:
            return Response(
                {"success": False, "error": "Name, dosage and time are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reminder = Reminder.objects.create(
            user=user,
            name=name,
            dosage=dosage,
            time=rem_time,
            frequency=request.data.get("frequency") or "daily",
            notes=request.data.get("notes") or "",
        )
        return Response({"success": True, "reminder": serialize_reminder(reminder)})

    def put(self, request):
        user, err = _require_user(request)
        if err:
            return err

        rid = _parse_int(request.data.get("id"))
        if not rid:
            return Response(
                {"success": False, "error": "Reminder ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            reminder = Reminder.objects.get(id=rid, user=user)
        except Reminder.DoesNotExist:
            return Response(
                {"success": False, "error": "Reminder not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        for key, attr in {
            "name": "name",
            "dosage": "dosage",
            "time": "time",
            "frequency": "frequency",
            "notes": "notes",
        }.items():
            if key in request.data and request.data[key] is not None:
                setattr(reminder, attr, request.data[key])

        if isinstance(request.data.get("taken"), bool):
            reminder.taken = request.data["taken"]
            reminder.taken_at = timezone.now() if reminder.taken else None

        reminder.save()
        return Response({"success": True, "reminder": serialize_reminder(reminder)})

    def delete(self, request):
        user, err = _require_user(request)
        if err:
            return err

        rid = _parse_int(request.query_params.get("id"))
        if not rid:
            return Response(
                {"success": False, "error": "Reminder ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated = Reminder.objects.filter(id=rid, user=user).update(is_active=False)
        if not updated:
            return Response(
                {"success": False, "error": "Reminder not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"success": True, "message": "Reminder deleted"})


def _normalize_blood_type(btype: str) -> str:
    return (
        btype.replace("-Ve", "-")
        .replace("+Ve", "+")
        .replace("Oh-VE", "O-")
        .replace("Oh+VE", "O+")
    )


def _parse_availability(available: str, moderate: str, not_available: str):
    result = []
    for raw, level in (
        (available, "available"),
        (moderate, "moderate"),
        (not_available, "unavailable"),
    ):
        if not raw:
            continue
        for item in [s.strip() for s in raw.split(",") if s.strip()]:
            if ":" in item:
                btype, qty = [p.strip() for p in item.split(":", 1)]
                try:
                    qty_int = int(qty)
                except ValueError:
                    qty_int = 0
                result.append(
                    {
                        "type": _normalize_blood_type(btype),
                        "quantity": qty_int,
                        "status": level,
                    }
                )
    return result


def _serialize_db_blood_bank(center: BloodBankCenter, lat_f: float, lng_f: float, blood_type_filter: str = "") -> dict:
    stock = center.stock_units or {}
    blood_types = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
    availability = []
    for bt in blood_types:
        if blood_type_filter and blood_type_filter.lower() != "all" and bt != blood_type_filter:
            continue
        qty = int(stock.get(bt, 0) or 0)
        level = "available" if qty >= 6 else ("moderate" if qty > 0 else "unavailable")
        availability.append({"type": bt, "quantity": qty, "status": level})
    return {
        "id": center.code,
        "dbId": str(center.id),
        "name": center.name,
        "address": center.address,
        "phone": center.phone,
        "type": center.category,
        "email": center.email,
        "distance": _haversine_km(lat_f, lng_f, center.latitude, center.longitude),
        "latitude": center.latitude,
        "longitude": center.longitude,
        "lastUpdate": (
            center.last_verified_at.date().isoformat()
            if center.last_verified_at
            else date.today().isoformat()
        ),
        "status": "active" if center.is_active else "inactive",
        "availability": availability,
    }


class BloodBankView(APIView):
    def get(self, request):
        lat_f = _parse_float(request.query_params.get("latitude", 31.3260), -90, 90) or 31.3260
        lng_f = _parse_float(request.query_params.get("longitude", 75.5762), -180, 180) or 75.5762
        blood_type = (request.query_params.get("bloodType") or "").strip()
        _ensure_regional_blood_data()
        centers = [
            _serialize_db_blood_bank(c, lat_f, lng_f, blood_type)
            for c in BloodBankCenter.objects.filter(is_active=True)
        ]
        centers.sort(key=lambda item: item["distance"])
        return Response(
            {
                "success": True,
                "total": len(centers),
                "bloodBanks": centers,
                "source": "verified_network",
                "message": "Verified regional partner blood bank inventory",
            }
        )

    def post(self, request):
        lat = request.data.get("latitude")
        lng = request.data.get("longitude")
        radius = request.data.get("radius", "50000")
        blood_type = (request.data.get("bloodType") or "").strip()

        lat_f = _parse_float(lat, -90, 90)
        lng_f = _parse_float(lng, -180, 180)
        if lat_f is None or lng_f is None:
            return Response(
                {"error": "Valid latitude and longitude are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            resp = requests.post(
                ERAKTKOSH_BANK_URL,
                json={
                    "tkn": f"td{uuid.uuid4()}/1",
                    "lang": "en",
                    "usrid": "guest",
                    "mode": "web",
                    "pltfrm": "apisetu",
                    "did": None,
                    "deptid": "98",
                    "srvid": "722",
                    "source": "UMANG",
                    "deptLat": lat_f,
                    "deptLong": lng_f,
                    "bbType": blood_type,
                    "radius": radius,
                    "usag": None,
                },
                timeout=4,
            )
            if resp.ok:
                payload = resp.json()
                if payload.get("rs") == "S":
                    rows = json.loads(payload["payload"]["response"])
                    total = rows[0].get("TOTAL", 0) if rows else 0
                    banks = [
                        {
                            "id": b.get("h_code"),
                            "name": b.get("name"),
                            "address": b.get("add"),
                            "phone": b.get("ph"),
                            "type": b.get("type"),
                            "email": b.get("email"),
                            "distance": float(b.get("dis") or 0),
                            "latitude": float(b.get("lat") or lat_f),
                            "longitude": float(b.get("long") or lng_f),
                            "lastUpdate": b.get("lastUpdate"),
                            "status": "active" if b.get("currentStatus") == "1" else "inactive",
                            "availability": _parse_availability(
                                b.get("available_WithQty", ""),
                                b.get("moderate_WithQty", ""),
                                b.get("not_available_WithQty", ""),
                            ),
                        }
                        for b in rows[1:]
                    ]
                    return Response(
                        {
                            "success": True,
                            "total": total,
                            "bloodBanks": banks,
                            "source": "eraktkosh",
                        }
                    )
        except Exception as exc:
            logger.warning("eRaktKosh blood bank lookup unavailable, using database inventory: %s", exc)

        _ensure_regional_blood_data()
        centers = [
            _serialize_db_blood_bank(c, lat_f, lng_f, blood_type)
            for c in BloodBankCenter.objects.filter(is_active=True)
        ]
        centers.sort(key=lambda item: item["distance"])
        return Response(
            {
                "success": True,
                "total": len(centers),
                "bloodBanks": centers,
                "source": "verified_network",
                "message": "Regional partner blood bank inventory (eRaktKosh live feed unavailable)",
            }
        )


class BloodCampView(APIView):
    def post(self, request):
        lat = request.data.get("latitude")
        lng = request.data.get("longitude")
        lat_f = _parse_float(lat, -90, 90) or 31.3260
        lng_f = _parse_float(lng, -180, 180) or 75.5762
        try:
            resp = requests.post(
                ERAKTKOSH_CAMP_URL,
                json={
                    "tkn": "1232121313213132292111",
                    "trkr": "213132",
                    "lang": "en",
                    "lat": "21",
                    "lon": "90",
                    "lac": "90",
                    "usag": "90",
                    "usrid": "09",
                    "srvid": "90",
                    "mode": "web",
                    "pltfrm": "android",
                    "did": None,
                    "deptid": "98",
                    "deptLat": str(lat_f),
                    "deptLong": str(lng_f),
                    "source": "UMANG",
                },
                timeout=4,
            )
            if resp.ok:
                data = resp.json()
                raw_resp = (data.get("payload") or {}).get("response")
                if data.get("rs") == "S" and raw_resp:
                    parsed = json.loads(raw_resp)
                    total = parsed[0].get("TOTAL", 0) if parsed else 0
                    camps = [
                        {
                            "id": c.get("camp_id"),
                            "name": c.get("name"),
                            "venue": c.get("venue"),
                            "phone": c.get("ph"),
                            "conductedBy": c.get("conducted_by"),
                            "organizedBy": c.get("organized_by"),
                            "distance": float(c.get("dis") or 0),
                            "time": c.get("time"),
                            "date": c.get("dt"),
                            "latitude": float(c.get("lat") or 0),
                            "longitude": float(c.get("long") or 0),
                        }
                        for c in parsed[1:]
                    ]
                    return Response({"success": True, "total": total, "camps": camps, "source": "eraktkosh"})
        except Exception as exc:
            logger.warning("eRaktKosh blood camp lookup unavailable, using database camps: %s", exc)

        _ensure_regional_blood_data()
        db_camps = [
            {
                "id": camp.camp_code,
                "name": camp.name,
                "venue": camp.venue,
                "phone": camp.phone,
                "conductedBy": camp.conducted_by,
                "organizedBy": camp.organized_by,
                "distance": _haversine_km(lat_f, lng_f, camp.latitude, camp.longitude),
                "time": camp.time_window,
                "date": camp.camp_date,
                "latitude": camp.latitude,
                "longitude": camp.longitude,
            }
            for camp in BloodCamp.objects.filter(is_active=True)
        ]
        db_camps.sort(key=lambda item: item["distance"])
        return Response(
            {"success": True, "total": len(db_camps), "camps": db_camps, "source": "verified_network"}
        )


class VolunteerDonorView(APIView):
    def get(self, request):
        user = get_user_from_request(request)
        blood_type = (request.query_params.get("bloodType") or "").strip()
        qs = VolunteerDonor.objects.all()
        if not is_authorized_medical_staff(user):
            qs = qs.filter(is_available=True)[:7]
        elif blood_type and blood_type.lower() != "all":
            qs = qs.filter(blood_type=blood_type)

        if not is_authorized_medical_staff(user) and blood_type and blood_type.lower() != "all":
            qs = [d for d in qs if d.blood_type == blood_type]

        return Response(
            {
                "success": True,
                "donors": [serialize_volunteer_donor(d) for d in qs],
            }
        )

    def patch(self, request):
        user, err = _require_staff(
            request, "Forbidden: Only authorized medical staff can manage volunteer donors"
        )
        if err:
            return err

        did = _parse_int(request.data.get("id"))
        if not did:
            return Response(
                {"success": False, "error": "Donor ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            donor = VolunteerDonor.objects.get(id=did)
        except VolunteerDonor.DoesNotExist:
            return Response(
                {"success": False, "error": "Donor not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        action = (request.data.get("action") or "").strip().lower()
        if action == "record_donation":
            donor.total_donations = donor.total_donations + 1
            donor.last_donation_date = date.today().isoformat()
        elif "isAvailable" in request.data:
            donor.is_available = bool(request.data["isAvailable"])

        donor.save()
        return Response(
            {"success": True, "donor": serialize_volunteer_donor(donor)}
        )

    def post(self, request):
        action = request.data.get("action")
        if action == "register":
            name = request.data.get("name")
            phone = request.data.get("phone")
            blood_type = request.data.get("bloodType")
            if not name or not phone or not blood_type:
                return Response(
                    {
                        "success": False,
                        "error": "Name, phone, and blood type are required",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if VolunteerDonor.objects.filter(phone=phone).exists():
                return Response(
                    {"success": False, "error": "Phone number already registered"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            donor = VolunteerDonor.objects.create(
                name=name,
                phone=phone,
                blood_type=blood_type,
                is_available=True,
                total_donations=0,
                last_donation_date=None,
                city=request.data.get("city", "Unknown"),
            )
            return Response(
                {
                    "success": True,
                    "message": "Registered successfully",
                    "donor": serialize_volunteer_donor(donor),
                }
            )

        if action == "seed":
            existing_count = VolunteerDonor.objects.count()
            if existing_count > 0:
                return Response(
                    {
                        "success": True,
                        "message": "Donors already seeded",
                        "count": existing_count,
                    }
                )

            for item in INDIAN_DONORS:
                VolunteerDonor.objects.create(**item, is_available=True)
            return Response(
                {
                    "success": True,
                    "message": "Donors seeded successfully",
                    "count": len(INDIAN_DONORS),
                }
            )

        return Response(
            {"success": False, "error": "Invalid action"},
            status=status.HTTP_400_BAD_REQUEST,
        )


class BloodRequestView(APIView):
    """Urgent hospital blood requests created by Medical Staff and visible to patients/donors."""

    def get(self, request):
        status_filter = (request.query_params.get("status") or "open").strip()
        blood_type = (request.query_params.get("bloodType") or "").strip()
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")

        qs = BloodRequest.objects.select_related("hospital", "requested_by").all()
        if status_filter and status_filter != "all":
            qs = qs.filter(status=status_filter)
        if blood_type and blood_type.lower() != "all":
            qs = qs.filter(blood_type=blood_type)

        lat_f = _parse_float(lat, -90, 90) if lat else None
        lng_f = _parse_float(lng, -180, 180) if lng else None

        requests_data = []
        for req in qs:
            dist = None
            if lat_f is not None and lng_f is not None and req.hospital:
                dist = _haversine_km(lat_f, lng_f, req.hospital.latitude, req.hospital.longitude)
            requests_data.append(serialize_blood_request(req, distance=dist))

        all_reqs = list(BloodRequest.objects.all())
        paged, pagination = _paginate_items(requests_data, request)
        return Response(
            {
                "success": True,
                "requests": paged,
                "pagination": pagination,
                "summary": {
                    "openCount": sum(1 for r in all_reqs if r.status == "open"),
                    "criticalCount": sum(
                        1 for r in all_reqs if r.status == "open" and r.urgency == "critical"
                    ),
                    "fulfilledCount": sum(1 for r in all_reqs if r.status == "fulfilled"),
                },
            }
        )

    def post(self, request):
        user, err = _require_staff(
            request, "Forbidden: Only authorized medical staff can post hospital blood requests"
        )
        if err:
            return err

        blood_type = _normalize_blood_type(request.data.get("bloodType") or "")
        if blood_type not in {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}:
            return Response(
                {"success": False, "error": "Valid blood type is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        hospital = None
        hid = _parse_int(request.data.get("hospitalId"))
        if hid:
            hospital = Hospital.objects.filter(id=hid).first()
        hospital_name = (request.data.get("hospitalName") or "").strip()
        if not hospital_name:
            if hospital:
                hospital_name = hospital.name
            else:
                first_h = Hospital.objects.first()
                hospital = first_h
                hospital_name = first_h.name if first_h else "Civil Hospital Jalandhar"

        urgency = (request.data.get("urgency") or "urgent").strip()
        if urgency not in {"critical", "urgent", "normal"}:
            urgency = "urgent"

        raw_units = request.data.get("unitsNeeded") if request.data.get("unitsNeeded") is not None else request.data.get("units", 1)
        units_needed = _parse_int(raw_units, 1, 100)
        if units_needed is None:
            return Response(
                {"success": False, "error": "unitsNeeded must be an integer between 1 and 100"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        req = BloodRequest.objects.create(
            hospital=hospital,
            hospital_name=hospital_name,
            blood_type=blood_type,
            units_needed=units_needed,
            urgency=urgency,
            status="open",
            contact_phone=(request.data.get("phone") or (hospital.phone if hospital else "108")),
            notes=(request.data.get("notes") or "").strip(),
            requested_by=user,
        )
        return Response(
            {
                "success": True,
                "request": serialize_blood_request(req),
                "message": "Urgent blood request posted",
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        user, err = _require_staff(
            request, "Forbidden: Only authorized medical staff can update hospital blood requests"
        )
        if err:
            return err

        rid = _parse_int(request.data.get("id"))
        new_status = (request.data.get("status") or "").strip()
        if not rid or new_status not in {"open", "fulfilled", "cancelled"}:
            return Response(
                {"success": False, "error": "Valid request id and status are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            req = BloodRequest.objects.select_related("hospital", "requested_by").get(id=rid)
        except BloodRequest.DoesNotExist:
            return Response(
                {"success": False, "error": "Blood request not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        req.status = new_status
        req.save(update_fields=["status", "updated_at"])
        return Response(
            {
                "success": True,
                "request": serialize_blood_request(req),
                "message": f"Blood request marked {new_status}",
            }
        )


def is_authorized_medical_staff(user: User) -> bool:
    """Verify whether user holds medical staff or admin privileges for queue triage."""
    if not user or not user.is_authenticated:
        return False
    if getattr(user, "_token_portal", None) == "patient":
        return False
    if user.is_superuser or user.is_staff or user.role in {"doctor", "hospital", "admin"}:
        return True
    return user.groups.filter(name__in=["HospitalStaff", "Administrators"]).exists()


class MedicineView(APIView):
    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        category = (request.query_params.get("category") or "").strip()
        in_stock_only = request.query_params.get("inStockOnly") == "true"

        qs = Medicine.objects.all()
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(generic_name__icontains=q)
                | Q(category__icontains=q)
                | Q(description__icontains=q)
            )
        if category and category.lower() != "all":
            qs = qs.filter(category__iexact=category)
        if in_stock_only:
            qs = qs.filter(stock_qty__gt=0)

        med_list = [serialize_medicine(m) for m in qs]
        paged, pagination = _paginate_items(med_list, request)
        return Response(
            {
                "success": True,
                "medicines": paged,
                "pagination": pagination,
                "categories": [choice[0] for choice in Medicine.CATEGORY_CHOICES],
            }
        )

    def post(self, request):
        user, err = _require_staff(request, "Only authorized medical staff can add medicines")
        if err:
            return err

        name = (request.data.get("name") or "").strip()
        generic_name = (request.data.get("genericName") or name).strip()
        if not name:
            return Response(
                {"success": False, "error": "Medicine name is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        price_inr = _parse_float(request.data.get("priceInr", 0), 0)
        stock_qty = _parse_int(request.data.get("stockQty", 50), 0)
        if price_inr is None or stock_qty is None:
            return Response(
                {"success": False, "error": "priceInr and stockQty must be valid non-negative numbers"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        med = Medicine.objects.create(
            name=name,
            generic_name=generic_name,
            category=request.data.get("category") or "Pain Relief",
            dosage=request.data.get("dosage") or "Standard",
            manufacturer=request.data.get("manufacturer") or "Verified Pharma",
            price_inr=price_inr,
            stock_qty=stock_qty,
            requires_prescription=bool(request.data.get("requiresPrescription", False)),
            description=request.data.get("description") or "",
        )
        return Response(
            {"success": True, "medicine": serialize_medicine(med)},
            status=status.HTTP_201_CREATED,
        )


class PrescriptionView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err

        q = (request.query_params.get("q") or "").strip()
        if is_authorized_medical_staff(user):
            qs = Prescription.objects.select_related("user").all()
        else:
            qs = Prescription.objects.select_related("user").filter(user=user)

        if q:
            qs = qs.filter(
                Q(rx_code__icontains=q)
                | Q(doctor_name__icontains=q)
                | Q(hospital_name__icontains=q)
                | Q(diagnosis__icontains=q)
                | Q(medicines_summary__icontains=q)
            )

        return Response(
            {
                "success": True,
                "prescriptions": [serialize_prescription(rx) for rx in qs],
            }
        )

    def post(self, request):
        user, err = _require_user(request)
        if err:
            return err

        doctor_name = (request.data.get("doctorName") or "").strip()
        diagnosis = (request.data.get("diagnosis") or "").strip()
        medicines_summary = (request.data.get("medicinesSummary") or "").strip()
        if not doctor_name or not diagnosis or not medicines_summary:
            return Response(
                {"success": False, "error": "Doctor name, diagnosis, and medicines are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        meds_list = request.data.get("medicinesList")
        if not isinstance(meds_list, list):
            meds_list = [
                {"name": item.strip(), "dosage": "As directed", "frequency": "Daily", "duration": "5 days"}
                for item in medicines_summary.split(",")
                if item.strip()
            ]

        rx = Prescription.objects.create(
            rx_code=request.data.get("rxCode") or f"RX-{int(time.time()) % 100000}",
            user=user,
            doctor_name=doctor_name,
            hospital_name=request.data.get("hospitalName") or "Medicare+ Clinic",
            diagnosis=diagnosis,
            medicines_list=meds_list,
            medicines_summary=medicines_summary,
            issued_date=request.data.get("issuedDate") or date.today().isoformat(),
            notes=request.data.get("notes") or "",
        )
        return Response(
            {"success": True, "prescription": serialize_prescription(rx)},
            status=status.HTTP_201_CREATED,
        )


class BedBookingView(APIView):
    def get(self, request):
        user, err = _require_user(request)
        if err:
            return err
        qs = BedBooking.objects.select_related("hospital", "user").all()
        if not is_authorized_medical_staff(user):
            qs = qs.filter(user=user)

        bookings = [serialize_bed_booking(b) for b in qs]
        paged, pagination = _paginate_items(bookings, request)
        return Response(
            {
                "success": True,
                "bookings": paged,
                "pagination": pagination,
            }
        )

    def post(self, request):
        hid = _parse_int(request.data.get("hospitalId"))
        patient_name = (request.data.get("patientName") or "").strip()
        patient_phone = (request.data.get("patientPhone") or "").strip()
        ward_type = (request.data.get("wardType") or "general").strip().lower()
        admission_date = (request.data.get("admissionDate") or date.today().isoformat()).strip()
        raw_days = request.data.get("estimatedDays")

        if ward_type not in VALID_WARD_TYPES:
            return Response(
                {
                    "success": False,
                    "error": f"wardType must be one of: {', '.join(sorted(VALID_WARD_TYPES))}",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if raw_days is None or raw_days == "":
            estimated_days = 1
        else:
            if isinstance(raw_days, bool):
                estimated_days = None
            else:
                estimated_days = _parse_int(raw_days, 1, 30)
            if estimated_days is None:
                return Response(
                    {"success": False, "error": "estimatedDays must be an integer between 1 and 30"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        if not hid or not patient_name or not patient_phone:
            return Response(
                {"success": False, "error": "Hospital, patient name, and phone are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = get_user_from_request(request)
        with transaction.atomic():
            try:
                hospital = Hospital.objects.select_for_update().get(id=hid)
            except Hospital.DoesNotExist:
                return Response(
                    {"success": False, "error": "Hospital not found"},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if hospital.available_beds <= 0:
                return Response(
                    {"success": False, "error": "No available beds left at this hospital"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            hospital.available_beds -= 1
            hospital.save(update_fields=["available_beds", "updated_at"])

            # Server-authoritative tariff lookup & snapshot (never trust client-submitted price)
            daily_rate = hospital.get_ward_rate(ward_type)
            total_estimated = daily_rate * estimated_days

            booking = BedBooking.objects.create(
                booking_code=f"BED-{int(time.time() * 1000) % 1000000}",
                user=user,
                hospital=hospital,
                patient_name=patient_name,
                patient_phone=patient_phone,
                ward_type=ward_type,
                daily_rate_inr=daily_rate,
                estimated_days=estimated_days,
                total_estimated_inr=total_estimated,
                admission_date=admission_date,
                status="reserved",
                notes=request.data.get("notes") or "",
            )

        return Response(
            {
                "success": True,
                "booking": serialize_bed_booking(booking),
                "hospital": serialize_hospital(hospital),
                "message": "Hospital bed reserved successfully",
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        user, err = _require_user(request)
        if err:
            return err
        bid = _parse_int(request.data.get("id"))
        new_status = (request.data.get("status") or "").strip()
        if not bid or new_status not in {"reserved", "admitted", "cancelled"}:
            return Response(
                {"success": False, "error": "Valid booking id and status are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            try:
                booking = BedBooking.objects.select_for_update().select_related("hospital").get(id=bid)
            except BedBooking.DoesNotExist:
                return Response(
                    {"success": False, "error": "Bed booking not found"},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if not is_authorized_medical_staff(user):
                if booking.user_id != user.id or new_status != "cancelled":
                    return Response(
                        {"success": False, "error": "Forbidden: Only authorized medical staff can admit patients or modify other bookings"},
                        status=status.HTTP_403_FORBIDDEN,
                    )

            prev_status = booking.status
            booking.status = new_status
            booking.save(update_fields=["status", "updated_at"])

            hospital = booking.hospital
            if prev_status != "cancelled" and new_status == "cancelled":
                hospital.available_beds = min(hospital.total_beds, hospital.available_beds + 1)
                hospital.save(update_fields=["available_beds", "updated_at"])

        return Response(
            {
                "success": True,
                "booking": serialize_bed_booking(booking),
                "hospital": serialize_hospital(hospital),
            }
        )


class DoctorListView(APIView):
    def get(self, request):
        specialty = (request.query_params.get("specialty") or "").strip()
        q = (request.query_params.get("q") or "").strip()

        qs = Doctor.objects.select_related("hospital").filter(is_available=True)
        if specialty and specialty.lower() != "all":
            qs = qs.filter(specialty__iexact=specialty)
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(specialty__icontains=q))

        return Response(
            {
                "success": True,
                "doctors": [serialize_doctor(d) for d in qs],
                "specialties": [choice[0] for choice in Doctor.SPECIALTY_CHOICES],
            }
        )


PRIORITY_RANK = {"critical": 1, "high": 2, "medium": 3, "low": 4}


class EmergencyQueueView(APIView):
    def get(self, request):
        user = get_user_from_request(request)
        if not is_authorized_medical_staff(user):
            return Response(
                {
                    "success": False,
                    "canManageQueue": False,
                    "error": "Forbidden: Emergency Queue Management is restricted to authorized medical staff.",
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        status_filter = (request.query_params.get("status") or "").strip()
        priority_filter = (request.query_params.get("priority") or "").strip()
        hospital_id = _parse_int(request.query_params.get("hospitalId"))

        qs = Emergency.objects.select_related("assigned_hospital", "triaged_by").all()
        if status_filter and status_filter != "all":
            qs = qs.filter(status=status_filter)
        if priority_filter and priority_filter != "all":
            qs = qs.filter(priority=priority_filter)
        if hospital_id:
            qs = qs.filter(assigned_hospital_id=hospital_id)

        ordered = sorted(
            list(qs),
            key=lambda e: (
                1 if e.status in {"completed", "cancelled"} else 0,
                PRIORITY_RANK.get(e.priority, 99),
                -e.id,
            ),
        )

        amb_map = build_ambulance_map(ordered)
        queue_data = []
        active_pos = 0
        for item in ordered:
            row = serialize_emergency(item, ambulance_map=amb_map)
            if item.status not in {"completed", "cancelled"}:
                active_pos += 1
                row["queuePosition"] = active_pos
            else:
                row["queuePosition"] = None
            queue_data.append(row)

        paged, pagination = _paginate_items(queue_data, request)
        return Response(
            {
                "success": True,
                "queue": paged,
                "pagination": pagination,
                "canManageQueue": True,
                "ambulances": [
                    serialize_ambulance(a) for a in Ambulance.objects.filter(is_active=True)
                ],
                "hospitals": [serialize_hospital(h) for h in Hospital.objects.all()],
                "summary": {
                    "totalActive": active_pos,
                    "pendingCount": sum(1 for e in ordered if e.status == "pending"),
                    "criticalCount": sum(
                        1 for e in ordered if e.priority == "critical" and e.status not in {"completed", "cancelled"}
                    ),
                    "arrivedCount": sum(1 for e in ordered if e.status == "arrived"),
                    "inTransitCount": sum(
                        1 for e in ordered if e.status in {"ambulance_dispatched", "in_transit"}
                    ),
                },
            }
        )

    def patch(self, request):
        user, err = _require_staff(
            request,
            "Forbidden: Only authorized medical staff can classify emergency priority or triage cases",
        )
        if err:
            return err

        eid = _parse_int(request.data.get("id"))
        if not eid:
            return Response(
                {"success": False, "error": "Emergency ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            try:
                emergency = (
                    Emergency.objects.select_for_update()
                    .select_related("assigned_hospital", "triaged_by")
                    .get(id=eid)
                )
            except Emergency.DoesNotExist:
                return Response(
                    {"success": False, "error": "Emergency not found"},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if request.data.get("priority") in {"critical", "high", "medium", "low"}:
                emergency.priority = request.data["priority"]

            requested_status = request.data.get("status")
            if request.data.get("action") == "approve_dispatch":
                requested_status = "ambulance_dispatched"

            if requested_status in {
                "pending",
                "accepted",
                "ambulance_dispatched",
                "in_transit",
                "arrived",
                "completed",
                "cancelled",
            }:
                emergency.status = requested_status

            if "triageNotes" in request.data:
                emergency.triage_notes = str(request.data["triageNotes"])
            if request.data.get("assignedHospitalId"):
                hid = _parse_int(request.data["assignedHospitalId"])
                if hid:
                    emergency.assigned_hospital_id = hid
            if request.data.get("estimatedArrival") is not None:
                eta = _parse_int(request.data["estimatedArrival"], 1, 180)
                if eta is None:
                    return Response(
                        {"success": False, "error": "estimatedArrival must be between 1 and 180 minutes"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                emergency.estimated_arrival = eta

            requested_amb = (request.data.get("assignedAmbulanceId") or "").strip()
            if requested_amb:
                emergency.assigned_ambulance_id = requested_amb

            if emergency.status == "ambulance_dispatched":
                if not emergency.assigned_hospital_id:
                    first_hosp = Hospital.objects.first()
                    if first_hosp:
                        emergency.assigned_hospital = first_hosp

                selected_amb = None
                if emergency.assigned_ambulance_id:
                    selected_amb = Ambulance.objects.filter(
                        vehicle_number=emergency.assigned_ambulance_id
                    ).first()
                if selected_amb is None:
                    selected_amb = (
                        Ambulance.objects.filter(is_active=True, status="available").first()
                        or Ambulance.objects.filter(is_active=True).first()
                    )
                    if selected_amb:
                        emergency.assigned_ambulance_id = selected_amb.vehicle_number

                if selected_amb:
                    selected_amb.status = "on_route"
                    selected_amb.save(update_fields=["status", "updated_at"])

                if emergency.estimated_arrival is None:
                    emergency.estimated_arrival = 8

                AmbulanceDispatch.objects.create(
                    dispatch_id=f"DISP-{int(time.time() * 1000)}",
                    patient_id=str(emergency.patient_id or "guest"),
                    ambulance_id=emergency.assigned_ambulance_id or "AMB-001",
                    status="DISPATCHED",
                    eta_minutes=emergency.estimated_arrival,
                    destination=(
                        emergency.assigned_hospital.name
                        if emergency.assigned_hospital
                        else "Assigned Hospital"
                    ),
                    latitude=emergency.latitude,
                    longitude=emergency.longitude,
                    address=emergency.address,
                )

            if emergency.status in {"completed", "cancelled"} and emergency.assigned_ambulance_id:
                Ambulance.objects.filter(
                    vehicle_number=emergency.assigned_ambulance_id
                ).update(status="available")

            emergency.triaged_by = user
            emergency.save()
            emergency.refresh_from_db()

        return Response(
            {
                "success": True,
                "emergency": serialize_emergency(emergency),
                "message": "Emergency queue case updated successfully",
            }
        )


APPT_STATUS_RANK = {"pending": 1, "scheduled": 2, "completed": 3, "cancelled": 4}


class StaffAppointmentQueueView(APIView):
    """Medical staff endpoint to inspect, approve, decline, or complete patient appointments."""

    def get(self, request):
        user, err = _require_staff(
            request, "Forbidden: Only authorized medical staff can approve patient appointments"
        )
        if err:
            return err

        status_filter = (request.query_params.get("status") or "").strip()
        all_appts = list(
            Appointment.objects.select_related("user", "approved_by").all()
        )
        summary = {
            "totalCount": len(all_appts),
            "pendingCount": sum(1 for a in all_appts if a.status == "pending"),
            "approvedCount": sum(1 for a in all_appts if a.status == "scheduled"),
            "completedCount": sum(1 for a in all_appts if a.status == "completed"),
            "cancelledCount": sum(1 for a in all_appts if a.status == "cancelled"),
        }

        filtered = (
            [a for a in all_appts if a.status == status_filter]
            if status_filter and status_filter != "all"
            else all_appts
        )
        filtered.sort(key=lambda a: (APPT_STATUS_RANK.get(a.status, 9), a.date, a.time))
        serialized = [serialize_appointment(a) for a in filtered]
        paged, pagination = _paginate_items(serialized, request)

        return Response(
            {
                "success": True,
                "appointments": paged,
                "pagination": pagination,
                "summary": summary,
            }
        )

    def patch(self, request):
        user, err = _require_staff(
            request, "Forbidden: Only authorized medical staff can review patient appointments"
        )
        if err:
            return err

        aid = _parse_int(request.data.get("id"))
        if not aid:
            return Response(
                {"success": False, "error": "Appointment ID is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            appointment = Appointment.objects.select_related("user", "approved_by").get(id=aid)
        except Appointment.DoesNotExist:
            return Response(
                {"success": False, "error": "Appointment not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        action = (request.data.get("action") or "").strip().lower()
        target_status = (request.data.get("status") or "").strip().lower()
        if action == "approve":
            target_status = "scheduled"
        elif action in {"decline", "reject", "cancel"}:
            target_status = "cancelled"
        elif action == "complete":
            target_status = "completed"

        if target_status not in {"pending", "scheduled", "completed", "cancelled"}:
            return Response(
                {"success": False, "error": "Invalid appointment status"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        appointment.status = target_status
        appointment.approved_by = user
        if "staffNotes" in request.data:
            appointment.staff_notes = str(request.data["staffNotes"] or "")
        appointment.save()
        appointment.refresh_from_db()

        return Response(
            {
                "success": True,
                "appointment": serialize_appointment(appointment),
                "message": f"Appointment updated to {target_status}",
            }
        )


class StaffOverviewView(APIView):
    """Command center summary metrics and actionable queues for Medical Staff Portal."""

    def get(self, request):
        user, err = _require_staff(
            request, "Forbidden: Staff Command Center is restricted to authorized medical staff"
        )
        if err:
            return err

        emergencies = list(Emergency.objects.select_related("assigned_hospital", "triaged_by").all())
        appointments = list(Appointment.objects.select_related("user", "approved_by").all())
        hospitals = list(Hospital.objects.all())
        ambulances = list(Ambulance.objects.filter(is_active=True))
        amb_map = {a.vehicle_number: a for a in ambulances}
        bed_bookings = list(BedBooking.objects.select_related("hospital", "user").all())

        pending_emgs = [e for e in emergencies if e.status == "pending"]
        active_emgs = [e for e in emergencies if e.status not in {"completed", "cancelled"}]
        pending_appts = [a for a in appointments if a.status == "pending"]

        return Response(
            {
                "success": True,
                "metrics": {
                    "pendingEmergencies": len(pending_emgs),
                    "activeEmergencies": len(active_emgs),
                    "dispatchedEmergencies": sum(
                        1 for e in emergencies if e.status in {"ambulance_dispatched", "in_transit"}
                    ),
                    "pendingAppointments": len(pending_appts),
                    "approvedAppointments": sum(1 for a in appointments if a.status == "scheduled"),
                    "availableAmbulances": sum(1 for a in ambulances if a.status == "available"),
                    "totalAmbulances": len(ambulances),
                    "reservedBeds": sum(1 for b in bed_bookings if b.status == "reserved"),
                    "availableHospitalBeds": sum(h.available_beds for h in hospitals),
                    "totalMedicines": Medicine.objects.count(),
                },
                "pendingEmergencyList": [serialize_emergency(e, ambulance_map=amb_map) for e in pending_emgs[:5]],
                "pendingAppointmentList": [serialize_appointment(a) for a in pending_appts[:5]],
                "ambulances": [serialize_ambulance(a) for a in ambulances],
                "hospitals": [serialize_hospital(h) for h in hospitals],
            }
        )


def _require_admin(request, message="Forbidden: System administrator access required"):
    user, err = _require_user(request)
    if err:
        return None, err
    if getattr(user, "_token_portal", None) == "patient":
        return None, Response({"success": False, "error": message}, status=status.HTTP_403_FORBIDDEN)
    if not (user.is_superuser or user.role == "admin"):
        return None, Response({"success": False, "error": message}, status=status.HTTP_403_FORBIDDEN)
    return user, None


class AdminOverviewView(APIView):
    """System-wide metrics, database health, and activity audit logs for /admin workspace."""

    def get(self, request):
        _, err = _require_admin(request)
        if err:
            return err

        from .mongo_sync import get_mongo_db

        users_qs = User.objects.all()
        emergencies = list(Emergency.objects.select_related("assigned_hospital", "triaged_by").all())
        ambulances = list(Ambulance.objects.all())
        hospitals = list(Hospital.objects.all())
        appointments = list(Appointment.objects.select_related("user").all())
        blood_banks = list(BloodBankCenter.objects.all())
        blood_requests = list(BloodRequest.objects.all())

        audit_logs = []
        db = get_mongo_db()
        if db is not None:
            try:
                for doc in db["auth_logs"].find().sort("timestamp", -1).limit(30):
                    audit_logs.append(
                        {
                            "id": str(doc.get("_id", "")),
                            "event": doc.get("event") or "activity",
                            "email": doc.get("email") or "",
                            "role": doc.get("role") or "",
                            "userId": doc.get("user_id"),
                            "timestamp": doc.get("timestamp") or "",
                        }
                    )
            except Exception:
                pass

        if not audit_logs:
            for u in users_qs.order_by("-created_at")[:15]:
                audit_logs.append(
                    {
                        "id": f"user-{u.id}",
                        "event": "account_active" if u.is_active else "account_disabled",
                        "email": u.email,
                        "role": u.role,
                        "userId": u.id,
                        "timestamp": u.updated_at.isoformat() if u.updated_at else "",
                    }
                )

        return Response(
            {
                "success": True,
                "metrics": {
                    "totalUsers": users_qs.count(),
                    "patientCount": users_qs.filter(role="patient").count(),
                    "staffCount": users_qs.filter(role__in=["doctor", "hospital"]).count(),
                    "adminCount": users_qs.filter(role="admin").count(),
                    "hospitalCount": len(hospitals),
                    "availableBeds": sum(h.available_beds for h in hospitals),
                    "totalBeds": sum(h.total_beds for h in hospitals),
                    "ambulanceCount": len(ambulances),
                    "availableAmbulances": sum(1 for a in ambulances if a.is_active and a.status == "available"),
                    "activeEmergencies": sum(1 for e in emergencies if e.status not in {"completed", "cancelled"}),
                    "totalEmergencies": len(emergencies),
                    "openBloodRequests": sum(1 for r in blood_requests if r.status == "open"),
                    "bloodBankCount": len(blood_banks),
                    "pendingAppointments": sum(1 for a in appointments if a.status == "pending"),
                    "totalAppointments": len(appointments),
                    "database": MONGO_DB_NAME,
                },
                "mongo": get_mongo_status(),
                "auditLogs": audit_logs,
            }
        )


class AdminUsersView(APIView):
    """Administrator CRUD for patient, clinical staff, hospital, and admin accounts."""

    def get(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        role_filter = (request.query_params.get("role") or "").strip().lower()
        q = (request.query_params.get("q") or "").strip()
        qs = User.objects.all().order_by("-created_at")
        if role_filter and role_filter != "all":
            qs = qs.filter(role=role_filter)
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(email__icontains=q) | Q(phone__icontains=q))
        users_data = [
            {
                **serialize_user_profile(u),
                "isActive": u.is_active,
                "isStaff": u.is_staff,
            }
            for u in qs
        ]
        paged, pagination = _paginate_items(users_data, request)
        return Response({"success": True, "users": paged, "pagination": pagination})

    def post(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        email = (request.data.get("email") or "").lower().strip()
        name = (request.data.get("name") or "").strip()
        password = request.data.get("password") or ""
        role = (request.data.get("role") or "patient").strip().lower()
        if not email or not name or len(password) < 6:
            return Response(
                {"success": False, "error": "Name, email, and 6+ character password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if role not in {"patient", "doctor", "hospital", "admin"}:
            return Response({"success": False, "error": "Invalid user role"}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email=email).exists():
            return Response({"success": False, "error": "Email already registered"}, status=status.HTTP_409_CONFLICT)

        user = User.objects.create_user(
            email=email,
            name=name,
            password=password,
            role=role,
            phone=(request.data.get("phone") or "").strip(),
            is_staff=(role in {"doctor", "hospital", "admin"}),
            is_superuser=(role == "admin"),
        )
        group_name = (
            "Administrators"
            if role == "admin"
            else ("HospitalStaff" if role in {"doctor", "hospital"} else "Patients")
        )
        grp, _ = Group.objects.get_or_create(name=group_name)
        user.groups.add(grp)
        log_auth_event("admin_create_user", user.email, user.id, user.role)
        return Response(
            {"success": True, "user": {**serialize_user_profile(user), "isActive": user.is_active}},
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        admin_user, err = _require_admin(request)
        if err:
            return err
        uid = _parse_int(request.data.get("id"))
        if not uid:
            return Response({"success": False, "error": "User ID is required"}, status=status.HTTP_400_BAD_REQUEST)
        target = User.objects.filter(id=uid).first()
        if not target:
            return Response({"success": False, "error": "User not found"}, status=status.HTTP_404_NOT_FOUND)

        if "role" in request.data and request.data["role"] in {"patient", "doctor", "hospital", "admin"}:
            new_role = request.data["role"]
            target.role = new_role
            target.is_staff = new_role in {"doctor", "hospital", "admin"}
            target.is_superuser = new_role == "admin"
            target.groups.clear()
            gname = (
                "Administrators"
                if new_role == "admin"
                else ("HospitalStaff" if new_role in {"doctor", "hospital"} else "Patients")
            )
            grp, _ = Group.objects.get_or_create(name=gname)
            target.groups.add(grp)

        if "isActive" in request.data and isinstance(request.data["isActive"], bool):
            if target.id == admin_user.id and not request.data["isActive"]:
                return Response({"success": False, "error": "Cannot deactivate your own active admin account"}, status=status.HTTP_400_BAD_REQUEST)
            target.is_active = request.data["isActive"]

        if "name" in request.data and str(request.data["name"]).strip():
            target.name = str(request.data["name"]).strip()
        if "phone" in request.data:
            target.phone = str(request.data["phone"] or "").strip()

        target.save()
        log_auth_event("admin_update_user", target.email, target.id, target.role)
        return Response({"success": True, "user": {**serialize_user_profile(target), "isActive": target.is_active}})


class AdminAmbulancesView(APIView):
    """Administrator & fleet management API for ambulance vehicles."""

    def get(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        ambulances = [serialize_ambulance(a) for a in Ambulance.objects.all().order_by("vehicle_number")]
        return Response({"success": True, "ambulances": ambulances})

    def post(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        vnum = (request.data.get("vehicleNumber") or "").strip().upper()
        dname = (request.data.get("driverName") or "").strip()
        dphone = (request.data.get("driverPhone") or "").strip()
        vtype = (request.data.get("vehicleType") or "advanced").strip().lower()
        if not vnum or not dname or not dphone:
            return Response(
                {"success": False, "error": "Vehicle number, driver name, and phone are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if vtype not in {"basic", "advanced", "critical"}:
            return Response({"success": False, "error": "Invalid vehicleType"}, status=status.HTTP_400_BAD_REQUEST)
        if Ambulance.objects.filter(vehicle_number=vnum).exists():
            return Response({"success": False, "error": "Vehicle number already registered"}, status=status.HTTP_409_CONFLICT)

        amb = Ambulance.objects.create(
            vehicle_number=vnum,
            driver_name=dname,
            driver_phone=dphone,
            vehicle_type=vtype,
            status="available",
            latitude=_parse_float(request.data.get("latitude"), -90, 90) or 31.3260,
            longitude=_parse_float(request.data.get("longitude"), -180, 180) or 75.5762,
            is_active=True,
        )
        return Response({"success": True, "ambulance": serialize_ambulance(amb)}, status=status.HTTP_201_CREATED)

    def patch(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        aid = _parse_int(request.data.get("id"))
        amb = Ambulance.objects.filter(id=aid).first() if aid else None
        if not amb:
            return Response({"success": False, "error": "Ambulance not found"}, status=status.HTTP_404_NOT_FOUND)
        if request.data.get("status") in {"available", "on_route", "busy"}:
            amb.status = request.data["status"]
        if request.data.get("vehicleType") in {"basic", "advanced", "critical"}:
            amb.vehicle_type = request.data["vehicleType"]
        if "driverName" in request.data and str(request.data["driverName"]).strip():
            amb.driver_name = str(request.data["driverName"]).strip()
        if "driverPhone" in request.data and str(request.data["driverPhone"]).strip():
            amb.driver_phone = str(request.data["driverPhone"]).strip()
        if "isActive" in request.data and isinstance(request.data["isActive"], bool):
            amb.is_active = request.data["isActive"]
        amb.save()
        return Response({"success": True, "ambulance": serialize_ambulance(amb)})


class AdminBloodBanksView(APIView):
    """Administrator API to inspect and update regional BloodBankCenter stock units."""

    def get(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        _ensure_regional_blood_data()
        centers = [
            _serialize_db_blood_bank(c, 31.3260, 75.5762)
            for c in BloodBankCenter.objects.all().order_by("name")
        ]
        return Response({"success": True, "bloodBanks": centers})

    def patch(self, request):
        _, err = _require_admin(request)
        if err:
            return err
        cid = _parse_int(request.data.get("dbId") or request.data.get("id"))
        center = BloodBankCenter.objects.filter(id=cid).first() if cid else None
        if not center:
            return Response({"success": False, "error": "Blood bank center not found"}, status=status.HTTP_404_NOT_FOUND)
        stock = request.data.get("stockUnits")
        if isinstance(stock, dict):
            valid_types = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
            updated = dict(center.stock_units or {})
            for bt, qty in stock.items():
                if bt in valid_types:
                    parsed = _parse_int(qty, 0, 5000)
                    if parsed is None:
                        return Response({"success": False, "error": f"Invalid unit count for {bt}"}, status=status.HTTP_400_BAD_REQUEST)
                    updated[bt] = parsed
            center.stock_units = updated
        if "isActive" in request.data and isinstance(request.data["isActive"], bool):
            center.is_active = request.data["isActive"]
        center.last_verified_at = timezone.now()
        center.save()
        return Response({"success": True, "bloodBank": _serialize_db_blood_bank(center, 31.3260, 75.5762)})


class ContactInquiryView(APIView):
    """Store support/onboarding messages into MongoDB MedicalDjango audit log and notify staff."""

    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        name = (request.data.get("name") or "").strip()
        email = (request.data.get("email") or "").strip()
        subject = (request.data.get("subject") or "General Inquiry").strip()
        message = (request.data.get("message") or "").strip()
        if not name or not email or not message:
            return Response(
                {"success": False, "error": "Name, email, and message are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        from .mongo_sync import get_mongo_db

        db = get_mongo_db()
        if db is not None:
            try:
                db["contact_inquiries"].insert_one(
                    {
                        "name": name,
                        "email": email,
                        "subject": subject,
                        "message": message,
                        "created_at": timezone.now().isoformat(),
                    }
                )
            except Exception:
                pass
        log_auth_event("contact_inquiry", email, role=subject[:40])
        return Response(
            {
                "success": True,
                "message": "Your message has been logged for our clinical support coordinators.",
            },
            status=status.HTTP_201_CREATED,
        )
