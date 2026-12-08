"use client";

import { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, MapPin, Phone, Send, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Patient Care Support");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || "Inquiry sent successfully");
        setSubmitted(true);
        setName("");
        setEmail("");
        setMessage("");
      } else {
        toast.error(data.error || "Could not submit message");
      }
    } catch {
      toast.error("Unable to reach support server right now");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-2">
            Support &amp; Hospital Onboarding
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Contact Us</h1>
          <p className="text-muted-foreground">
            Reach our regional coordination desk for hospital onboarding, patient portal assistance, or account support.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="clinical-surface p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-red-600 dark:text-red-400 mt-1 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold">National Emergency Helpline</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Dial <a href="tel:108" className="text-foreground font-semibold underline">108</a> immediately for life-threatening emergencies.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-primary mt-1 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold">Clinical Support Desk</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">help@medemergency.com</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-primary mt-1 shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold">Regional Operations Desk</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Jalandhar &amp; Phagwara Care Network, Punjab 144001
                  </p>
                </div>
              </div>
            </div>

            <div className="clinical-surface p-5 bg-red-500/[0.04] border-red-600/25">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400 text-sm font-semibold mb-1.5">
                <AlertTriangle className="w-4 h-4" />
                Need Urgent Ambulance Dispatch?
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                Do not use this contact form for medical emergencies. Trigger an emergency request directly.
              </p>
              <Link href="/emergency">
                <Button size="sm" variant="destructive" className="w-full rounded-lg">
                  Open Emergency SOS
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 clinical-surface p-6 sm:p-8">
            <h2 className="text-lg font-semibold mb-1">Send a Support Message</h2>
            <p className="text-xs text-muted-foreground mb-6">
              Logged securely in our coordination queue for non-urgent inquiries.
            </p>

            {submitted ? (
              <div className="p-6 rounded-xl bg-secondary border border-border text-center space-y-3">
                <p className="font-semibold text-base">Inquiry received</p>
                <p className="text-sm text-muted-foreground">
                  Our clinical coordination team has logged your message and will follow up via email.
                </p>
                <Button variant="outline" onClick={() => setSubmitted(false)} className="rounded-lg">
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name" className="text-xs font-medium">Full Name</Label>
                    <Input
                      id="contact-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email" className="text-xs font-medium">Email Address</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-subject" className="text-xs font-medium">Topic</Label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="Patient Care Support">Patient Care Support</option>
                    <option value="Hospital Network Onboarding">Hospital Network Onboarding</option>
                    <option value="Account & Privacy Request">Account &amp; Privacy Request</option>
                    <option value="Technical Feedback">Technical Feedback</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-msg" className="text-xs font-medium">Message</Label>
                  <Textarea
                    id="contact-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share how our support team can assist you"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="rounded-lg gap-2">
                  <Send className="w-4 h-4" />
                  {submitting ? "Sending..." : "Submit Inquiry"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
