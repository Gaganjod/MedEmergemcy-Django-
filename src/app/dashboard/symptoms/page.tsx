"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Brain,
  Search,
  AlertTriangle,
  Phone,
  Calendar,
  Stethoscope,
  X,
  Info,
} from "lucide-react";
import { toast } from "sonner";

interface SymptomOption {
  id: string;
  label: string;
  category: "Cardiac & Respiratory" | "Neurological" | "Systemic & General";
  severityWeight: number;
  redFlag?: boolean;
  department: string;
  guidance: string;
}

const SYMPTOM_CATALOG: SymptomOption[] = [
  {
    id: "chest_pain",
    label: "Chest Pain or Pressure",
    category: "Cardiac & Respiratory",
    severityWeight: 5,
    redFlag: true,
    department: "Emergency / Cardiology",
    guidance: "Acute chest discomfort, pressure, or pain radiating to arm/jaw requires immediate emergency evaluation.",
  },
  {
    id: "breathing_difficulty",
    label: "Shortness of Breath",
    category: "Cardiac & Respiratory",
    severityWeight: 5,
    redFlag: true,
    department: "Emergency / Pulmonology",
    guidance: "Sudden or worsening shortness of breath warrants urgent airway and oxygen saturation assessment.",
  },
  {
    id: "stroke_signs",
    label: "Sudden Weakness / Slurred Speech",
    category: "Neurological",
    severityWeight: 5,
    redFlag: true,
    department: "Emergency / Neurology",
    guidance: "Facial drooping, one-sided weakness, or speech difficulty are acute stroke warning signs requiring immediate dispatch.",
  },
  {
    id: "uncontrolled_bleeding",
    label: "Heavy or Uncontrolled Bleeding",
    category: "Cardiac & Respiratory",
    severityWeight: 5,
    redFlag: true,
    department: "Trauma / Emergency Bay",
    guidance: "Apply firm direct pressure if safe and seek emergency trauma care immediately.",
  },
  {
    id: "high_fever",
    label: "High Fever (102°F+ / 38.9°C+)",
    category: "Systemic & General",
    severityWeight: 3,
    department: "General Physician",
    guidance: "Persistent high fever should be evaluated promptly, especially if paired with chills or confusion.",
  },
  {
    id: "severe_headache",
    label: "Severe Headache",
    category: "Neurological",
    severityWeight: 3,
    department: "General Physician / Neurology",
    guidance: "Sudden severe headache or headache accompanied by vision change or neck stiffness requires urgent assessment.",
  },
  {
    id: "abdominal_pain",
    label: "Acute Abdominal Pain",
    category: "Systemic & General",
    severityWeight: 3,
    department: "General Surgery / Medicine",
    guidance: "Localized or worsening abdominal pain requires an in-person clinical examination.",
  },
  {
    id: "dizziness",
    label: "Dizziness or Near-Fainting",
    category: "Neurological",
    severityWeight: 2,
    department: "General Physician / Cardiology",
    guidance: "Sit or lie down safely and check blood pressure and hydration if symptoms persist.",
  },
  {
    id: "persistent_cough",
    label: "Persistent Cough or Wheezing",
    category: "Cardiac & Respiratory",
    severityWeight: 2,
    department: "General Physician",
    guidance: "Monitor breathing comfort and schedule an OPD visit if cough persists beyond several days.",
  },
  {
    id: "fatigue",
    label: "Fatigue / Weakness",
    category: "Systemic & General",
    severityWeight: 1,
    department: "General Physician",
    guidance: "Book a routine primary care consultation to review baseline labs, thyroid, or hydration.",
  },
];

