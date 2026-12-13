"use client";

import { createContext, useContext } from "react";

const PublicSignupContext = createContext(false);

export function PublicSignupProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <PublicSignupContext.Provider value={enabled}>{children}</PublicSignupContext.Provider>
  );
}

/** Server flag from the root layout. Defaults off when the provider is absent. */
export function usePublicSignupEnabled(): boolean {
  return useContext(PublicSignupContext);
}
