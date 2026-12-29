"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";
import { auth, db, firebaseConfigured } from "@/lib/firebase/client";

type AppRole = "partner_admin" | "partner_finance" | "rider";
type AuthState = { user: User | null; role: AppRole | null; profileName: string | null; loading: boolean; profileIssue: "missing" | "invalid" | "unavailable" | null; profileError: string | null };
const AuthContext = createContext<AuthState>({ user: null, role: null, profileName: null, loading: true, profileIssue: null, profileError: null });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, role: null, profileName: null, loading: true, profileIssue: null, profileError: null });
  useEffect(() => {
    if (!auth || !db) { setState({ user: null, role: null, profileName: null, loading: false, profileIssue: null, profileError: null }); return; }
    return onAuthStateChanged(auth, async user => {
      if (!user) { setState({ user: null, role: null, profileName: null, loading: false, profileIssue: null, profileError: null }); return; }
      try {
        const profile = await getDoc(doc(db!, "profiles", user.uid));
        if (!profile.exists()) { setState({ user, role: null, profileName: null, loading: false, profileIssue: "missing", profileError: null }); return; }
        const candidate: unknown = profile.data().role;
        const name = typeof profile.data().fullName === "string" ? profile.data().fullName : null;
        const role = candidate === "partner_admin" || candidate === "partner_finance" || candidate === "rider" ? candidate as AppRole : null;
        setState({ user, role, profileName: name, loading: false, profileIssue: role ? null : "invalid", profileError: null });
      } catch (error) {
        const profileError = error && typeof error === "object" && "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown-error";
        setState({ user, role: null, profileName: null, loading: false, profileIssue: "unavailable", profileError });
      }
    });
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
export { firebaseConfigured };