export default function SymptomCheckerPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [onset, setOnset] = useState<"sudden" | "gradual">("gradual");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAssessment, setShowAssessment] = useState(false);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SYMPTOM_CATALOG;
    return SYMPTOM_CATALOG.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const selectedItems = useMemo(
    () => SYMPTOM_CATALOG.filter((s) => selectedIds.includes(s.id)),
    [selectedIds]
  );

  const toggleSymptom = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setShowAssessment(false);
  };

  const assessment = useMemo(() => {
    if (selectedItems.length === 0) return null;
    const hasRedFlag = selectedItems.some((s) => s.redFlag);
    const totalScore =
      selectedItems.reduce((acc, s) => acc + s.severityWeight, 0) +
      (onset === "sudden" ? 2 : 0);

    let level: "emergency" | "urgent" | "routine" = "routine";
    if (hasRedFlag || totalScore >= 6) level = "emergency";
    else if (totalScore >= 3) level = "urgent";

    const departments = Array.from(new Set(selectedItems.map((s) => s.department)));
    return { level, hasRedFlag, totalScore, departments };
  }, [selectedItems, onset]);

  const runAssessment = () => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one symptom to review guidance");
      return;
    }
    setShowAssessment(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="clinical-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-secondary border border-border flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Structured Symptom Triage</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Deterministic urgency guidance based on selected symptoms and symptom onset.
              </p>
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-secondary border border-border flex items-start gap-2.5 text-xs text-muted-foreground">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>
            Clinical Disclaimer: This tool provides informational triage guidance only and is not a confirmed medical diagnosis. If someone is unresponsive or experiencing acute chest pain or breathing trouble, call 108 or open Emergency SOS immediately.
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="symptom-search" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Filter Symptoms
            </Label>
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="symptom-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search symptom or department..."
                className="pl-9 h-10 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Symptom Onset
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setOnset("sudden");
                  setShowAssessment(false);
                }}
                className={`h-10 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  onset === "sudden"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary border-border text-foreground"
                }`}
              >
                Sudden / Acute
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnset("gradual");
                  setShowAssessment(false);
                }}
                className={`h-10 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                  onset === "gradual"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary border-border text-foreground"
                }`}
              >
                Gradual / Ongoing
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Select Current Symptoms ({selectedIds.length} selected)
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  setShowAssessment(false);
                }}
                className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {filteredCatalog.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleSymptom(item.id)}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? item.redFlag
                        ? "bg-red-600/10 border-red-600 text-foreground"
                        : "bg-primary/10 border-primary text-foreground"
                      : "bg-card border-border hover:bg-secondary/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{item.label}</span>
                    {item.redFlag && (
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded-md bg-red-600/15 text-red-700 dark:text-red-400 shrink-0">
                        Red Flag
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{item.department}</p>
                </button>
              );
            })}
          </div>
        </div>

        <Button onClick={runAssessment} className="w-full h-11 rounded-lg font-semibold">
          Review Structured Triage Guidance
        </Button>
      </div>

      {showAssessment && assessment && (
        <div
          className={`clinical-surface p-6 space-y-5 ${
            assessment.level === "emergency" ? "border-red-600/50" : "border-border"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Recommended Urgency Level
              </p>
              <h2
                className={`text-2xl font-bold mt-1 ${
                  assessment.level === "emergency"
                    ? "text-red-700 dark:text-red-400"
                    : assessment.level === "urgent"
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-primary"
                }`}
              >
                {assessment.level === "emergency"
                  ? "Immediate Emergency Evaluation Recommended"
                  : assessment.level === "urgent"
                  ? "Same-Day Clinical Consultation Recommended"
                  : "Routine OPD Appointment Recommended"}
              </h2>
            </div>

            <div className="flex gap-2 shrink-0">
              {assessment.level === "emergency" ? (
                <>
                  <Link href="/emergency">
                    <Button className="rounded-lg bg-red-600 hover:bg-red-700 text-white gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Open SOS
                    </Button>
                  </Link>
                  <a href="tel:108">
                    <Button variant="outline" className="rounded-lg gap-1.5">
                      <Phone className="w-4 h-4" />
                      108
                    </Button>
                  </a>
                </>
              ) : (
                <Link href="/dashboard/appointments">
                  <Button className="rounded-lg gap-1.5">
                    <Calendar className="w-4 h-4" />
                    Schedule Appointment
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Selected Symptom Guidance</h3>
            <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
              {selectedItems.map((item) => (
                <div key={item.id} className="p-4 bg-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{item.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">{item.department}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {item.guidance}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-primary" />
              Relevant departments: <strong className="text-foreground">{assessment.departments.join(", ")}</strong>
            </span>
            <Link href="/dashboard/specialists" className="text-primary font-semibold hover:underline">
              Browse specialists
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
