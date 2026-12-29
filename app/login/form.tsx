"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, firebaseConfigured } from "@/lib/firebase/client";

export default function LoginForm({ nextPath, error }: { nextPath: string; error?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState(error ? "Sign in failed. Check your details and try again." : "");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (!auth) throw new Error("Firebase is not configured.");
      await signInWithEmailAndPassword(auth, email, password);
      window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${nextPath}`);
    } catch {
      setMessage("Unable to sign in. Check your details or Firebase configuration.");
      setBusy(false);
    }
  }

  if (!firebaseConfigured) return <main className="auth-shell"><section className="auth-card"><div className="brand auth-brand"><div className="brand-mark">U</div><div><b>updaze<span>.</span></b><small>MOBILITY</small></div></div><h1>Firebase setup needed</h1><p>Add the Firebase web app settings to the GitHub Actions environment or local <code>.env.local</code> file.</p><p>See the setup steps in README.md.</p></section></main>;
  return <main className="auth-shell"><form className="auth-card" onSubmit={submit}>
    <div className="brand auth-brand"><div className="brand-mark">U</div><div><b>updaze<span>.</span></b><small>MOBILITY</small></div></div>
    <span className="eyebrow">SECURE WORKSPACE</span><h1>Sign in</h1><p>Use your Updaze Mobility account to continue.</p>
    <label>Email address<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></label>
    <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
    {message && <div className="auth-error" role="alert">{message}</div>}
    <button className="primary-button full" disabled={busy}>{busy ? "Signing inâ€¦" : "Sign in"}</button><p className="apply-link">New rider? <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apply/`}>Apply here</a></p>
  </form></main>;
}
