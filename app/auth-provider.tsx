"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";
import { auth, db, firebaseConfigured } from "@/lib/firebase/client";

type AppRole = "super_admin" | "partner_admin" | "partner_finance" | "rider" | "staff";
type AuthState = { user: User | null; role: AppRole | null; profileName: string | null; profileTitle: string | null; permissions: string[]; loading: boolean; profileIssue: "missing" | "invalid" | "unavailable" | null; profileError: string | null };
const emptyAuthState: AuthState = { user: null, role: null, profileName: null, profileTitle: null, permissions: [], loading: true, profileIssue: null, profileError: null };
const AuthContext = createContext<AuthState>(emptyAuthState);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(emptyAuthState);
  useEffect(() => {
    if (!auth || !db) { setState({ ...emptyAuthState, loading: false }); return; }
    return onAuthStateChanged(auth, async user => {
      if (!user) { setState({ ...emptyAuthState, loading: false }); return; }
      try {
        const profile = await getDoc(doc(db!, "profiles", user.uid));
        if (!profile.exists()) { setState({ user, role: null, profileName: null, profileTitle: null, permissions: [], loading: false, profileIssue: "missing", profileError: null }); return; }
        const data = profile.data();
        const candidate: unknown = data.role;
        const name = typeof data.fullName === "string" ? data.fullName : null;
        const title = typeof data.jobTitle === "string" ? data.jobTitle : null;
        const permissions = Array.isArray(data.permissions) ? data.permissions.filter((permission): permission is string => typeof permission === "string") : [];
        const role = candidate === "super_admin" || candidate === "partner_admin" || candidate === "partner_finance" || candidate === "rider" || candidate === "staff" ? candidate as AppRole : null;
        setState({ user, role, profileName: name, profileTitle: title, permissions, loading: false, profileIssue: role ? null : "invalid", profileError: null });
      } catch (error) {
        const profileError = error && typeof error === "object" && "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown-error";
        setState({ user, role: null, profileName: null, profileTitle: null, permissions: [], loading: false, profileIssue: "unavailable", profileError });
      }
    });
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
export { firebaseConfigured };
