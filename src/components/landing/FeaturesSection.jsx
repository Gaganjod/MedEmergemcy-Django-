import Link from "next/link";
import { Button } from "@/components/ui/button";

const wardTiers = [
  { ward: "General Ward", scope: "Monitored inpatient recovery bed", route: "/dashboard/hospitals" },
  { ward: "Oxygen Support", scope: "Continuous oxygen line monitoring", route: "/dashboard/hospitals" },
  { ward: "Emergency Bay", scope: "Immediate trauma and acute stabilization", route: "/emergency" },
  { ward: "Intensive Care (ICU)", scope: "Critical care and ventilator readiness", route: "/dashboard/hospitals" },
];

const triageCategories = [
  "Cardiac / Chest Pain",
  "Road Trauma / Accident",
  "Breathing Distress",
  "Stroke Symptoms",
  "Severe Burns",
  "Acute Poisoning",
  "Maternity Emergency",
  "Other Urgent Condition",
];

const portalWorkspaces = [
  {
    code: "01",
    role: "Patient Care Portal",
    summary:
      "Trigger emergency alerts, reserve hospital beds, upload PDF or image lab reports, review doctor prescriptions, log daily vitals, and manage dose reminders.",
    href: "/login",
    cta: "Open Patient Sign In",
  },
  {
    code: "02",
    role: "Medical Staff Command",
    summary:
      "Review pending emergency requests, assign clinical priority levels, dispatch available ambulances, admit bed reservations, and confirm OPD appointments.",
    href: "/staff/login",
    cta: "Open Staff Portal",
  },
  {
    code: "03",
    role: "System Administration",
    summary:
      "Manage user and clinical staff accounts, register ambulance fleet units, maintain blood bank inventory records, and review system audit activity.",
    href: "/admin",
    cta: "Open Admin Workspace",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Section Heading */}
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2.5">
            Core Clinical Workflows
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Structured around real hospital operations
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            Every workflow connects patients directly to clinical staff queues and persisted hospital inventory without manual relay calls.
          </p>
        </div>

        {/* Workflow Block 1: Asymmetric Emergency Dispatch Spec */}
        <div className="grid lg:grid-cols-12 gap-8 items-start border-t border-border pt-12">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-mono text-xs uppercase tracking-wider text-red-700 dark:text-red-400">
              Emergency Dispatch
            </span>
            <h3 className="text-2xl font-bold tracking-tight">
              Staff-reviewed SOS triage with optional silent dispatch
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Patients can submit urgent requests in seconds using browser geolocation, contact phone details, and critical symptom notes, or trigger a five-tap silent SOS request without unlocking forms. Medical staff classify priority and assign an available ambulance unit from their live queue.
            </p>
            <div className="pt-2">
              <Link href="/emergency">
                <Button variant="outline" className="rounded-lg">
                  Open Emergency Request Page
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 clinical-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <span className="text-sm font-semibold">Supported Triage Categories</span>
              <span className="font-mono text-xs text-muted-foreground">8 incident classifications</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {triageCategories.map((category, index) => (
                <div
                  key={category}
                  className="px-3.5 py-2.5 rounded-lg bg-secondary border border-border flex items-center justify-between text-xs font-medium"
                >
                  <span>{category}</span>
                  <span className="font-mono text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Workflow Block 2: Asymmetric Ward Capacity & Tariff Spec */}
        <div className="grid lg:grid-cols-12 gap-8 items-start border-t border-border pt-12">
          <div className="lg:col-span-7 clinical-surface overflow-hidden order-2 lg:order-1">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <span className="text-sm font-semibold">Ward Reservation Tiers</span>
              <span className="font-mono text-xs text-muted-foreground">Server-verified hospital tariffs</span>
            </div>
            <div className="divide-y divide-border">
              {wardTiers.map((tier) => (
                <div
                  key={tier.ward}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold">{tier.ward}</div>
                    <div className="text-xs text-muted-foreground">{tier.scope}</div>
                  </div>
                  <Link
                    href={tier.route}
                    className="text-xs font-medium text-primary hover:underline shrink-0"
                  >
                    Check availability
                  </Link>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4 order-1 lg:order-2">
            <span className="font-mono text-xs uppercase tracking-wider text-primary">
              Hospital Discovery &amp; Beds
            </span>
            <h3 className="text-2xl font-bold tracking-tight">
              Atomic bed reservations with turn-by-turn OpenStreetMap routing
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Search partner hospitals sorted by distance, available capacity, or starting daily tariff. Reservations lock hospital rates on the server, decrement open bed inventory atomically, and render driving or walking routes on an interactive map.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link href="/dashboard/hospitals">
                <Button className="rounded-lg">Explore Hospitals</Button>
              </Link>
              <Link href="/dashboard/blood-bank">
                <Button variant="outline" className="rounded-lg">
                  Blood Bank Directory
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Workflow Block 3: Ruled 3-Role Platform Index */}
        <div className="border-t border-border pt-12">
          <div className="mb-8 max-w-xl">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-2">
              Role-Separated Portals
            </p>
            <h3 className="text-2xl font-bold tracking-tight">
              Three workspaces built for patients, clinicians, and administrators
            </h3>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {portalWorkspaces.map((item) => (
              <div
                key={item.code}
                className="clinical-surface p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    PORTAL {item.code}
                  </span>
                  <h4 className="text-lg font-bold">{item.role}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div>
                  <Link href={item.href}>
                    <Button variant="outline" size="sm" className="rounded-lg">
                      {item.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
