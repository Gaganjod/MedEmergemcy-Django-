# MedEmergency Portal

Full-stack medical emergency coordination, hospital bed reservation, and patient care platform built with Next.js (App Router + Tailwind CSS) and Django REST Framework + MongoDB (`MedicalDjango`).

## Architecture

- **Frontend (`src/`):** Next.js 15 App Router with React 19, shadcn/ui primitives, interactive Leaflet maps (`/emergency`, `/dashboard/hospitals`, `/admin/fleet`), role-isolated workspaces, and HttpOnly cookie + JWT authentication enforced via Edge middleware (`src/middleware.ts`).
- **Backend (`backend/`):** Django 5 + Django REST Framework API (`/api/*`), Django MVT console (`/django/*`), Django Admin (`/django-admin/*`), SQL ORM storage (`SQLite` locally or Postgres via `DATABASE_URL`), and automatic real-time synchronization & cold-start hydration with MongoDB database **`MedicalDjango`**.

## Portals & Key Routes

- **Public:** `/` (Landing), `/emergency` (SOS request & status), `/about`, `/contact`, `/privacy`, `/terms`, `/refund-policy`, `/login`, `/register`, `/forgot-password`, `/reset-password`
- **Patient Portal (`/dashboard`):** Care overview, `/dashboard/hospitals` (Interactive map + bed booking + OSRM turn-by-turn routes), `/dashboard/specialists`, `/dashboard/appointments`, `/dashboard/records` (Document upload & download), `/dashboard/prescriptions`, `/dashboard/medicines`, `/dashboard/reminders`, `/dashboard/blood-bank`, `/dashboard/symptoms`, `/dashboard/profile`, `/dashboard/settings`
- **Medical Staff Portal (`/staff`):** `/staff/login`, Command Center (`/staff`), Ambulance & ER Dispatch (`/staff/emergencies`), Appointment Approvals (`/staff/appointments`), Beds & Ward Tariffs (`/staff/beds`), Pharmacy & Rx (`/staff/medicines`), Blood Bank (`/staff/blood-bank`)
- **System Admin Workspace (`/admin`):** System Overview (`/admin`), Users & Roles (`/admin/users`), Hospitals (`/admin/hospitals`), Fleet & Emergencies (`/admin/fleet`), Blood Banks (`/admin/blood-bank`), Appointments & Audit Logs (`/admin/audit`)

## Local Development

1. Configure `.env.local` (see `.env.example`) with `MONGODB_DB_NAME=MedicalDjango` and `LOCAL_MONGODB_URI=mongodb://127.0.0.1:27017/`.
2. Start Django backend & seed database (`MedicalDjango` synced automatically):
   ```powershell
   backend\.venv\Scripts\python.exe backend\manage.py migrate
   backend\.venv\Scripts\python.exe backend\manage.py seed_portal
   backend\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
   ```
3. Start Next.js frontend:
   ```powershell
   npm install
   npm run dev
   ```

## Verification

- TypeScript check: `npx tsc --noEmit`
- ESLint check: `npm run lint`
- Django test suite: `backend\.venv\Scripts\python.exe backend\manage.py test portal`
- Production build: `npm run build`
