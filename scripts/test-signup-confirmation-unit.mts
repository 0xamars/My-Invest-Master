/**
 * Signup stays on a check-email state when Supabase returns no session.
 * Login explains an unconfirmed account. Confirmation off still enters the app.
 *   npx tsx --tsconfig tsconfig.json scripts/test-signup-confirmation-unit.mts
 */
import { readFileSync } from "node:fs";
import {
  CHECK_YOUR_EMAIL_MESSAGE,
  SIGNUPS_CLOSED_MESSAGE,
  UNCONFIRMED_ACCOUNT_MESSAGE,
  explainSignInError,
  explainSignupError,
  signupNextStep,
  signupOutcome,
} from "../src/lib/auth/confirmation.ts";
import { isPublicSignupEnabled } from "../src/lib/auth/public-signup.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const pending = signupOutcome({
  user: { id: "user-1" },
  session: null,
  errorMessage: null,
});
assert(pending.needsEmailConfirmation, "confirm-email on: user without session");
assert(pending.error == null, "pending confirmation is not an error");
assert(signupNextStep(pending) === "check-email", "pending confirmation stays on check-email");

const signedIn = signupOutcome({
  user: { id: "user-1" },
  session: { access_token: "session" },
  errorMessage: null,
});
assert(!signedIn.needsEmailConfirmation, "confirm-email off: session means signed in");
assert(signupNextStep(signedIn) === "enter-app", "session enters the app");

const rejected = signupOutcome({
  user: null,
  session: null,
  errorMessage: "User already registered",
});
assert(signupNextStep(rejected) === "show-error", "signup error is shown");
assert(!rejected.needsEmailConfirmation, "signup error does not ask for email");

const empty = signupOutcome({
  user: null,
  session: null,
  errorMessage: null,
});
assert(signupNextStep(empty) === "show-error", "missing user and session is an error");

assert(
  explainSignInError({ message: "Email not confirmed", code: "email_not_confirmed" }) ===
    UNCONFIRMED_ACCOUNT_MESSAGE,
  "email_not_confirmed explains the account is unconfirmed",
);
assert(
  explainSignInError({ message: "Email not confirmed" }) === UNCONFIRMED_ACCOUNT_MESSAGE,
  "legacy Email not confirmed message is explained",
);
assert(
  explainSignInError({ message: "Invalid login credentials", code: "invalid_credentials" }) ===
    "Invalid login credentials",
  "other sign-in errors stay specific",
);
assert(explainSignInError(null) == null, "no error stays empty");
assert(
  CHECK_YOUR_EMAIL_MESSAGE.toLowerCase().includes("check your email"),
  "check-email copy names the inbox",
);

const retryable = Object.assign(new Error("{}"), {
  status: 500,
  name: "AuthRetryableFetchError",
});
assert(
  explainSignupError(retryable) === SIGNUPS_CLOSED_MESSAGE,
  "HTTP 500 that stringifies to {} says signups are closed",
);
assert(
  explainSignupError({
    code: "unexpected_failure",
    message: "Database error saving new user",
    status: 500,
  }) === SIGNUPS_CLOSED_MESSAGE,
  "unexpected_failure database error says signups are closed",
);
assert(
  explainSignupError(
    '{"code":"unexpected_failure","message":"Database error saving new user"}',
  ) === SIGNUPS_CLOSED_MESSAGE,
  "raw signup 500 body says signups are closed",
);
assert(explainSignupError("{}") === SIGNUPS_CLOSED_MESSAGE, "bare {} is the closed sentence");
assert(explainSignupError(null) == null, "no signup error stays empty");
assert(
  explainSignupError({ message: "User already registered", status: 422, code: "user_already_exists" }) ===
    "User already registered",
  "other signup errors stay readable strings",
);
const opaque = explainSignupError({ status: 422, message: { detail: true } });
assert(typeof opaque === "string", "a raw signup error object becomes a string");
assert(opaque === "Account was not created. Try again.", "an unreadable signup error has a sentence");
assert(opaque !== "{}" && !String(opaque).includes("[object Object]"), "a raw error object is not dumped");
for (const sample of [
  "{}",
  {},
  { message: "{}" },
  { message: "Database error saving new user" },
  { code: "unexpected_failure" },
  new Error("Password should be at least 6 characters"),
  { message: { foo: 1 } },
]) {
  const text = explainSignupError(sample);
  assert(
    typeof text === "string" && text.length > 0 && text !== "{}" && !text.includes("[object Object]"),
    "signup error mapping never returns a raw object",
  );
}

