import i18n from "@/lib/i18n";
import { API_BASE_URL, extractErrorCode, extractErrorMessage } from "@/lib/api";

export interface CaptchaData {
  captchaId: string;
  imageUrl: string;
  /** When the captcha was issued (ms epoch). The backend keeps captchas for 120 s. */
  issuedAt: number;
}

export interface VerifyCaptchaResponse {
  success: boolean;
  message: string;
  detail?: string;
}

/** Backend captcha lifetime in seconds. Captchas are single-use. */
export const CAPTCHA_TTL_SECONDS = 120;

function tr(key: string, fallback: string): string {
  return i18n.t(key, { defaultValue: fallback });
}

export const captchaService = {
  /** GET /auth/captcha: PNG body, id in the (CORS-exposed) X-Captcha-Id header. */
  async getCaptcha(): Promise<CaptchaData> {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth/captcha`, {
        method: "GET",
        headers: { "Accept-Language": i18n.language || "en" },
        credentials: "include",
        cache: "no-store",
      });
    } catch {
      throw new Error(tr("auth.captcha_load_failed", "Unable to load security code. Please try again."));
    }

    if (!response.ok) {
      throw new Error(tr("auth.captcha_load_failed", "Unable to load security code. Please try again."));
    }

    const captchaId = response.headers.get("X-Captcha-Id");
    if (!captchaId) {
      if (process.env.NODE_ENV === "development") {
        console.error("Missing X-Captcha-Id header (check CORS expose_headers).");
      }
      throw new Error(tr("auth.captcha_load_failed", "Unable to load security code. Please try again."));
    }

    const imageBlob = await response.blob();
    return { captchaId, imageUrl: URL.createObjectURL(imageBlob), issuedAt: Date.now() };
  },

  /**
   * POST /auth/verify-captcha. Note: verifying CONSUMES the captcha on the backend, so a
   * verified captcha can't be reused for login. The sign-in form sends the solution with
   * /auth/login instead (deferVerification).
   */
  async verifyCaptcha(captchaId: string, solution: string): Promise<VerifyCaptchaResponse> {
    const formData = new URLSearchParams();
    formData.append("captcha_id", captchaId);
    formData.append("captcha_solution", solution);

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth/verify-captcha`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept-Language": i18n.language || "en",
        },
        credentials: "include",
        body: formData,
      });
    } catch {
      throw new Error(tr("auth.error_network", "Network error. Please check your connection and try again."));
    }

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const code = extractErrorCode(body);
      if (code === "CAPTCHA_EXPIRED") {
        throw new Error(tr("auth.error_captcha_expired", "The security code has expired. Enter the new code."));
      }
      if (code === "CAPTCHA_INCORRECT" || code === "CAPTCHA_INVALID") {
        throw new Error(tr("auth.error_captcha_incorrect", "The security code is incorrect. Enter the new code."));
      }
      throw new Error(extractErrorMessage(body) || tr("auth.captcha_verify_failed", "Unable to verify security code. Please try again."));
    }

    return response.json();
  },
};
