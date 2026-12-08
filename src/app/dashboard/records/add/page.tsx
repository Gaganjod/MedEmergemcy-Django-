"use client";

import React, { useState, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus } from "lucide-react";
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
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
      const res = await apiFetch("/api/medical-records", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      if (res.ok && res.data.success) {
        toast.success("Medical record added successfully");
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
    <section className="p-4 sm:p-8 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Add Medical Record</h2>
      <form onSubmit={handleSubmit} className="space-y-4 glass-card p-6">
        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <Input
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Complete Blood Count (CBC)"
            required
            className="w-full"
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
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Record Type *</label>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
              className="w-full h-9 px-3 rounded-md bg-white/5 border border-input text-sm text-foreground"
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
            <Input name="doctor" value={formData.doctor} onChange={handleChange} className="w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Hospital</label>
            <Input name="hospital" value={formData.hospital} onChange={handleChange} className="w-full" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Notes</label>
          <Textarea name="notes" value={formData.notes} onChange={handleChange} rows={4} className="w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">File URL (optional)</label>
          <Input name="fileUrl" type="url" value={formData.fileUrl} onChange={handleChange} className="w-full" />
        </div>
        <Button type="submit" disabled={submitting} className="rounded-xl bg-gradient-to-r from-red-600 to-red-500 text-white">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
          {submitting ? "Saving..." : "Add Record"}
        </Button>
      </form>
    </section>
  );
}
