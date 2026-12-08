"use client";

import { useState, useEffect, useCallback } from "react";
import { Users, Plus, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const ROLES = ["all", "patient", "doctor", "hospital", "admin"];

export default function AdminUsersPage() {
  const { token } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "doctor",
    password: "",
  });

  const loadUsers = useCallback(async () => {
    if (!token) return;
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== "all") qs.set("role", roleFilter);
      if (query.trim()) qs.set("q", query.trim());
      const res = await apiFetch(`/api/admin/users?${qs.toString()}`);
      if (res.ok && res.data.success) {
        setUsers(res.data.users || []);
      }
    } catch {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, [token, roleFilter, query]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/admin/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      if (res.ok && res.data.success) {
        toast.success(`Created account for ${form.name}`);
        setForm({ name: "", email: "", phone: "", role: "doctor", password: "" });
        setShowCreate(false);
        await loadUsers();
      } else {
        toast.error(res.error || "Could not create user");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRoleUpdate = async (userId: string, nextRole: string) => {
    const res = await apiFetch("/api/admin/users", {
      method: "PATCH",
      body: JSON.stringify({ id: userId, role: nextRole }),
    });
    if (res.ok && res.data.success) {
      toast.success("Role updated");
      await loadUsers();
    } else {
      toast.error(res.error || "Could not update role");
    }
  };

  const handleToggleActive = async (userId: string, currentlyActive: boolean) => {
    const res = await apiFetch("/api/admin/users", {
      method: "PATCH",
      body: JSON.stringify({ id: userId, isActive: !currentlyActive }),
    });
    if (res.ok && res.data.success) {
      toast.success(currentlyActive ? "Account disabled" : "Account activated");
      await loadUsers();
    } else {
      toast.error(res.error || "Could not change status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="clinical-surface p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            User, Patient &amp; Staff Directory
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Provision staff accounts, manage roles, and control account activation status.
          </p>
        </div>

        <Button onClick={() => setShowCreate((prev) => !prev)} className="rounded-lg gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          {showCreate ? "Close Form" : "Create Account"}
        </Button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateUser} className="clinical-surface p-6 space-y-4">
          <h2 className="text-base font-bold">New User Account</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Full Name *</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Meera Singh"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email *</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="doctor@hospital.org"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91-9876543210"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Role *</Label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="hospital">Hospital Staff</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Password (6+ chars) *</Label>
              <Input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
              />
            </div>
          </div>
          <Button type="submit" disabled={saving} className="rounded-lg">
            {saving ? "Creating..." : "Save User"}
          </Button>
        </form>
      )}

      <div className="clinical-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize border cursor-pointer ${
                  roleFilter === r
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email, phone..."
              className="pl-9 h-9 rounded-lg"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-mono uppercase text-muted-foreground">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Phone / Blood</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted-foreground">
                      {u.phone || "--"} {u.bloodType ? `| ${u.bloodType}` : ""}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        onChange={(e) => void handleRoleUpdate(u.id, e.target.value)}
                        aria-label={`Role for ${u.email}`}
                        className="h-8 rounded-md border border-border bg-secondary px-2 text-xs font-medium capitalize"
                      >
                        <option value="patient">patient</option>
                        <option value="doctor">doctor</option>
                        <option value="hospital">hospital</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`font-mono text-xs px-2 py-0.5 rounded-md border ${
                          u.isActive
                            ? "bg-secondary border-primary/40 text-primary"
                            : "bg-secondary border-red-600/35 text-red-700 dark:text-red-400"
                        }`}
                      >
                        {u.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleToggleActive(u.id, u.isActive)}
                        className="h-8 rounded-md text-xs"
                      >
                        {u.isActive ? "Disable" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
