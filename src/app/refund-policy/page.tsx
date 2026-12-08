import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

export const metadata = {
  title: "Refund & Bed Cancellation Policy",
  description: "Hospital ward reservation, tariff lock, cancellation, and billing terms.",
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="border-b border-border pb-6">
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">
            Billing &amp; Reservations
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Refund &amp; Bed Cancellation Policy
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Effective date: December 2026
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed">
          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">1. Ward Reservation Tariffs</h2>
            <p className="text-muted-foreground">
              Bed bookings display server-verified daily INR ward rates (General, Oxygen, Emergency/ER, ICU) and estimated stay totals for transparency. Portal reservations do not charge an advance online payment unless settled directly at the receiving hospital billing desk upon admission.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">2. Self-Service Cancellation</h2>
            <p className="text-muted-foreground">
              Patients can cancel any &ldquo;Reserved&rdquo; hospital bed from the Hospitals &amp; Beds portal prior to hospital admission at zero penalty. Cancellation immediately releases the reserved bed back into live hospital availability.
            </p>
          </section>

          <section className="clinical-surface p-6 space-y-2.5">
            <h2 className="text-lg font-semibold">3. Admitted Inpatient Billing</h2>
            <p className="text-muted-foreground">
              Once hospital staff mark a reservation as &ldquo;Admitted&rdquo;, any itemized hospital deposits, room transfers, or refunds are governed by the admitting partner hospital&apos;s billing policy and discharged summary settlement.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
