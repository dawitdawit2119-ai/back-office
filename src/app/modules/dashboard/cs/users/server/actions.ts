import { apiRequest } from "@/lib/api";
import type {
  RegisterUserPayload,
  RegisterUserResponse,
} from "./types";

export function registerUser(
  payload: RegisterUserPayload,
) {
  return apiRequest<RegisterUserResponse>(
    "/user/register",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}
