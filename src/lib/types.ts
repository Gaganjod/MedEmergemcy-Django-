export type UserRole = "patient" | "doctor" | "hospital" | "admin";

export type EmergencyType =
  | "cardiac"
  | "accident"
  | "breathing"
  | "stroke"
  | "burn"
  | "poisoning"
  | "pregnancy"
  | "other";

export type EmergencyStatus =
  | "pending"
  | "accepted"
  | "ambulance_dispatched"
  | "in_transit"
  | "arrived"
  | "completed"
  | "cancelled";

export type EmergencyPriority = "critical" | "high" | "medium" | "low";

export interface UserProfile {
  id: string;
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  activePortal?: "patient" | "staff";
  phone?: string;
  height?: number | null;
  weight?: number | null;
  bloodType?: string;
  dateOfBirth?: string | null;
  address?: string;
  emergencyContact?: string;
  medicalConditions?: string[];
  allergies?: string[];
}

export type WardType = "general" | "oxygen" | "emergency" | "icu";
export type WardRates = Record<WardType, number>;

export interface Hospital {
  id: string;
  _id?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
  email?: string;
  specializations?: string[];
  wardRates?: Partial<WardRates>;
  startingBedPriceInr?: number;
  rating: number;
  totalRatings?: number;
  waitTime?: number;
  availableBeds: number;
  totalBeds: number;
  occupiedBeds?: number;
  ambulanceCount?: number;
  isEmergencyAvailable: boolean;
  distance?: number;
}

export interface Ambulance {
  id: string;
  _id?: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone: string;
  status: "available" | "on_route" | "busy";
  vehicleType: "basic" | "advanced" | "critical";
  isActive?: boolean;
}

export interface Emergency {
  id: string;
  _id?: string;
  patientId?: string | null;
  patientName: string;
  patientPhone: string;
  emergencyType: string;
  symptoms?: string[];
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  status: EmergencyStatus;
  priority: EmergencyPriority;
  triageNotes?: string;
  triagedBy?: string | null;
  assignedHospitalId?: Hospital | null;
  assignedAmbulanceId?: string | null;
  assignedAmbulance?: Ambulance | null;
  estimatedArrival?: number | null;
  notes?: string;
  queuePosition?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface Appointment {
  id?: string;
  _id: string;
  patientName?: string;
  patientEmail?: string;
  patientPhone?: string;
  doctorName: string;
  specialization: string;
  hospital: string;
  date: string;
  time: string;
  type: string;
  notes: string;
  status: "pending" | "scheduled" | "completed" | "cancelled";
  approvedBy?: string | null;
  staffNotes?: string;
}

export interface MedicalRecord {
  id?: string;
  _id: string;
  title: string;
  date: string;
  type: string;
  doctor?: string;
  hospital?: string;
  notes?: string;
  fileUrl?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
  hasAttachment?: boolean;
}

export interface HealthMetric {
  id?: string;
  _id?: string;
  heartRate?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  bloodSugar?: number | null;
  weight?: number | null;
  height?: number | null;
  temperature?: number | null;
  oxygenLevel?: number | null;
  recordedAt?: string | null;
}

export interface Reminder {
  id?: string;
  _id: string;
  name: string;
  dosage: string;
  time: string;
  frequency: string;
  notes?: string;
  taken: boolean;
}

export interface Medicine {
  id: string;
  _id?: string;
  name: string;
  genericName: string;
  category: string;
  dosage: string;
  manufacturer?: string;
  priceInr: number;
  stockQty: number;
  inStock: boolean;
  requiresPrescription: boolean;
  description?: string;
}

export interface Prescription {
  id: string;
  _id?: string;
  rxCode: string;
  patientName?: string;
  doctorName: string;
  hospitalName: string;
  diagnosis: string;
  medicinesList?: Array<{
    name: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
  }>;
  medicinesSummary: string;
  issuedDate: string;
  notes?: string;
}

export interface BedBooking {
  id: string;
  _id?: string;
  bookingCode: string;
  hospitalId: string;
  hospitalName: string;
  hospitalAddress?: string;
  hospitalPhone?: string;
  hospitalLatitude?: number | null;
  hospitalLongitude?: number | null;
  patientName: string;
  patientPhone: string;
  wardType: WardType | string;
  wardLabel?: string;
  dailyRateInr?: number;
  estimatedDays?: number;
  totalEstimatedInr?: number;
  admissionDate: string;
  status: "reserved" | "admitted" | "cancelled";
  notes?: string;
}

export interface RouteStep {
  index: number;
  instruction: string;
  streetName?: string;
  distanceMeters: number;
  distanceText: string;
  durationMinutes: number;
  maneuverType?: string;
  modifier?: string;
}

export interface HospitalDirections {
  success: boolean;
  provider: "osrm" | "estimated";
  mode: "driving" | "walking";
  originSource: "gps" | "default";
  origin: { lat: number; lng: number };
  destination: {
    name: string;
    address?: string;
    phone?: string;
    lat: number;
    lng: number;
  };
  distanceKm: number;
  durationMinutes: number;
  bearing: string;
  steps: RouteStep[];
  routeCoordinates?: Array<[number, number]>;
  googleMapsUrl: string;
  osmEmbedUrl: string;
  osmDirectionsUrl: string;
  hospital?: Hospital;
}

export interface PortalNotification {
  id: string;
  type: "emergency" | "appointment" | "reminder" | "system";
  title: string;
  message: string;
  href: string;
  isRead: boolean;
}
