"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { explainSignInError, explainSignupError, signupOutcome } from "@/lib/auth/confirmation";
import { browserE2eSignedIn } from "@/lib/e2e/browser-signed-in";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { e2eAuthUser } from "@/lib/e2e/session";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { APP_HOME_PATH } from "@/lib/routes";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isConfigured: boolean;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (isE2eTestMode()) {
      setUser(browserE2eSignedIn() ? e2eAuthUser() : null);
      setIsLoading(false);
      return;
    }

    if (!isConfigured) {
      setIsLoading(false);
      return;
    }

    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [isConfigured]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!isConfigured) {
        return { error: "Cloud sync is not configured." };
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      return { error: explainSignInError(error) };
    },
    [isConfigured],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!isConfigured) {
        return {
          error: "Cloud sync is not configured.",
          needsEmailConfirmation: false,
        };
      }

      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${APP_HOME_PATH}`,
        },
      });

      return signupOutcome({
        user: data.user,
        session: data.session,
        errorMessage: explainSignupError(error),
      });
    },
    [isConfigured],
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      if (!isConfigured) {
        return { error: "Cloud sync is not configured." };
      }

      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset`,
      });

      return { error: error?.message ?? null };
    },
    [isConfigured],
  );

  const updatePassword = useCallback(
    async (password: string) => {
      if (!isConfigured) {
        return { error: "Cloud sync is not configured." };
      }

      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      return { error: error?.message ?? null };
    },
    [isConfigured],
  );

  const signOut = useCallback(async () => {
    if (isConfigured) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    setUser(null);
  }, [isConfigured]);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isConfigured,
      signIn,
      signUp,
      requestPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      user,
      isLoading,
      isConfigured,
      signIn,
      signUp,
      requestPasswordReset,
      updatePassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
