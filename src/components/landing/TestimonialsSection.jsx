import Link from "next/link";
import { ShieldCheck, LockKeyhole, PhoneCall } from "lucide-react";

const safeguards = [
  {
    icon: LockKeyhole,
    title: "Strict Portal Isolation",
    body: "Patients, authorized clinical staff, and system administrators authenticate through separate role checks, protected cookies, and per-user data isolation on health records and prescriptions.",
    linkHref: "/privacy",
    linkLabel: "Read Privacy Policy",
  },
  {
    icon: ShieldCheck,
    title: "Verified Staff Dispatch & Tariff Locks",
    body: "Hospital bed daily rates are locked on the server, emergency requests pass through clinical coordinator triage before dispatch, and symptom triage guidance displays clear clinical disclaimers.",
    linkHref: "/terms",
    linkLabel: "Read Terms & Disclaimers",
  },
  {
    icon: PhoneCall,
    title: "Direct 108 Telephone Access",
    body: "Digital requests never replace emergency telephone services. Every emergency screen retains instant one-tap telephone fallback to the 108 national ambulance helpline.",
    linkHref: "/emergency",
    linkLabel: "Open SOS Screen",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-20 border-t border-border bg-secondary/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-2.5">
            Clinical Governance &amp; Safety
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Designed around patient privacy and reliable escalation
          </h2>
          <p className="text-muted-foreground">
            Clear operational boundaries between patient self-service tools, medical staff dispatch controls, and emergency helpline guidance.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {safeguards.map((item) => (
            <div
              key={item.title}
              className="clinical-surface p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <item.icon className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.body}
                </p>
              </div>
              <Link
                href={item.linkHref}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {item.linkLabel}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
