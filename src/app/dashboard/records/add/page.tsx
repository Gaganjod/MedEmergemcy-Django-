"use client";

import React, { useState, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Upload, ArrowLeft, FileText } from "lucide-react";
import { toast } from "sonner";

export default function AddMedicalRecordPage() {
  const { token } = useAuthStore();
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: "",
    date: new Date().toISOString().split("T")[0],
    type: "lab_report",
    doctor: "",
    hospital: "",
    notes: "",
    fileUrl: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      toast.error("Attachment must be 2.5 MB or smaller");
      e.target.value = "";
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) {
      toast.error("You must be signed in to add a record");
      router.push("/login");
      return;
    }
    setSubmitting(true);
    try {
      let body: BodyInit;
      if (selectedFile) {
        const fd = new FormData();
        fd.append("title", formData.title);
        fd.append("date", formData.date);
        fd.append("type", formData.type);
        fd.append("doctor", formData.doctor);
        fd.append("hospital", formData.hospital);
        fd.append("notes", formData.notes);
        if (formData.fileUrl) fd.append("fileUrl", formData.fileUrl);
        fd.append("file", selectedFile);
        body = fd;
      } else {
        body = JSON.stringify(formData);
      }

      const res = await apiFetch("/api/medical-records", {
        method: "POST",
        body,
      });
      if (res.ok && res.data.success) {
        toast.success("Medical record uploaded and saved");
        router.push("/dashboard/records");
      } else {
        toast.error(res.error || "Failed to add record");
      }
    } catch {
      toast.error("An error occurred while adding the record");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-2xl mx-auto space-y-5">
      <Link
        href="/dashboard/records"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Medical Records
      </Link>

      <div className="clinical-surface p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add Medical Record</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload a PDF or scan image (up to 2.5 MB) or record lab and diagnostic notes.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title *</label>
            <Input
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Complete Blood Count (CBC)"
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date *</label>
              <Input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Record Type *</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                required
                className="w-full h-10 px-3 rounded-lg bg-card border border-input text-sm text-foreground"
              >
                <option value="lab_report">Lab Report</option>
                <option value="diagnostic">Diagnostic</option>
                <option value="prescription">Prescription</option>
                <option value="vaccination">Vaccination</option>
                <option value="surgery">Surgery</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Doctor</label>
              <Input name="doctor" value={formData.doctor} onChange={handleChange} placeholder="Dr. A. Sharma" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Hospital</label>
              <Input name="hospital" value={formData.hospital} onChange={handleChange} placeholder="Patel Hospital" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <Textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Key findings, reference values, or follow-up instructions"
            />
          </div>

          <div className="p-4 rounded-xl bg-secondary border border-border space-y-2.5">
            <label className="block text-sm font-medium">
              Attach Report File (PDF, PNG, JPG, WEBP up to 2.5 MB)
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-border bg-card hover:bg-background cursor-pointer text-sm">
              <Upload className="w-4 h-4 text-primary" />
              <span>{selectedFile ? selectedFile.name : "Choose clinical document"}</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {selectedFile && (
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                Ready to upload: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">External File Link (optional)</label>
            <Input
              name="fileUrl"
              type="url"
              value={formData.fileUrl}
              onChange={handleChange}
              placeholder="https://..."
            />
          </div>

          <Button type="submit" disabled={submitting} className="rounded-lg gap-2">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {submitting ? "Uploading..." : "Save Medical Record"}
          </Button>
        </form>
      </div>
    </section>
  );
}
