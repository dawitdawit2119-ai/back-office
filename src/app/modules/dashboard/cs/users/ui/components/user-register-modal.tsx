"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { ApiError } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { registerUser } from "../../server/actions";
import {
  useOrganizations,
  type Organization,
} from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";


type Props = {
  open: boolean;
  onClose: () => void;
};


type UserTypeUi = "admin" | "cs" | "shipper" | "transporter";
type UserTypeApi =
  | "admin"
  | "cs"
  | "shipper"
  | "transporter"
  | "backoffice";


type FormState = {
  username: string;
  password: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  user_type: UserTypeUi | ""; 
  organization_id: number | null;
};

type RegisterUserPayload = {
  username: string;
  password: string;
  email: string;
  phone?: string;
  first_name?: string;
  last_name?: string;
  user_type: UserTypeApi;
  organization_id?: number | null;
};

export function UserRegisterModal({ open, onClose }: Props) {
  const qc = useQueryClient();

  const [showPw, setShowPw] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>({
    username: "",
    password: "",
    email: "",
    phone: "",
    first_name: "",
    last_name: "",
    user_type: "",
    organization_id: null,
  });

  const requiresOrg =
    form.user_type === "shipper" || form.user_type === "transporter";

  const { organizations } = useOrganizations<Organization>();
  const orgOptions = useMemo(
    () => organizations.filter((o) => !o.deleted),
    [organizations],
  );


 const mapUserTypeToApi = (t: UserTypeUi): UserTypeApi => t;


  const normalizePhone = (raw: string) => raw.replace(/\s+/g, "");



  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    // Username
    if (!form.username.trim()) {
      errors.username = "Username is required";
    } else if (/\s/.test(form.username)) {
      errors.username = "Username must not contain spaces";
    }

    // Password
    if (!form.password) {
      errors.password = "Password is required";
    }

    // Email
    if (!form.email.trim()) {
      errors.email = "Email is required";
    }

    // Backend expects +2519XXXXXXXX (E.164)
    if (form.phone.trim()) {
      const phone = normalizePhone(form.phone.trim());


      const ethiopiaE164 = /^\+2519\d{8}$/;

      if (!ethiopiaE164.test(phone)) {
        errors.phone =
          "Phone number must be in E.164 format like +2519XXXXXXXX";
      }
    }

   
    if (form.first_name && !form.first_name.trim()) {
      errors.first_name = "First name cannot be empty";
    }
    if (form.last_name && !form.last_name.trim()) {
      errors.last_name = "Last name cannot be empty";
    }

    // User type
    if (!form.user_type) {
      errors.user_type = "User type is required";
    }

    // Org required for shipper/transporter
    if (requiresOrg && !form.organization_id) {
      errors.organization_id = "Organization is required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /* -------------------- Mutation -------------------- */

  const mutation = useMutation({
    mutationFn: async () => {
      setFieldErrors({});
      setFormError(null);

      if (!validate()) {
        throw new Error("Validation failed");
      }

      if (!form.user_type) {
        setFieldErrors({ user_type: "User type is required" });
        throw new Error("Invalid user type");
      }

      const userTypeApi = mapUserTypeToApi(form.user_type as UserTypeUi);

      const payload: RegisterUserPayload = {
        username: form.username.trim(),
        password: form.password,
        email: form.email.trim(),
        phone: form.phone.trim()
          ? normalizePhone(form.phone.trim())
          : undefined,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        user_type: userTypeApi,
        organization_id: requiresOrg ? form.organization_id : null,
      };

      return registerUser(payload);
    },

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("Registered successfully");
      onClose();
      setForm({
        username: "",
        password: "",
        email: "",
        phone: "",
        first_name: "",
        last_name: "",
        user_type: "",
        organization_id: null,
      });
      setFieldErrors({});
      setFormError(null);
      setShowPw(false);
    },

    onError: (err) => {

      if (err instanceof ApiError) {
        const data = err.data;

  
        if (data && typeof data === "object" && "fields" in data) {
          const fields = (data as any).fields as Record<string, string> | undefined;
          if (fields) {
            setFieldErrors(fields);
            return;
          }
        }


        setFormError(err.message || "Registration failed");
        return;
      }

      setFormError("Registration failed");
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
          {formError && (
            <p className="text-sm text-destructive">{formError}</p>
          )}

          {/* Username */}
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.username}
              onChange={(e) =>
                setForm({ ...form, username: e.target.value })
              }
            />
            {errorText("username") && (
              <p className="text-sm text-destructive">
                {errorText("username")}
              </p>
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
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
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
              <p className="text-sm text-destructive">
                {errorText("password")}
              </p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />
            {errorText("email") && (
              <p className="text-sm text-destructive">
                {errorText("email")}
              </p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone">Phone (+251…)</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => {
                // allow user to type '+'
                setForm({ ...form, phone: e.target.value });
              }}
            />
            {errorText("phone") && (
              <p className="text-sm text-destructive">
                {errorText("phone")}
              </p>
            )}
          </div>

          {/* First name */}
          <div className="space-y-2">
            <Label htmlFor="first_name">First name</Label>
            <Input
              id="first_name"
              value={form.first_name}
              onChange={(e) =>
                setForm({ ...form, first_name: e.target.value })
              }
            />
            {errorText("first_name") && (
              <p className="text-sm text-destructive">
                {errorText("first_name")}
              </p>
            )}
          </div>

          {/* Last name */}
          <div className="space-y-2">
            <Label htmlFor="last_name">Last name</Label>
            <Input
              id="last_name"
              value={form.last_name}
              onChange={(e) =>
                setForm({ ...form, last_name: e.target.value })
              }
            />
            {errorText("last_name") && (
              <p className="text-sm text-destructive">
                {errorText("last_name")}
              </p>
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
                  user_type: v as UserTypeUi,
                  organization_id: null,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select user type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                {/* UI label CS, but maps to customer_support for API */}
                <SelectItem value="cs">cs</SelectItem>
                <SelectItem value="shipper">Shipper</SelectItem>
                <SelectItem value="transporter">Transporter</SelectItem>
              </SelectContent>
            </Select>
            {errorText("user_type") && (
              <p className="text-sm text-destructive">
                {errorText("user_type")}
              </p>
            )}
          </div>

          {/* Organization */}
          {requiresOrg && (
            <div className="space-y-2">
              <Label>Organization</Label>
              <Select
                value={form.organization_id ? String(form.organization_id) : ""}
                onValueChange={(v) =>
                  setForm({ ...form, organization_id: Number(v) })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select organization" />
                </SelectTrigger>
                <SelectContent>
                  {orgOptions
                    .filter((o) =>
                      form.user_type === "shipper"
                        ? o.type === "shipper"
                        : o.type === "transporter",
                    )
                    .map((o) => (
                      <SelectItem key={o.id} value={String(o.id)}>
                        {o.name ?? `Org #${o.id}`} (#{o.id})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              {errorText("organization_id") && (
                <p className="text-sm text-destructive">
                  {errorText("organization_id")}
                </p>
              )}
            </div>
          )}

          <Button
            className="w-full"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Registering…" : "Register"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

