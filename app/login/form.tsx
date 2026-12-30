"use client";

import Image from "next/image";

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
      await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${nextPath}`);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String((error as { code: unknown }).code) : "unknown-error";
      const messages: Record<string, string> = {
        "auth/invalid-credential": "Email or password was not accepted. Check the email and password, or finish creating the rider account from the application page.",
        "auth/invalid-login-credentials": "Email or password was not accepted. Check the email and password, or finish creating the rider account from the application page.",
        "auth/user-not-found": "No Firebase account was found for this email. Create your rider account through the application page first.",
        "auth/wrong-password": "The password is incorrect. Check it and try again, or reset the password in Firebase Authentication.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/user-disabled": "This account is disabled. Contact Updaze Mobility for help.",
        "auth/too-many-requests": "Too many sign-in attempts. Wait a few minutes and try again.",
        "auth/operation-not-allowed": "Email and password sign-in is disabled. Enable it in Firebase Console > Authentication > Sign-in method.",
        "auth/unauthorized-domain": "This site is not authorized by Firebase. Add its hostname in Firebase Console > Authentication > Settings > Authorized domains.",
        "auth/invalid-api-key": "The Firebase API key in the deployed site is invalid. Check the GitHub Actions Firebase secrets and redeploy.",
        "auth/network-request-failed": "Firebase could not be reached. Check your connection and try again.",
      };
      setMessage(messages[code] ?? `Sign-in failed (${code}). Check the Firebase Authentication setup and try again.`);
      setBusy(false);
    }
  }

  if (!firebaseConfigured) return <main className="auth-shell"><section className="auth-card"><a className="auth-brand" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`}><Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility"/></a><h1>Firebase setup needed</h1><p>Add the Firebase web app settings to the GitHub Actions environment or local <code>.env.local</code> file.</p><p>See the setup steps in README.md.</p></section></main>;
  return <main className="auth-shell"><form className="auth-card" onSubmit={submit} aria-busy={busy}>{busy && <div className="auth-progress" role="progressbar" aria-label="Signing in"><span/></div>}
    <a className="auth-brand" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`}><Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility"/></a>
    <span className="eyebrow">SECURE WORKSPACE</span><h1>Sign in</h1><p>Use your Updaze Mobility account to continue.</p>
    <label>Email address<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></label>
    <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
    {message && <div className="auth-error" role="alert">{message}</div>}
    <button className="primary-button full" disabled={busy}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "Signing in…" : "Sign in"}</button><p className="apply-link">New rider? <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apply/`}>Apply here</a></p>
  </form></main>;
}
