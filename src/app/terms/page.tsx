import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

export const metadata = {
  title: "Terms and Conditions",
  description: "Terms of service and clinical disclaimers for MedEmergency Portal.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="border-b border-border pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">
            Legal &amp; Governance
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Terms and Conditions</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Effective date: December 2026
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed">
          <section className="clinical-surface p-6 border-l-2 border-l-red-600 space-y-2.5">
            <h2 className="text-lg font-semibold text-red-700 dark:text-red-400">
              Emergency Helpline Notice
            </h2>
            <p className="text-muted-foreground">
              MedEmergency assists with hospital coordination and ambulance dispatch requests, but digital connectivity can be delayed or interrupted. In any immediate life-threatening emergency, always call your national emergency number (108 in India) directly by telephone.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">1. Scope of Clinical Tools</h2>
            <p className="text-muted-foreground">
              The Symptom Triage Assistant, Blood Bank inventory directory, and Medicine reference pages provide informational guidance only and do not constitute a confirmed medical diagnosis, prescription, or substitute for an in-person clinical evaluation by a licensed physician.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">2. Account Responsibilities</h2>
            <p className="text-muted-foreground">
              Users must provide accurate contact phone numbers and location details when submitting emergency requests or reserving hospital ward beds. Deliberately filing false emergency SOS alerts or attempting unauthorized access to hospital staff or administrator portals is strictly prohibited.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">3. Availability &amp; External Services</h2>
            <p className="text-muted-foreground">
              Bed counts, daily ward rates, and turnaround routes depend on partner hospital updates and third-party mapping services such as OpenStreetMap and OSRM. Final hospital admission and medical treatment decisions rest with the receiving hospital clinical team.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
