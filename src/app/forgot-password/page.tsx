"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, ArrowLeft, HeartPulse } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDoneMessage(
          data.message || "If an account matches that email, reset instructions have been sent."
        );
        if (data.devResetUrl) {
          setDevResetUrl(data.devResetUrl);
        }
        toast.success("Password reset request processed");
      } else {
        toast.error(data.error || "Unable to process password reset request");
      }
    } catch {
      toast.error("Unable to contact authentication server");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between p-6 sm:p-10">
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <HeartPulse className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight">MedEmergency</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="max-w-md w-full mx-auto clinical-surface p-6 sm:p-8 space-y-6">
        <div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Reset your password</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Enter the email registered with your MedEmergency account to receive a single-use reset link.
          </p>
        </div>

        {doneMessage ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-secondary border border-border text-sm text-foreground">
              {doneMessage}
            </div>
            {devResetUrl && (
              <div className="p-4 rounded-lg bg-secondary border border-primary/40 space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                  Local Dev Reset Link
                </p>
                <Link href={devResetUrl}>
                  <Button size="sm" className="w-full rounded-lg">
                    Continue to Reset Password
                  </Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10 h-11 rounded-lg"
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full h-11 rounded-lg font-semibold">
              {submitting ? "Sending instructions..." : "Send Reset Link"}
            </Button>
          </form>
        )}
      </div>

      <div className="text-center text-xs text-muted-foreground">
        For account recovery assistance, visit{" "}
        <Link href="/contact" className="text-primary hover:underline">
          Contact Support
        </Link>
        .
      </div>
    </div>
  );
}
