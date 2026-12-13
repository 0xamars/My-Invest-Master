/**
 * Supabase signUp: confirm-email on returns a user and a null session.
 * Confirm-email off returns both a user and a session.
 * https://supabase.com/docs/reference/javascript/auth-signup
 */
export const CHECK_YOUR_EMAIL_MESSAGE =
  "Check your email to confirm this account. Open the link we sent, then sign in. You stay on this page until the account is confirmed.";

export const UNCONFIRMED_ACCOUNT_MESSAGE =
  "This account is not confirmed yet. Check your email for the confirmation link, then sign in.";

/** Shown when signup is rejected because public signup is closed. */
export const SIGNUPS_CLOSED_MESSAGE = "Signups are closed for now.";

const SIGNUP_ERROR_FALLBACK = "Account was not created. Try again.";

export type SignupOutcome = {
  error: string | null;
  needsEmailConfirmation: boolean;
};

export function signupOutcome(input: {
  user: unknown | null;
  session: unknown | null;
  errorMessage: string | null;
}): SignupOutcome {
  if (input.errorMessage) {
    return {
      error: explainSignupError(input.errorMessage) ?? SIGNUP_ERROR_FALLBACK,
      needsEmailConfirmation: false,
    };
  }
  if (input.session) {
    return { error: null, needsEmailConfirmation: false };
  }
  if (input.user) {
    return { error: null, needsEmailConfirmation: true };
  }
  return {
    error: "Account was not created. Try again.",
    needsEmailConfirmation: false,
  };
}

export function signupNextStep(
  outcome: SignupOutcome,
): "check-email" | "enter-app" | "show-error" {
  if (outcome.error) return "show-error";
  return outcome.needsEmailConfirmation ? "check-email" : "enter-app";
}

export function isUnconfirmedAccountError(
  error: { message?: string | null; code?: string | null } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "email_not_confirmed") return true;
  const message = error.message?.toLowerCase() ?? "";
  return message.includes("email not confirmed");
}

export function explainSignInError(
  error: { message?: string | null; code?: string | null } | null | undefined,
): string | null {
  if (!error) return null;
  if (isUnconfirmedAccountError(error)) return UNCONFIRMED_ACCOUNT_MESSAGE;
  const message = error.message?.trim();
  return message && message.length > 0 ? message : "Unable to sign in.";
}

/**
 * Signup failures become a sentence. A raw object is never returned.
 *
 * auth-js treats HTTP 500 as a retryable fetch error and stringifies the
 * Response before reading the body. A Response has no enumerable fields, so
 * the message is "{}". The closed-signup trigger is that 500:
 * unexpected_failure / "Database error saving new user".
 */
export function explainSignupError(error: unknown): string | null {
  if (error == null) return null;
  if (isClosedSignupFailure(error)) return SIGNUPS_CLOSED_MESSAGE;
  const text = readableErrorText(error);
  if (text) return text;
  return SIGNUP_ERROR_FALLBACK;
}

function isClosedSignupFailure(error: unknown, depth = 0): boolean {
  if (depth > 4 || error == null) return false;
  if (typeof error === "string") {
    const trimmed = error.trim();
    if (trimmed === "{}") return true;
    const lower = trimmed.toLowerCase();
    if (lower.includes("database error saving new user")) return true;
    if (lower.includes("unexpected_failure")) return true;
    if (lower.includes("signups are closed")) return true;
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        return isClosedSignupFailure(JSON.parse(trimmed) as unknown, depth + 1);
      } catch {
        return false;
      }
    }
    return false;
  }
  if (typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  if (record.code === "unexpected_failure") return true;
  const message = record.message;
  if (
    record.status === 500 &&
    (message == null ||
      message === "" ||
      (typeof message === "string" &&
        (message.trim() === "" || message.trim() === "{}" || message.trim() === "[object Object]")))
  ) {
    return true;
  }
  for (const key of ["message", "msg", "error", "error_description", "originalError"]) {
    if (key in record && isClosedSignupFailure(record[key], depth + 1)) return true;
  }
  return false;
}

function readableErrorText(error: unknown, depth = 0): string | null {
  if (depth > 4 || error == null) return null;
  if (typeof error === "string") {
    const trimmed = error.trim();
    if (!trimmed || trimmed === "{}" || trimmed === "[object Object]") return null;
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        return readableErrorText(JSON.parse(trimmed) as unknown, depth + 1);
      } catch {
        return null;
      }
    }
    return trimmed;
  }
  if (typeof error !== "object") return null;
  const record = error as Record<string, unknown>;
  for (const key of ["message", "msg", "error_description", "error"]) {
    const value = record[key];
    if (typeof value === "string" || (value && typeof value === "object")) {
      const text = readableErrorText(value, depth + 1);
      if (text) return text;
    }
  }
  return null;
}
