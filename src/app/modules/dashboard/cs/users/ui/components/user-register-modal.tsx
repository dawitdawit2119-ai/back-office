"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";

import { ApiError } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { registerUser } from "../../server/actions";
import { useOrganizations, Organization } from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";

type Props = {
  open: boolean;
  onClose: () => void;
};

type UserType = "admin" | "customer_support" | "shipper" | "transporter";

type RegisterPayload = {
  username: string;
  password: string;
  email: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  user_type: UserType | "";
  organization_id?: number | null;
};

export function UserRegisterModal({ open, onClose }: Props) {
  const qc = useQueryClient();

  const [showPw, setShowPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<RegisterPayload>({
    username: "",
    password: "",
    email: "",
    phone: "",
    first_name: "",
    last_name: "",
    user_type: "",
    organization_id: null,
  });

  const requiresOrg = form.user_type === "shipper" || form.user_type === "transporter";

  // ✅ org dropdown (so user doesn’t “remember org id”)
  const { organizations } = useOrganizations<Organization>();
  const orgOptions = useMemo(
    () => organizations.filter((o) => !o.deleted),
    [organizations]
  );

  const mutation = useMutation({
    mutationFn: async () => {
      setFieldErrors({}); // clear old errors

      // Build payload; only include org when needed
      const payload: any = {
        username: form.username.trim(),
        password: form.password,
        email: form.email.trim(),
        phone: form.phone?.trim() || undefined,
        first_name: form.first_name?.trim() || undefined,
        last_name: form.last_name?.trim() || undefined,
        user_type: form.user_type,
        organization_id: requiresOrg ? form.organization_id : null,
      };

      return registerUser(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      onClose();
    },
    onError: (err) => {
      // ✅ show backend field errors
      if (err instanceof ApiError) {
        if (err.fields) setFieldErrors(err.fields);
      }
    },
  });

  const errorText = (name: string) => fieldErrors?.[name];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register User</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Username */}
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            {errorText("username") && (
              <p className="text-sm text-destructive">{errorText("username")}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPw ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errorText("password") && (
              <p className="text-sm text-destructive">{errorText("password")}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {errorText("email") && (
              <p className="text-sm text-destructive">{errorText("email")}</p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone">Phone (+251…)</Label>
            <Input
              id="phone"
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            {errorText("phone") && (
              <p className="text-sm text-destructive">{errorText("phone")}</p>
            )}
          </div>

          {/* First name */}
          <div className="space-y-2">
            <Label htmlFor="first_name">First name</Label>
            <Input
              id="first_name"
              value={form.first_name ?? ""}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            />
            {errorText("first_name") && (
              <p className="text-sm text-destructive">{errorText("first_name")}</p>
            )}
          </div>

          {/* Last name */}
          <div className="space-y-2">
            <Label htmlFor="last_name">Last name</Label>
            <Input
              id="last_name"
              value={form.last_name ?? ""}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            />
            {errorText("last_name") && (
              <p className="text-sm text-destructive">{errorText("last_name")}</p>
            )}
          </div>

          {/* User type */}
          <div className="space-y-2">
            <Label>User type</Label>
            <Select
              value={form.user_type}
              onValueChange={(v) =>
                setForm({
                  ...form,
                  user_type: v as UserType,
                  organization_id: null,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select user type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="customer_support">Customer Support</SelectItem>
                <SelectItem value="shipper">Shipper</SelectItem>
                <SelectItem value="transporter">Transporter</SelectItem>
              </SelectContent>
            </Select>
            {errorText("user_type") && (
              <p className="text-sm text-destructive">{errorText("user_type")}</p>
            )}
          </div>

          {/* Organization dropdown (only when required) */}
          {requiresOrg && (
            <div className="space-y-2">
              <Label>Organization</Label>
              <Select
                value={form.organization_id ? String(form.organization_id) : ""}
                onValueChange={(v) => setForm({ ...form, organization_id: Number(v) })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select organization" />
                </SelectTrigger>
                <SelectContent>
                  {orgOptions
                    .filter((o) =>
                      form.user_type === "shipper" ? o.type === "shipper" : o.type === "transporter"
                    )
                    .map((o) => (
                      <SelectItem key={o.id} value={String(o.id)}>
                        {o.name} (#{o.id})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              {errorText("organization_id") && (
                <p className="text-sm text-destructive">{errorText("organization_id")}</p>
              )}
            </div>
          )}

          {/* Submit */}
          <Button
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
            className="w-full"
          >
            {mutation.isPending ? "Registering..." : "Register"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
