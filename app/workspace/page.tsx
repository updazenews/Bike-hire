"use client";

import { signOut } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase/client";
import { useAuth } from "../auth-provider";
import Workspace from "../workspace";

export default function WorkspacePage() {
  const { user, role, loading, profileIssue, profileError } = useAuth();
  if (loading) return <main className="auth-shell"><section className="auth-card"><div className="auth-progress" role="progressbar" aria-label="Loading your workspace"><span/></div><p>Loading secure workspace…</p></section></main>;
  if (!user) return <main className="auth-shell"><section className="auth-card"><h1>{firebaseConfigured ? "Sign in required" : "Firebase setup needed"}</h1><p>{firebaseConfigured ? "Sign in to access the Updaze Mobility workspace." : "Configure Firebase settings to enable authentication."}</p><a className="primary-button" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/login/`}>Go to sign in</a><p><a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apply/`}>New rider? Apply here</a></p></section></main>;
  if (!role) return <main className="auth-shell"><section className="auth-card"><h1>{profileIssue === "missing" ? "Firestore profile not found" : profileIssue === "invalid" ? "Firestore role is invalid" : "Could not read your Firestore profile"}</h1><p>{profileIssue === "missing" ? "A partner administrator must create this profile document." : profileIssue === "invalid" ? "The role must be partner_admin, partner_finance, or rider." : "Check the selected Firebase project and the published Firestore rules."}</p>{profileError && <p>Firebase error code: <code>{profileError}</code></p>}<label>Your Firebase UID<input readOnly value={user.uid} onFocus={event => event.currentTarget.select()} /></label><button className="secondary-button" onClick={() => { if (auth) void signOut(auth).then(() => window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`)); }}>Sign out</button></section></main>;
  return <Workspace />;
}
