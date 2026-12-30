"use client";

import Image from "next/image";

import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, type UserCredential } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "@/lib/firebase/client";
import { DRIVE_UPLOAD_ENDPOINT, uploadPrivateDriveFile, type DriveUploadResult } from "@/lib/drive-upload";
import { sendEmailNotification } from "@/lib/drive-notifications";

type Applicant = { fullName: string; dateOfBirth: string; citizen: "yes" | "no"; email: string; password: string; phone: string; address: string; city: string; nextName: string; nextRelationship: string; nextPhone: string };
type RequiredDocument = { key: string; title: string; help: string; required: boolean };
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const depositUrl = process.env.NEXT_PUBLIC_DEPOSIT_PAYMENT_URL;
const citizenDocs: RequiredDocument[] = [
  { key: "identity", title: "South African identity document", help: "Upload a certified copy of your SA ID. Do not enter the ID number into this form.", required: true },
  { key: "licence", title: "Valid motorcycle licence", help: "Upload a clear, certified copy showing the valid motorcycle licence category.", required: true },
  { key: "address", title: "Recent proof of your address", help: "Upload a recent utility bill, bank statement or other accepted proof.", required: true },
  { key: "kinIdentity", title: "Next of kin ID or passport", help: "Upload a certified copy of your next of kin's ID or passport.", required: true },
  { key: "kinAddress", title: "Next of kin proof of address", help: "Upload recent proof of your next of kin's address.", required: true },
];
const nonCitizenDocs: RequiredDocument[] = [
  { key: "passport", title: "Passport", help: "Upload a certified copy of your valid passport and relevant entry or residence permit where applicable.", required: true },
  { key: "licence", title: "Valid motorcycle licence", help: "Upload a clear, certified copy showing a licence valid for use in South Africa.", required: true },
  { key: "address", title: "Recent proof of your address", help: "Upload a recent utility bill, bank statement or other accepted proof.", required: true },
  { key: "kinIdentity", title: "Next of kin ID or passport", help: "Upload a certified copy of your next of kin's ID or passport.", required: true },
  { key: "kinAddress", title: "Next of kin proof of address", help: "Upload recent proof of your next of kin's address.", required: true },
];
const initial: Applicant = { fullName: "", dateOfBirth: "", citizen: "yes", email: "", password: "", phone: "", address: "", city: "", nextName: "", nextRelationship: "", nextPhone: "" };

