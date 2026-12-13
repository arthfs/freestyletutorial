"use client";

import { useSession } from "next-auth/react";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dataRequest } from "./lib/data-client";
import type { Profile } from "./lib/data-types";

type UserContextType = {
  user: Profile | null;
  setUser: (user: Profile | null) => void;
  loading: boolean;
};

const UserContext = createContext<UserContextType>({
  user: null,
  setUser: () => {},
  loading: true,
});

export default function ContextProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [user, setUserState] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const revision = useRef(0);
  const pathname = usePathname();
  const userId = session?.user?.id;
  const setUser = useCallback((value: Profile | null) => {
    revision.current++;
    setUserState((current) =>
      JSON.stringify(current) === JSON.stringify(value) ? current : value
    );
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    let active = true;
    let inFlight = false;
    setUser(null);
    setError(false);
    setRefreshError(false);
    if (status !== "authenticated" || !userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const fetchProfile = async (initial: boolean) => {
      if (inFlight) return;
      inFlight = true;
      const currentRevision = revision.current;
      try {
        const { profile } = await dataRequest<{ profile: Profile }>(initial ? "profile" : "profile-read");
        if (active && currentRevision === revision.current) setUser(profile);
        if (active) setRefreshError(false);
      } catch (cause) {
        console.error("Failed to load user profile:", cause);
        if (active) {
          if (initial) setError(true);
          else setRefreshError(true);
        }
      } finally {
        inFlight = false;
        if (active && initial) setLoading(false);
      }
    };
    void fetchProfile(true);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void fetchProfile(false);
    }, 15_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [status, userId, setUser]);

  const publicTutorial = pathname.startsWith("/tutorials/");
  if (publicTutorial) {
    return <UserContext.Provider value={{ user, setUser, loading }}>{children}</UserContext.Provider>;
  }
  if (status === "loading") return <div>loading</div>;
  if (pathname === "/login") {
    return <UserContext.Provider value={{ user, setUser, loading }}>
      {refreshError && <div>Unable to refresh your profile. Please check your connection.</div>}
      {children}
    </UserContext.Provider>;
  }
  if (status !== "authenticated") {
    return <div style={{ height: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center" }}>
      <Link href="/login" className="text-blue-600 underline hover:text-blue-800">Please sign in to view this content.</Link>
    </div>;
  }
  if (loading) return <div>loading</div>;
  if (error || !user) return <div>Unable to load your profile. Please refresh and try again.</div>;
  return <UserContext.Provider value={{ user, setUser, loading }}>{children}</UserContext.Provider>;
}

// eslint-disable-next-line react-hooks/rules-of-hooks
export const getcontext = () => useContext(UserContext);
