import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

export const metadata = {
  title: "Privacy Policy",
  description: "How MedEmergency collects, stores, and protects emergency and personal health data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="border-b border-border pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">
            Legal &amp; Governance
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Effective date: December 2026
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-foreground/90">
          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">1. Information We Collect</h2>
            <p className="text-muted-foreground">
              When you register, submit an Emergency SOS request, book a hospital bed, or upload a clinical document, we collect only information necessary to coordinate care: your name, contact phone number, email address, location coordinates during an emergency request, blood group, allergies, medical conditions, vitals, and uploaded documents.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">2. How Clinical Information Is Used</h2>
            <p className="text-muted-foreground">
              Emergency dispatch coordinates and triage notes are shared strictly with authorized on-duty hospital staff and assigned ambulance personnel handling your active case. Personal medical records, prescriptions, and dose reminders remain restricted to your authenticated patient account and authorized clinical staff involved in your care.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">3. Role Isolation &amp; Storage</h2>
            <p className="text-muted-foreground">
              Patient, Medical Staff, and System Administrator workspaces are separated with signed authentication tokens, HTTP-only session cookies, and server-side permission checks. Structured clinical records and audit logs are maintained in Django relational storage with MongoDB synchronization (`MedicalDjango`).
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">4. Data Retention &amp; Deletion</h2>
            <p className="text-muted-foreground">
              Patients can edit their profile details, delete uploaded medical records, or cancel open bed bookings directly from the Patient Portal. To request full account closure or data export, contact our support desk via the Contact Us page.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
