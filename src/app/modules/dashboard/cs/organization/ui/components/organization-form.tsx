"use client";

import { useForm } from "react-hook-form";
import { useCreateOrganization } from "../../hooks/use-create-organization";
import type { OrganizationType } from "../../hooks/use-organizations";

interface OrganizationFormData {
  type: OrganizationType;
  name: string;
  email?: string;
  phone?: string;
}

export function OrganizationForm() {
  const { register, handleSubmit, reset } = useForm<OrganizationFormData>();
  const create = useCreateOrganization();

  const onSubmit = (data: OrganizationFormData) => {
    create.mutate(data, { onSuccess: () => reset() });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2">
      <input {...register("name")} placeholder="Name" />
      <select {...register("type")}>
        <option value="shipper">Shipper</option>
        <option value="transporter">Transporter</option>
        <option value="clearing_agent">Clearing agent</option>
      </select>
      <input {...register("email")} placeholder="Email" />
      <input {...register("phone")} placeholder="Phone" />
      <button type="submit">Create</button>
    </form>
  );
}
