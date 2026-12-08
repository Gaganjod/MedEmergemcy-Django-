"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Pill, Search, Loader2, CheckCircle2, AlertCircle, BellPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function MedicinesPage() {
  const { token } = useAuthStore();
  const [medicines, setMedicines] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q") || "";
    if (initialQ) {
      setSearchQuery(initialQ);
    }
    fetchMedicines(initialQ, "All");
  }, []);

  const fetchMedicines = async (query = searchQuery, category = selectedCategory) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set("q", query.trim());
      if (category && category !== "All") qs.set("category", category);
      const res = await fetch(`/api/medicines?${qs.toString()}`);
      const data = await res.json();
      if (data.success) {
        setMedicines(data.medicines || []);
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error("Failed to fetch medicines:", err);
      toast.error("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  };

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    fetchMedicines(searchQuery, cat);
  };

  const handleAddToReminders = async (med: any) => {
    if (!token) {
      toast.error("Please sign in first to add medicine reminders.");
      return;
    }
    try {
      const res = await apiFetch("/api/reminders", {
        method: "POST",
        body: JSON.stringify({
          name: med.name,
          dosage: med.dosage,
          time: "09:00",
          frequency: "daily",
          notes: med.genericName,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Added ${med.name} to your daily reminders`);
      } else {
        toast.error(res.error || "Could not create reminder");
      }
    } catch {
      toast.error("Failed to create reminder");
    }
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold mb-1">Medicine Search &amp; Pharmacy Stock</h1>
            <p className="text-muted-foreground">
              Search essential emergency &amp; daily medicines by brand name, generic salt, or category
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMedicines(searchQuery, selectedCategory);
            }}
            className="flex items-center gap-2 w-full lg:w-auto"
          >
            <div className="relative flex-1 lg:w-72">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Dolo, Paracetamol, Aspirin..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none text-sm"
              />
            </div>
            <Button type="submit" className="rounded-xl bg-gradient-to-r from-red-600 to-red-500">
              Search
            </Button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategorySelect(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-red-500 text-white"
                  : "bg-white/5 text-muted-foreground hover:text-foreground border border-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-red-400" />
        </div>
      ) : medicines.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Pill className="w-14 h-14 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-1">No Medicines Found</h3>
          <p className="text-muted-foreground text-sm">Try clearing your filter or searching another salt name.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {medicines.map((med, i) => (
            <motion.div
              key={med.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-muted-foreground">
                      {med.category}
                    </span>
                    <h3 className="font-semibold text-lg mt-2">{med.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {med.genericName} &bull; {med.dosage}
                    </p>
                  </div>
                  {med.inStock ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {med.stockQty} left
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-medium">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Out
                    </span>
                  )}
                </div>

                <p className="text-sm text-muted-foreground mt-2">{med.description}</p>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <div>
                  <span className="text-lg font-bold">&#8377;{Math.round(med.priceInr)}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {med.requiresPrescription ? "Rx Required" : "OTC"}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleAddToReminders(med)}
                  className="rounded-xl gap-1.5"
                >
                  <BellPlus className="w-3.5 h-3.5" />
                  Add Reminder
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