export default function ApplyPage() {
  const [step, setStep] = useState(0);
  const [applicant, setApplicant] = useState(initial);
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, DriveUploadResult>>({});
  const [accepted, setAccepted] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const steps = ["Requirements", "Personal details", "Contact & account", "Next of kin", "Documents & deposit"];
  const docs = applicant.citizen === "yes" ? citizenDocs : nonCitizenDocs;
  function set<K extends keyof Applicant>(key: K, value: Applicant[K]) { setApplicant(current => ({ ...current, [key]: value })); }
  function phoneE164(value: string) { const trimmed = value.replace(/[\s()-]/g, ""); return trimmed.startsWith("0") ? `+27${trimmed.slice(1)}` : trimmed.startsWith("+") ? trimmed : `+${trimmed}`; }

  async function createAccount() {
    if (!auth || !db) throw new Error("Firebase is not configured.");
    if (applicant.password.length < 8) throw new Error("Use a password with at least 8 characters.");
    let account: UserCredential;
    try { account = await createUserWithEmailAndPassword(auth, applicant.email.trim().toLowerCase(), applicant.password); }
    catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === "auth/email-already-in-use")) throw error;
      account = await signInWithEmailAndPassword(auth, applicant.email.trim().toLowerCase(), applicant.password);
    }
    setAccountCreated(true);
    return account.user;
  }
  function next() {
    setError("");
    if (step === 1 && (!applicant.fullName.trim() || !applicant.dateOfBirth || !applicant.citizen)) return setError("Complete the personal details before continuing.");
    if (step === 2 && (!applicant.email.trim() || !applicant.password || !applicant.phone.trim())) return setError("Enter your email, password and mobile number.");
    if (step === 2 && !accountCreated) return setError("Create your email and password account before continuing.");
    if (step === 3 && (!applicant.nextName.trim() || !applicant.nextPhone.trim() || !applicant.nextRelationship.trim() || !applicant.address.trim() || !applicant.city.trim())) return setError("Complete your address and next of kin details.");
    setStep(value => Math.min(4, value + 1));
  }
  async function accountStep() {
    setBusy(true); setError("");
    try { await createAccount(); setError("Account created. Your mobile number is saved as a contact number; phone verification is currently disabled."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not create the account or send a code."); }
    finally { setBusy(false); }
  }
  async function finish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (!auth?.currentUser || !db) throw new Error("Sign in again to continue your application.");
      if (!accepted) throw new Error("Please confirm the privacy and application declarations.");
      if (!accountCreated) throw new Error("Create your account before submitting the application.");
      const missing = docs.find(item => item.required && !files[item.key]);
      if (missing) throw new Error(`Upload: ${missing.title}.`);
      const uid = auth.currentUser.uid;
      const depositReference = `UPDAZE-${crypto.randomUUID()}`;
      const profileRef = doc(db, "profiles", uid);
      const riderRef = doc(db, "riders", uid);
      const [existingProfile, existingRider] = await Promise.all([getDoc(profileRef), getDoc(riderRef)]);
      if (existingProfile.exists() && existingProfile.data().role !== "rider") throw new Error("This account already has a different workspace role.");
      if (!existingProfile.exists() || !existingRider.exists()) {
        const application = writeBatch(db);
        if (!existingProfile.exists()) application.set(profileRef, { fullName: applicant.fullName.trim(), role: "rider", applicationStatus: "pending_review", createdAt: serverTimestamp() });
        if (!existingRider.exists()) application.set(riderRef, { userId: uid, fullName: applicant.fullName.trim(), email: applicant.email.trim().toLowerCase(), phone: phoneE164(applicant.phone), dateOfBirth: applicant.dateOfBirth, citizenship: applicant.citizen === "yes" ? "south_african" : "non_south_african", residentialAddress: applicant.address.trim(), city: applicant.city.trim(), nextOfKinName: applicant.nextName.trim(), nextOfKinRelationship: applicant.nextRelationship.trim(), nextOfKinPhone: phoneE164(applicant.nextPhone), status: "application_pending", depositStatus: "pending", depositReference, applicationSubmittedAt: serverTimestamp(), privacyAcceptedAt: serverTimestamp(), termsAcceptedAt: serverTimestamp() });
        await application.commit();
      }
      for (const item of docs) {
        const file = files[item.key]; if (!file) continue;
        if (file.size > 10 * 1024 * 1024) throw new Error(`${item.title} exceeds 10 MB.`);
        if (!( ["application/pdf", "image/jpeg", "image/png"].includes(file.type))) throw new Error(`${item.title} must be PDF, JPG or PNG.`);
        if (uploadedDocs[item.key]) continue;
        if ((await getDoc(doc(db, "documents", `${uid}_${item.key}`))).exists()) continue;
        const uploaded = await uploadPrivateDriveFile({ endpoint: DRIVE_UPLOAD_ENDPOINT, token: await auth.currentUser.getIdToken(), ownerUid: uid, documentType: item.key, file });
        await setDoc(doc(db, "documents", `${uid}_${item.key}`), { userUid: uid, createdBy: uid, provider: "google_drive", driveFileId: uploaded.driveFileId, driveUrl: uploaded.driveUrl, name: uploaded.name, documentType: item.key, contentType: uploaded.contentType, size: uploaded.size, createdAt: serverTimestamp() });
        setUploadedDocs(current => ({ ...current, [item.key]: uploaded }));
      }
      let notificationNote = "";
      try { await sendEmailNotification({ token: await auth.currentUser.getIdToken(), event: "application_submitted", entityId: uid }); }
      catch { notificationNote = " The application was saved, but the confirmation email could not be sent."; }
      setStep(5);
      if (notificationNote) setError(notificationNote.trim());
      if (depositUrl) { const target = new URL(depositUrl); target.searchParams.set("amount", "1500.00"); target.searchParams.set("currency", "ZAR"); target.searchParams.set("reference", depositReference); window.location.assign(target.toString()); }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit your application."); }
    finally { setBusy(false); }
  }
  if (!firebaseConfigured) return <main className="auth-shell"><section className="auth-card"><h1>Applications are unavailable</h1><p>Firebase must be configured before rider applications can be accepted.</p></section></main>;
  return <main className="apply-shell"><section className="apply-card"><header className="apply-brand"><a href={`${base}/`} className="apply-logo"><Image src={`${base}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility"/></a><a href={`${base}/login/`}>Already have an account? Sign in</a></header>
    {step < 5 ? <><div className="apply-intro"><span className="eyebrow">RIDER APPLICATION</span><h1>Apply to rent a motorcycle</h1><p>Complete each section. Your application and supporting documents will be checked by Updaze Mobility before approval.</p></div><ol className="apply-steps">{steps.map((label, index) => <li key={label} className={index === step ? "current" : index < step ? "done" : ""}><span>{index + 1}</span>{label}</li>)}</ol>
      {step === 0 && <section className="apply-section"><h2>Requirements before you apply</h2><ul className="requirements"><li>Certified copy of your South African ID, or passport if you are not a South African citizen.</li><li>Certified copy of a valid motorcycle licence.</li><li>Recent proof of your residential address.</li><li>Next of kin details, certified ID or passport copy, and recent proof of address.</li><li>A refundable security deposit of <b>R1 500</b>, payable through our payment gate after submitting your application.</li></ul><p>Documents will be reviewed and verified. Submitting an application does not guarantee rental approval.</p><nav className="policy-links"><a href={`${base}/privacy/`}>Privacy policy & POPIA</a><a href={`${base}/terms/`}>Terms and conditions</a></nav><button className="primary-button" onClick={() => setStep(1)}>Start application</button></section>}
      {step === 1 && <section className="apply-section"><h2>Personal information</h2><div className="apply-grid"><label>Full legal name<input autoComplete="name" value={applicant.fullName} onChange={e => set("fullName", e.target.value)} required /></label><label>Date of birth<input type="date" value={applicant.dateOfBirth} onChange={e => set("dateOfBirth", e.target.value)} required /></label></div><fieldset><legend>Are you a South African citizen?</legend><label className="choice"><input type="radio" name="citizen" checked={applicant.citizen === "yes"} onChange={() => set("citizen", "yes")}/>Yes</label><label className="choice"><input type="radio" name="citizen" checked={applicant.citizen === "no"} onChange={() => set("citizen", "no")}/>No, I am a non-citizen</label></fieldset>{applicant.citizen === "no" && <p className="apply-hint">You will need to provide a certified passport copy and any relevant permit during document upload.</p>}<button className="primary-button" onClick={next}>Continue</button></section>}
      {step === 2 && <section className="apply-section"><h2>Contact details and account</h2><p>Create your sign-in with email and password. Your mobile number is collected for contact; phone verification is currently disabled.</p><div className="apply-grid"><label>Email address<input type="email" autoComplete="email" value={applicant.email} onChange={e => set("email", e.target.value)} required disabled={accountCreated}/></label><label>Password<input type="password" autoComplete="new-password" minLength={8} value={applicant.password} onChange={e => set("password", e.target.value)} required disabled={accountCreated}/></label><label>Mobile number<input type="tel" autoComplete="tel" placeholder="+27 82 123 4567" value={applicant.phone} onChange={e => set("phone", e.target.value)} required /></label></div>{accountCreated && <p className="apply-success">Email and password account created.</p>}<div className="apply-actions"><button className="secondary-button" onClick={() => setStep(1)}>Back</button><button className="primary-button" disabled={busy || !applicant.phone || !applicant.email || !applicant.password || !accountCreated} onClick={next}>{busy ? "Please wait…" : "Continue"}</button>{!accountCreated && <button className="secondary-button" disabled={busy || !applicant.phone || !applicant.email || !applicant.password} onClick={() => void accountStep()}>{busy ? "Creating account…" : "Create account"}</button>}</div></section>}
      {step === 3 && <section className="apply-section"><h2>Residential address and next of kin</h2><div className="apply-grid"><label>Residential address<input autoComplete="street-address" value={applicant.address} onChange={e => set("address", e.target.value)} required /></label><label>City / town<input autoComplete="address-level2" value={applicant.city} onChange={e => set("city", e.target.value)} required /></label><label>Next of kin full name<input value={applicant.nextName} onChange={e => set("nextName", e.target.value)} required /></label><label>Relationship<input value={applicant.nextRelationship} onChange={e => set("nextRelationship", e.target.value)} required /></label><label>Next of kin mobile number<input type="tel" value={applicant.nextPhone} onChange={e => set("nextPhone", e.target.value)} required /></label></div><div className="apply-actions"><button className="secondary-button" onClick={() => setStep(2)}>Back</button><button className="primary-button" onClick={next}>Continue</button></div></section>}
      {step === 4 && <form className="apply-section" onSubmit={finish} aria-busy={busy}>{busy && <div className="upload-progress" role="progressbar" aria-label="Submitting your application and uploading documents"><span/></div>}<h2>Documents and deposit</h2><p>Upload certified or recent documents as described. PDF, JPG and PNG up to 10 MB each.</p><div className="upload-list">{docs.map(item => <label key={item.key}>{item.title}<small>{item.help}</small><input type="file" accept="application/pdf,image/jpeg,image/png" required={item.required} onChange={e => setFiles(current => ({ ...current, [item.key]: e.target.files?.[0] ?? null }))}/></label>)}</div><label className="consent"><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} required/>I confirm the details are accurate and agree to the <a href={`${base}/privacy/`} target="_blank" rel="noreferrer">privacy policy and POPIA notice</a> and <a href={`${base}/terms/`} target="_blank" rel="noreferrer">terms and conditions</a>.</label><div className="deposit-box"><b>Refundable security deposit: R1 500</b><p>After submission, you will continue to the configured payment gate. The deposit is recorded as pending until the payment provider confirms it.</p></div><div className="apply-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => setStep(3)}>Back</button><button type="submit" className="primary-button" disabled={busy || !accepted}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "Submitting application…" : "Submit & continue to payment"}</button></div></form>}
    </> : <section className="apply-section"><h1>Application submitted</h1><p>Your account and application have been created. Your documents are awaiting review. The R1 500 deposit must be confirmed by the payment provider and our team.</p>{!depositUrl && <div className="auth-error">Payment checkout has not been configured yet. Contact Updaze Mobility to complete the refundable deposit.</div>}<a className="primary-button" href={`${base}/`}>Go to rider portal</a></section>}
    {error && <div className="auth-error" role="alert">{error}</div>}
    <footer className="apply-footer"><a href={`${base}/privacy/`}>Privacy policy</a><a href={`${base}/terms/`}>Terms and conditions</a></footer>
  </section></main>;
}
