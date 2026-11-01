export { default as VerificationQueueView } from "./ui/views/verification-queue-view";
export { default as VerificationReviewView } from "./ui/views/verification-review-view";
export { default as VerificationSettingsView } from "./ui/views/verification-settings-view";
export { VerificationBadge } from "./ui/components/verification-badge";
export { RiskBadge, SlaBadge, StatusBadge, FailedCheckChips, useVerificationLabels } from "./ui/components/badges";
export { useVerificationStats, useVerificationList, VERIFICATION_QUERY_KEY } from "./lib/hooks";
export { VERIFICATION_BASE } from "./lib/constants";
export type {
  CheckResult,
  VerificationItem,
  VerificationSummary,
  VerificationStatus,
  RiskLevel,
  DocType,
  SubjectType,
} from "./lib/types";
