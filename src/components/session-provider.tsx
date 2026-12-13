"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";

export type ClientSessionUser = {
  id: string;
  email: string;
  name: string;
};

const SessionContext = createContext<ClientSessionUser | null>(null);

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientSessionUser | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/session", { signal: ac.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { user?: ClientSessionUser | null } | null) => {
        if (!ac.signal.aborted && body !== null) {
          setUser(body.user ?? null);
        }
      })
      .catch(() => {
        // Offline or aborted: keep current state cleanly.
      });
    return () => ac.abort();
  }, [pathname]);

  return <SessionContext.Provider value={user}>{children}</SessionContext.Provider>;
}

export function useSessionUser(): ClientSessionUser | null {
  return useContext(SessionContext);
}
