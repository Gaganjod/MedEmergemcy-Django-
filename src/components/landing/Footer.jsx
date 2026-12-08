"use client";

import Link from "next/link";
import { HeartPulse, Phone, Mail, MapPin } from "lucide-react";

const footerLinks = {
  services: [
    { name: "Emergency SOS", href: "/emergency" },
    { name: "Hospitals & Bed Booking", href: "/dashboard/hospitals" },
    { name: "Blood Bank & Donors", href: "/dashboard/blood-bank" },
    { name: "Symptom Triage Guide", href: "/dashboard/symptoms" },
    { name: "Specialist Directory", href: "/dashboard/specialists" },
  ],
  portals: [
    { name: "Patient Portal Login", href: "/login" },
    { name: "Create Patient Account", href: "/register" },
    { name: "Medical Staff Login", href: "/staff/login" },
    { name: "System Admin Console", href: "/admin" },
    { name: "About Platform", href: "/about" },
  ],
  legal: [
    { name: "Privacy Policy", href: "/privacy" },
    { name: "Terms & Conditions", href: "/terms" },
    { name: "Refund & Bed Policy", href: "/refund-policy" },
    { name: "Contact Us", href: "/contact" },
  ],
};

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-10 pb-12">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <HeartPulse className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold tracking-tight">MedEmergency</span>
            </Link>

            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              Emergency ambulance coordination, hospital ward capacity tracking, blood bank search, and patient care records for regional hospitals.
            </p>

            <div className="space-y-2 text-xs text-muted-foreground">
              <a
                href="tel:108"
                className="flex items-center gap-2 hover:text-red-700 dark:hover:text-red-400 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>National Ambulance Helpline (India): 108</span>
              </a>
              <Link
                href="/contact"
                className="flex items-center gap-2 hover:text-foreground transition-colors"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>help@medemergency.com</span>
              </Link>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>Jalandhar &amp; Phagwara Care Network, Punjab</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
              Care Services
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.services.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
              Portals
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.portals.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    prefetch={link.href !== "/admin"}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
              Trust &amp; Legal
            </h4>
            <ul className="space-y-2.5">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} MedEmergency Portal. Patient, Staff &amp; Hospital Coordination.</p>
          <p>For immediate life-threatening emergencies, call 108 directly.</p>
        </div>
      </div>
    </footer>
  );
}