const closedOutcome = signupOutcome({
  user: null,
  session: null,
  errorMessage: "{}",
});
assert(
  closedOutcome.error === SIGNUPS_CLOSED_MESSAGE,
  "signup outcome maps {} to the closed sentence",
);
assert(signupNextStep(closedOutcome) === "show-error", "closed signup is shown as an error");
assert(typeof closedOutcome.error === "string", "signup outcome error is a string");

assert(isPublicSignupEnabled({}) === false, "public signup defaults off when unset");
assert(isPublicSignupEnabled({ PUBLIC_SIGNUP_ENABLED: "" }) === false, "empty signup flag is off");
assert(isPublicSignupEnabled({ PUBLIC_SIGNUP_ENABLED: "0" }) === false, "0 keeps signup off");
assert(isPublicSignupEnabled({ PUBLIC_SIGNUP_ENABLED: "false" }) === false, "false keeps signup off");
assert(isPublicSignupEnabled({ PUBLIC_SIGNUP_ENABLED: "1" }) === true, "1 turns signup on");
assert(isPublicSignupEnabled({ PUBLIC_SIGNUP_ENABLED: "true" }) === true, "true turns signup on");
assert(SIGNUPS_CLOSED_MESSAGE === "Signups are closed for now.", "closed signup copy is the sentence");

const signupForm = readFileSync("src/components/auth/signup-form.tsx", "utf8");
assert(!signupForm.includes("setTimeout"), "signup no longer redirects on a timer");
assert(signupForm.includes("check-email"), "signup renders a check-email state");
assert(
  signupForm.includes("signupNextStep"),
  "signup uses the confirmation outcome",
);
assert(signupForm.includes("explainSignupError"), "signup form maps errors before rendering");
assert(!signupForm.includes(">{error}<"), "signup form does not render the error value directly");
assert(
  readFileSync("src/hooks/use-auth.tsx", "utf8").includes("errorMessage: explainSignupError(error)"),
  "signup passes the auth error through the mapper, not error.message",
);
assert(
  readFileSync("src/app/signup/page.tsx", "utf8").includes("isPublicSignupEnabled") &&
    readFileSync("src/components/auth/signup-closed.tsx", "utf8").includes(
      "Signups are closed for now",
    ) &&
    !readFileSync("src/components/auth/signup-closed.tsx", "utf8").includes("<form") &&
    !readFileSync("src/components/auth/signup-closed.tsx", "utf8").includes("waitlist"),
  "closed signup is a message and a sign-in link, with no form or waitlist",
);
for (const file of [
  "src/components/layout/public-chrome.tsx",
  "src/components/auth/login-form.tsx",
  "src/components/auth/require-auth.tsx",
  "src/components/settings/account-settings.tsx",
  "src/components/auth/auth-dialog.tsx",
]) {
  assert(
    readFileSync(file, "utf8").includes("usePublicSignupEnabled"),
    `${file} hides signup when the flag is off`,
  );
}
assert(
  readFileSync("src/components/home/marketing-home.tsx", "utf8").includes("isPublicSignupEnabled"),
  "homepage signup CTAs follow the server flag",
);
assert(
  readFileSync(".env.example", "utf8").includes("PUBLIC_SIGNUP_ENABLED"),
  "env example documents the signup flag",
);

const loginForm = readFileSync("src/components/auth/login-form.tsx", "utf8");
assert(
  readFileSync("src/hooks/use-auth.tsx", "utf8").includes("explainSignInError"),
  "login errors go through the unconfirmed-account explanation",
);
assert(loginForm.includes("role=\"alert\""), "login surfaces the sign-in explanation");
assert(
  loginForm.includes("confirmEmailNotice") && loginForm.includes("CHECK_YOUR_EMAIL_MESSAGE"),
  "login explains an unconfirmed account from the check-email handoff",
);

if (failed) {
  console.error(`\n${failed} signup-confirmation assertion(s) failed`);
  process.exit(1);
}
console.log("\nall signup-confirmation assertions passed");
