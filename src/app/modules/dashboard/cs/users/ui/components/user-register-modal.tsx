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

/* -------------------------------------------------------------------------- */
/*                        User-friendly error messages                        */
/* -------------------------------------------------------------------------- */

const FIELD_LABELS: Record<string, string> = {
  username: "Username",
  email: "Email",
  password: "Password",
  phone: "Phone",
  first_name: "First name",
  last_name: "Last name",
  user_type: "User type",
  organization_id: "Organization",
};

/** Turn API validation messages into clear text for the user */
function friendlyMessage(field: string, msg: string): string {
  const label = FIELD_LABELS[field] ?? field;
  const lower = msg.toLowerCase();

  if (
    lower.includes("required") ||
    lower.includes("missing") ||
    lower.includes("none")
  ) {
    return `${label} is required.`;
  }
  if (
    lower.includes("already exists") ||
    lower.includes("already taken") ||
    lower.includes("duplicate")
  ) {
    if (field === "username")
      return "This username is already taken. Please choose another.";
    if (field === "email")
      return "This email is already registered. Please use a different email.";
    return `${label}: ${msg}`;
  }
  if (lower.includes("invalid") && field === "email")
    return "Please enter a valid email address.";
  if (lower.includes("invalid") && field === "phone")
    return "Please enter a valid phone number (e.g. +251912345678).";
  if (
    lower.includes("password") &&
    (lower.includes("short") || lower.includes("length"))
  ) {
    return "Password is too short. Please use a stronger password.";
  }
  if (lower.includes("format") || lower.includes("e.164")) {
    return "Please use a valid format (e.g. +251912345678).";
  }

  return msg;
}

/** Parse API error response into field errors + form message for the modal */
function parseRegisterError(err: ApiError): {
  fieldErrors: Record<string, string>;
  formError: string | null;
} {
  const data = err.data as Record<string, unknown> | undefined;
  const fieldErrors: Record<string, string> = {};
  let formError: string | null = null;

  if (data && typeof data === "object") {
    if (typeof data.fields === "object" && data.fields !== null) {
      const fields = data.fields as Record<string, string>;
      Object.entries(fields).forEach(([key, msg]) => {
        const formKey = key in FIELD_LABELS ? key : key;
        fieldErrors[formKey] = friendlyMessage(formKey, msg);
      });
      if (Object.keys(fieldErrors).length > 0) {
        formError = "Please fix the errors below and try again.";
      }
      return { fieldErrors, formError };
    }

    const detail = data.detail;
    if (Array.isArray(detail)) {
      detail.forEach((item: { loc?: unknown[]; msg?: string }) => {
        const loc = item.loc;
        const msg = item.msg ?? "Invalid value.";
        const field = Array.isArray(loc)
          ? (loc[loc.length - 1] as string)
          : "form";
        if (typeof field === "string" && field !== "body") {
          const formKey = field in FIELD_LABELS ? field : field;
          fieldErrors[formKey] = friendlyMessage(formKey, msg);
        } else {
          formError = friendlyMessage("form", msg);
        }
      });
      if (Object.keys(fieldErrors).length > 0 && !formError) {
        formError = "Please fix the errors below and try again.";
      }
      return { fieldErrors, formError: formError ?? null };
    }

    if (typeof detail === "string") {
      formError = detail;
    } else if (typeof data.message === "string") {
      formError = data.message;
    }
  }

  if (!formError && err.message) {
    const m = err.message.toLowerCase();
    if (
      m.includes("already exists") ||
      m.includes("duplicate") ||
      m.includes("taken")
    ) {
      formError =
        "A user with this username or email already exists. Please use different values.";
    } else if (err.status === 400) {
      formError = "Please check the form and fix the errors below.";
    } else if (err.status === 422) {
      formError =
        "Some of the information you entered is invalid. Please check the messages below.";
    } else if (err.status === 403) {
      formError = "You don't have permission to register users.";
    } else if (err.status === 500 || err.status >= 502) {
      formError =
        "Something went wrong on our side. Please try again in a moment.";
    } else {
      formError = err.message;
    }
  }

  return {
    fieldErrors,
    formError: formError || "Registration failed. Please try again.",
  };
}

type Props = {
  open: boolean;
  onClose: () => void;
};

type UserTypeUi = "admin" | "cs" | "shipper" | "transporter";
type UserTypeApi = "admin" | "cs" | "shipper" | "transporter" | "backoffice";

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
        const { fieldErrors: nextFieldErrors, formError: nextFormError } =
          parseRegisterError(err);
        setFieldErrors(nextFieldErrors);
        setFormError(nextFormError);
        return;
      }
      setFieldErrors({});
      setFormError(
        "We couldn't complete registration. Please check your entries and try again.",
      );
    },
  });

  const errorText = (name: string) => fieldErrors?.[name];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Register User</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {formError && (
            <p className="col-span-2 text-sm text-destructive">{formError}</p>
          )}

          <div className="space-y-2">
            <Label htmlFor="first_name">First name</Label>
            <Input
              id="first_name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            />
            {errorText("first_name") && (
              <p className="text-sm text-destructive">
                {errorText("first_name")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="last_name">Last name</Label>
            <Input
              id="last_name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            />
            {errorText("last_name") && (
              <p className="text-sm text-destructive">
                {errorText("last_name")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {errorText("email") && (
              <p className="text-sm text-destructive">{errorText("email")}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
            {errorText("username") && (
              <p className="text-sm text-destructive">
                {errorText("username")}
              </p>
            )}
          </div>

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
                {showPw ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errorText("password") && (
              <p className="text-sm text-destructive">
                {errorText("password")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone (+251…)</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
              }}
            />
            {errorText("phone") && (
              <p className="text-sm text-destructive">{errorText("phone")}</p>
            )}
          </div>

          <div className={requiresOrg ? "space-y-2" : "col-span-2 space-y-2"}>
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
            className="col-span-2 w-full"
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
