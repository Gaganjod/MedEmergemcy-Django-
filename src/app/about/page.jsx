import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Ambulance, Building2, ClipboardList, ShieldCheck } from "lucide-react";

const pillars = [
  {
    icon: Ambulance,
    title: "Staff-Directed Emergency Dispatch",
    description:
      "Patient SOS alerts flow directly into the authorized hospital staff queue, where coordinators assign priority, an ambulance unit, and receiving ER readiness.",
  },
  {
    icon: Building2,
    title: "Transparent Bed Inventory & Tariffs",
    description:
      "Regional partner hospitals publish open ward counts and daily INR tariffs across General, Oxygen, Emergency, and ICU categories.",
  },
  {
    icon: ClipboardList,
    title: "Consolidated Patient Care Records",
    description:
      "Patients maintain verified prescriptions, uploaded medical reports, logged vitals, blood bank lookups, and daily dose reminders in one workspace.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Separated Governance",
    description:
      "Distinct patient, clinical staff, and system administrator portals enforce strict data ownership and audit logging across Django and MongoDB MedicalDjango.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            About MedEmergency
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Coordinating patients, ambulances, and hospitals on one clinical platform
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            MedEmergency connects regional hospitals, emergency dispatchers, blood centers, and patients through verified web workflows designed for clarity under pressure.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/emergency">
              <Button className="rounded-lg bg-red-600 hover:bg-red-700 text-white gap-2">
                <AlertTriangle className="w-4 h-4" />
                Open Emergency SOS
              </Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" className="rounded-lg">
                Contact Support Desk
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="clinical-surface p-6 space-y-3">
              <pillar.icon className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">{pillar.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
