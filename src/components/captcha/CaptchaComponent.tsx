"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useCaptcha } from "@/hooks/useCaptcha";
import { RefreshCw, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface CaptchaComponentProps {
  onCaptchaVerified?: (captchaId: string, solution: string) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
  showRefreshButton?: boolean;
  deferVerification?: boolean;
  onRefreshReady?: (refreshFn: () => void) => void;
  isLoading?: boolean;
}

const CaptchaComponent: React.FC<CaptchaComponentProps> = ({
  onCaptchaVerified,
  onError,
  disabled = false,
  showRefreshButton = true,
  deferVerification = false,
  onRefreshReady,
  isLoading: externalLoading = false,
}) => {
  const { t } = useTranslation();
  const [userInput, setUserInput] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const prevCaptchaIdRef = useRef<string | null>(null);
  const pathname = usePathname();

  const {
    captchaData,
    isLoading,
    error: hookError,
    isVerified,
    fetchCaptcha,
    verifyCaptcha,
    cleanup,
  } = useCaptcha();

  // Check if we're on the login page
  const isLoginPage = pathname === "/sign-in";

  // Store latest functions in refs to avoid stale closures
  const fetchCaptchaRef = useRef(fetchCaptcha);
  const cleanupRef = useRef(cleanup);
  const isVerifiedRef = useRef(isVerified);

  // Update refs when values change
  useEffect(() => {
    fetchCaptchaRef.current = fetchCaptcha;
    cleanupRef.current = cleanup;
    isVerifiedRef.current = isVerified;
  }, [fetchCaptcha, cleanup, isVerified]);

  // Initial fetch and auto-refresh - only on login page
  useEffect(() => {
    // Only fetch if we're on the login page
    if (!isLoginPage) {
      return;
    }

    isMountedRef.current = true;

    // Initial fetch only if we don't have captcha data yet
    if (!captchaData) {
      fetchCaptchaRef.current();
    }

    // Auto-refresh every 55 seconds if not verified and not during external loading
    intervalRef.current = setInterval(() => {
      if (
        isMountedRef.current &&
        !isVerifiedRef.current &&
        isLoginPage &&
        !externalLoading
      ) {
        fetchCaptchaRef.current();
      }
    }, 55000);

    // Cleanup on unmount or when leaving login page
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // Call hook cleanup
      cleanupRef.current();
    };
  }, [isLoginPage, captchaData, externalLoading]); // Re-run if login page status changes

  // Expose refresh function to parent
  useEffect(() => {
    if (onRefreshReady) {
      // Captchas are single-use: the parent calls this after every failed attempt,
      // usually while it is still in its "submitting" state, so don't gate on externalLoading.
      onRefreshReady(() => {
        if (isMountedRef.current && isLoginPage) {
          prevCaptchaIdRef.current = null;
          fetchCaptcha();
          setUserInput("");
        }
      });
    }
  }, [fetchCaptcha, onRefreshReady, isLoginPage]);

  // Handle errors
  useEffect(() => {
    if (hookError && onError) {
      onError(hookError);
    }
  }, [hookError, onError]);

  // Focus input after loading new captcha
  useEffect(() => {
    if (captchaData?.imageUrl && !isLoading && !isVerified) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [captchaData, isLoading, isVerified]);

  // Handle verification success
  useEffect(() => {
    if (isVerified && captchaData && onCaptchaVerified) {
      onCaptchaVerified(captchaData.captchaId, userInput);
    }
  }, [isVerified, captchaData, userInput, onCaptchaVerified]);

  // Call onCaptchaVerified when captcha loads and user has input (for deferVerification)
  useEffect(() => {
    if (
      deferVerification &&
      captchaData &&
      userInput.trim().length > 0 &&
      onCaptchaVerified
    ) {
      onCaptchaVerified(captchaData.captchaId, userInput);
    }
  }, [captchaData, userInput, deferVerification, onCaptchaVerified]);

  // Clear input when captcha refreshes (but not during external loading/submission)
  useEffect(() => {
    if (captchaData?.captchaId && !externalLoading) {
      // Only clear input if captcha actually changed (new ID)
      const currentId = captchaData.captchaId;
      if (prevCaptchaIdRef.current !== currentId) {
        prevCaptchaIdRef.current = currentId;
        setUserInput("");
      }
    }
  }, [captchaData?.captchaId, externalLoading]);

  const handleVerify = async () => {
    if (!userInput.trim()) {
      return;
    }

    if (deferVerification && captchaData && onCaptchaVerified) {
      onCaptchaVerified(captchaData.captchaId, userInput);
      return;
    }

    await verifyCaptcha(userInput);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    setUserInput(value);

    // If deferVerification is true, call onCaptchaVerified whenever user types
    if (
      deferVerification &&
      captchaData &&
      value.trim().length > 0 &&
      onCaptchaVerified
    ) {
      onCaptchaVerified(captchaData.captchaId, value);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !disabled && !isVerified) {
      handleVerify();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor="captcha-input"
          className="text-xs font-semibold uppercase tracking-wider text-gray-500"
        >
          {t('auth.security_code', 'Security Code')}
        </label>
        {showRefreshButton && (
          <button
            type="button"
            onClick={() => {
              if (isMountedRef.current && isLoginPage) {
                fetchCaptchaRef.current();
                setUserInput("");
              }
            }}
            disabled={isLoading || disabled || externalLoading || !isLoginPage}
            className="p-1.5 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t('auth.refresh_captcha', 'Refresh CAPTCHA')}
            title={t('auth.refresh_captcha', 'Refresh CAPTCHA')}
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 text-gray-600 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-gray-600" />
            )}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 relative border border-gray-200 rounded-md overflow-hidden bg-gray-50 flex items-center justify-center min-h-[60px]">
          {captchaData?.imageUrl && !isLoading ? (
            <Image
              src={captchaData.imageUrl}
              alt="CAPTCHA"
              width={200}
              height={60}
              className="max-h-[60px] w-auto"
              unoptimized
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-4 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              <span className="text-xs text-gray-400">
                {t('auth.loading_security_code', 'Loading security code...')}
              </span>
            </div>
          )}
        </div>
      </div>

      <div>
        <input
          ref={inputRef}
          id="captcha-input"
          type="text"
          value={userInput}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
          disabled={disabled || isVerified || isLoading || externalLoading}
          placeholder={externalLoading ? t('auth.verifying', 'Verifying...') : t('auth.enter_code', 'Enter code')}
          className="w-full h-11 border border-gray-200 rounded-md px-3 focus-visible:ring-brand-primary focus-visible:ring-offset-0 uppercase text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={t("auth.security_code", "Security Code")}
          maxLength={6}
          autoComplete="off"
        />
      </div>

      {hookError && (
        <div className="text-xs text-red-600 mt-1" role="alert">
          {hookError}
        </div>
      )}
    </div>
  );
};

export default CaptchaComponent;
