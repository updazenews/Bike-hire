"use client";

import Image from "next/image";

import { useEffect, useState, type FormEvent } from "react";
import { addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type DocumentData, type Query } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import { Activity, ArrowDownRight, ArrowUpRight, Bike, CalendarDays, CircleDollarSign, FileText, Gauge, LayoutDashboard, LogOut, Plus, Settings, Users, Wallet, Wrench, Menu, X, Download, Pencil, Trash2 } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth, db, storage } from "@/lib/firebase/client";
import { useAuth } from "./auth-provider";
import { DRIVE_UPLOAD_ENDPOINT, uploadPrivateDriveFile } from "@/lib/drive-upload";
import { sendEmailNotification } from "@/lib/drive-notifications";
import { DEFAULT_WEEKLY_RENTAL, distributableProfit, fundingRepaymentSchedule, monthlyFundingRepayment, reimbursableAcquisitionAmount, zar } from "@/lib/finance";

type Role = "partner_admin" | "partner_finance" | "rider";
type Tab = "Overview" | "Motorcycles" | "Riders" | "Rentals" | "Payments" | "Expenses" | "Funding repayment" | "Profit & distributions" | "Maintenance" | "Documents" | "Reports" | "Settings";
type Row = { id: string; [key: string]: unknown };
type Field = { name: string; label: string; type?: "text" | "number" | "date" | "email" | "select" | "file"; required?: boolean; options?: string[]; choices?: { value: string; label: string }[]; min?: number };
type CollectionName = "motorcycles" | "riders" | "rentals" | "transactions" | "fundingAgreements" | "fundingRepayments" | "maintenanceRecords" | "documents";

const nav: { label: Tab; icon: typeof Bike }[] = [
  { label: "Overview", icon: LayoutDashboard }, { label: "Motorcycles", icon: Bike }, { label: "Riders", icon: Users },
  { label: "Rentals", icon: CalendarDays }, { label: "Payments", icon: Wallet }, { label: "Expenses", icon: ArrowDownRight },
  { label: "Funding repayment", icon: CircleDollarSign }, { label: "Profit & distributions", icon: Activity },
  { label: "Maintenance", icon: Wrench }, { label: "Documents", icon: FileText }, { label: "Reports", icon: Gauge }, { label: "Settings", icon: Settings },
];
const specs: Partial<Record<Tab, { collection: CollectionName; title: string; fields: Field[]; columns: string[] }>> = {
  Motorcycles: { collection: "motorcycles", title: "Motorcycle", fields: [{ name: "fleetCode", label: "Fleet code", required: true }, { name: "make", label: "Make", required: true }, { name: "model", label: "Model", required: true }, { name: "registrationNumber", label: "Registration" }, { name: "vin", label: "VIN" }, { name: "engineCc", label: "Engine CC", type: "number" }, { name: "purchasePrice", label: "Purchase price (ZAR)", type: "number", min: 0 }, { name: "purchaseDate", label: "Purchase date", type: "date" }, { name: "currentMileage", label: "Mileage", type: "number", min: 0 }, { name: "insuranceExpiry", label: "Insurance expiry", type: "date" }, { name: "status", label: "Status", type: "select", options: ["available", "rented", "maintenance", "reserved", "retired"], required: true }], columns: ["fleetCode", "make", "model", "registrationNumber", "status"] },
  Riders: { collection: "riders", title: "Rider", fields: [{ name: "fullName", label: "Full name", required: true }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" }, { name: "licenceCategory", label: "Licence category" }, { name: "licenceExpiry", label: "Licence expiry", type: "date" }, { name: "deliveryPlatform", label: "Delivery platform" }, { name: "status", label: "Status", type: "select", options: ["application_pending", "approved", "active", "suspended", "terminated"], required: true }], columns: ["fullName", "phone", "email", "status"] },
  Rentals: { collection: "rentals", title: "Rental", fields: [{ name: "motorcycleId", label: "Motorcycle", type: "select", required: true }, { name: "riderId", label: "Rider", type: "select", required: true }, { name: "startDate", label: "Start date", type: "date", required: true }, { name: "endDate", label: "End date", type: "date" }, { name: "weeklyRate", label: "Weekly rate (ZAR)", type: "number", min: 1, required: true }, { name: "status", label: "Status", type: "select", options: ["pending_acceptance", "active", "completed", "cancelled"], required: true }], columns: ["motorcycleLabel", "riderLabel", "startDate", "endDate", "weeklyRate", "status", "agreementStatus"] },
  Maintenance: { collection: "maintenanceRecords", title: "Maintenance record", fields: [{ name: "motorcycleId", label: "Motorcycle", type: "select", required: true }, { name: "description", label: "Work or issue", required: true }, { name: "reportedDate", label: "Reported date", type: "date", required: true }, { name: "dueDate", label: "Due date", type: "date" }, { name: "cost", label: "Cost (ZAR)", type: "number", min: 0 }, { name: "status", label: "Status", type: "select", options: ["open", "in_progress", "completed"], required: true }], columns: ["motorcycleLabel", "description", "reportedDate", "dueDate", "cost", "status"] },
};
const labelMap: Record<string, string> = { available: "Available", rented: "Rented", maintenance: "Maintenance", reserved: "Reserved", retired: "Retired", application_pending: "Application pending", approved: "Approved", active: "Active", suspended: "Suspended", terminated: "Terminated", completed: "Completed", cancelled: "Cancelled", open: "Open", in_progress: "In progress", confirmed: "Confirmed", pending: "Pending confirmation", rejected: "Rejected", scheduled: "Scheduled", late: "Late", paid: "Paid", skipped: "Skipped", registration: "Registration document", insurance: "Insurance", proof_of_ownership: "Proof of ownership", purchase_invoice: "Purchase invoice", roadworthy: "Roadworthy certificate", other_vehicle: "Other motorcycle document", pending_acceptance: "Awaiting rider acceptance", accepted: "Accepted", declined: "Declined" };
const cash = (v: unknown) => zar(typeof v === "number" ? v : 0);
const dateText = (v: unknown) => v instanceof Timestamp ? v.toDate().toLocaleDateString("en-ZA") : typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : typeof v === "string" ? v : "ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â";
const text = (v: unknown) => typeof v === "string" ? v : "ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â";

function dueDateForMonth(start: string, monthOffset: number) {
  const [year, month, day] = start.split("-").map(Number);
  const targetMonth = month - 1 + monthOffset;
  const targetYear = year + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}
function createRentalAgreement({ reference, riderName, bike, startDate, endDate, weeklyRate }: { reference: string; riderName: string; bike: Row; startDate: string; endDate: string; weeklyRate: number }) {
  const saDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : value;
  const bikeName = motorcycleLabelForForm(bike);
  return `UPDAZE MOBILITY\nMOTORCYCLE RENTAL AGREEMENT\n\nAgreement reference: ${reference}\nVersion: 1.0\n\nPARTIES\nRental provider: Updaze Mobility\nRider: ${riderName}\nMotorcycle: ${bikeName}\n\nRENTAL SCHEDULE\nStart date: ${saDate(startDate)}\nEnd date: ${endDate ? saDate(endDate) : "Open-ended, until ended under the rental terms"}\nWeekly rental amount: ${zar(weeklyRate)}\nRefundable security deposit: R1 500, subject to receipt confirmation and the applicable return inspection\n\nTERMS\n1. The rider may use the motorcycle only while holding a valid licence for it and must comply with applicable road and safety laws.\n2. The rider must take reasonable care of the motorcycle, promptly report accidents, damage, theft or mechanical issues, and not lend, sublet or transfer it without written approval.\n3. The rider is responsible for the weekly rental amount shown above. A payment claim or proof of payment is not treated as received until Updaze Mobility confirms receipt.\n4. The motorcycle must be returned when the rental ends, with its supplied accessories and in the condition recorded at handover, subject to fair wear and tear.\n5. Any deposit deductions, damage responsibility, maintenance allocation, late-payment action, cancellation and dispute terms are governed by the full rental terms supplied by Updaze Mobility. No amount not shown in those terms is created by this summary.\n6. This agreement becomes active only after the rider accepts it in the portal and Updaze Mobility records the acceptance.\n\nELECTRONIC ACCEPTANCE\nThe rider's typed name, authenticated account, acceptance timestamp and this agreement version are recorded when accepted in the portal.\n`;
}

function Metric({ title, value, note, icon: Icon }: { title: string; value: string; note: string; icon: typeof Bike }) {
  return <article className="metric-card"><div className="metric-top"><span>{title}</span><span className="metric-icon blue"><Icon size={18}/></span></div><strong>{value}</strong><small>{note}</small></article>;
}

export default function Workspace() {
  const { user, role, profileName } = useAuth();
  const [tab, setTab] = useState<Tab>("Overview");
  const [mobile, setMobile] = useState(false);
  const [rows, setRows] = useState<Record<CollectionName, Row[]>>({ motorcycles: [], riders: [], rentals: [], transactions: [], fundingAgreements: [], fundingRepayments: [], maintenanceRecords: [], documents: [] });
  const [settings, setSettings] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [selectedRider, setSelectedRider] = useState<Row | null>(null);
  const [selectedBike, setSelectedBike] = useState<Row | null>(null);
  const [agreementToReview, setAgreementToReview] = useState<Row | null>(null);
  const [signatureName, setSignatureName] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const firestore = db;
    if (!firestore || !user || !role) return;
    const stops: (() => void)[] = [];
    const listen = (name: CollectionName, source: Query<DocumentData>) => stops.push(onSnapshot(source, snap => setRows(current => ({ ...current, [name]: snap.docs.map(d => ({ id: d.id, ...d.data() })) })), e => setError(`${name}: ${e.code}`)));
    if (role === "rider") {
      listen("riders", query(collection(firestore, "riders"), where("userId", "==", user.uid)));
      listen("rentals", query(collection(firestore, "rentals"), where("riderUid", "==", user.uid)));
      listen("transactions", query(collection(firestore, "transactions"), where("riderUid", "==", user.uid)));
      listen("documents", query(collection(firestore, "documents"), where("userUid", "==", user.uid)));
    } else {
      const names: CollectionName[] = ["motorcycles", "rentals", "transactions", "fundingAgreements", "fundingRepayments", "maintenanceRecords", ...(role === "partner_admin" ? ["riders", "documents"] as CollectionName[] : [])];
      names.forEach(name => listen(name, collection(firestore, name)));
    }
    if (role !== "rider") stops.push(onSnapshot(doc(firestore, "businessSettings", "default"), snap => setSettings(snap.exists() ? { id: snap.id, ...snap.data() } : null), e => setError(`businessSettings: ${e.code}`)));
    return () => stops.forEach(stop => stop());
  }, [user?.uid, role]);

  if (!user || !role || !db) return null;
  const firestore = db;
  const fileStorage = storage;
  const currentUser = user;
  const isAdmin = role === "partner_admin";
  const visibleNav = role === "rider" ? nav.filter(n => ["Overview", "Rentals", "Payments", "Documents"].includes(n.label)) : role === "partner_finance" ? nav.filter(n => !["Documents", "Riders"].includes(n.label)) : nav;
  const transactions = rows.transactions;
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit" }).format(new Date());
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const inCurrentMonth = (value: unknown) => value instanceof Timestamp && new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit" }).format(value.toDate()) === month;
  const income = transactions.filter(r => r.kind === "income" && r.status === "confirmed" && inCurrentMonth(r.confirmedAt)).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const expenses = transactions.filter(r => r.kind === "expense" && r.status === "confirmed" && inCurrentMonth(r.confirmedAt)).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const scheduled = rows.fundingRepayments.filter(r => typeof r.dueDate === "string" && ((r.dueDate.startsWith(month) && ["scheduled", "late", "paid"].includes(String(r.status))) || (r.dueDate < today && ["scheduled", "late"].includes(String(r.status))))).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const reserve = Number(settings?.monthlyReserve ?? 0);
  const profit = distributableProfit({ rentalIncomeReceived: income, operatingExpenses: expenses, scheduledFundingRepayment: scheduled, businessReserves: reserve, partnerOneShare: Number(settings?.partnerOneShare ?? 50), partnerTwoShare: Number(settings?.partnerTwoShare ?? 50) });
  const fundingTotal = rows.fundingAgreements.reduce((s, r) => s + (Number(r.purchasePrice) || 0) + (Number(r.approvedAcquisitionCosts) || 0), 0);
  const fundingPaid = rows.fundingRepayments.filter(r => r.status === "paid").reduce((s, r) => s + (Number(r.amount) || 0), 0);

  async function log(action: string, entity: string, id: string) {
    if (role === "rider") return;
    try { await addDoc(collection(firestore, "auditLogs"), { actorUid: currentUser.uid, action, entity, entityId: id, createdAt: serverTimestamp() }); }
    catch { setError("The change saved, but its audit event could not be written."); }
  }
  async function saveGeneric(event: FormEvent<HTMLFormElement>, spec: NonNullable<typeof specs[Tab]>) {
    event.preventDefault(); setBusy(true); setError("");
    const f = new FormData(event.currentTarget); const data: Record<string, unknown> = {};
    try {
      spec.fields.forEach(field => { const v = String(f.get(field.name) ?? "").trim(); if (v || field.required) { const parsed = field.type === "number" ? Number(v) : v; if (field.type === "number" && (!Number.isFinite(parsed) || (field.min !== undefined && Number(parsed) < field.min))) throw new Error(`${field.label} is invalid.`); data[field.name] = parsed; } });
      const target = editing ? doc(firestore, spec.collection, editing.id) : doc(collection(firestore, spec.collection));
      if (spec.collection === "rentals") {
        const motorcycleId = String(data.motorcycleId ?? editing?.motorcycleId ?? "");
        const riderId = String(data.riderId ?? editing?.riderId ?? "");
        const motorcycle = rows.motorcycles.find(row => row.id === motorcycleId);
        const rider = rows.riders.find(row => row.id === riderId);
        if (!motorcycle || !rider) throw new Error("Select an existing motorcycle and rider.");
        const riderUid = typeof rider.userId === "string" ? rider.userId : "";
        if (!riderUid) throw new Error("Add this riderâ€™s Firebase account UID to their rider profile before creating a rental.");
        data.riderUid = riderUid;
        const newStatus = String(data.status ?? editing?.status ?? "pending_acceptance");
        if (newStatus === "active") throw new Error("A rental becomes active only after the rider accepts its agreement in the portal.");
        if (editing?.status === "active" && !["completed", "cancelled"].includes(newStatus)) throw new Error("An active rental cannot be edited. Complete or cancel it, then create a new agreement for changes.");
        if (newStatus === "pending_acceptance" && rider.status !== "approved" && rider.status !== "active") throw new Error("Rider must be approved before a rental agreement can be issued.");
        const startDate = String(data.startDate ?? editing?.startDate ?? "");
        const endDate = String(data.endDate ?? editing?.endDate ?? "");
        if (endDate && endDate < startDate) throw new Error("Rental end date must be on or after its start date.");
        const rentalData: Record<string, unknown> = { ...data, riderUid, updatedAt: serverTimestamp() };
        if (newStatus === "pending_acceptance") {
          const agreementReference = String(editing?.agreementReference ?? `UPD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
          rentalData.agreementStatus = "pending";
          rentalData.agreementVersion = "1.0";
          rentalData.agreementReference = agreementReference;
          rentalData.agreementText = createRentalAgreement({ reference: agreementReference, riderName: text(rider.fullName), bike: motorcycle, startDate, endDate, weeklyRate: Number(data.weeklyRate ?? editing?.weeklyRate ?? settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL) });
          rentalData.motorcycleLabelSnapshot = motorcycleLabelForForm(motorcycle);
          rentalData.agreementGeneratedAt = serverTimestamp();
          rentalData.agreementAcceptedAt = deleteField();
          rentalData.acceptedByUid = deleteField();
          rentalData.signedName = deleteField();
        } else if (newStatus === "cancelled") {
          rentalData.agreementStatus = editing?.agreementStatus === "accepted" ? "accepted" : "declined";
        }
        const motorcycleRef = doc(firestore, "motorcycles", motorcycleId);
        const previousRef = editing && typeof editing.motorcycleId === "string" && editing.motorcycleId !== motorcycleId ? doc(firestore, "motorcycles", editing.motorcycleId) : null;
        await runTransaction(firestore, async transaction => {
          const liveMotorcycle = await transaction.get(motorcycleRef);
          const previousMotorcycle = previousRef ? await transaction.get(previousRef) : null;
          if (!liveMotorcycle.exists()) throw new Error("Motorcycle no longer exists.");
          const liveStatus = liveMotorcycle.data().status;
          const sameReservation = editing && editing.motorcycleId === motorcycleId && liveMotorcycle.data().reservedRentalId === editing.id;
          if (newStatus === "pending_acceptance" && liveStatus !== "available" && !sameReservation) throw new Error("Motorcycle is no longer available.");
          if (newStatus === "cancelled" && !sameReservation && liveStatus !== "available") throw new Error("The motorcycle is no longer available to release for this rental.");
          if (editing) transaction.update(target, rentalData); else transaction.set(target, { ...rentalData, createdBy: currentUser.uid, createdAt: serverTimestamp() });
          if (newStatus === "pending_acceptance") transaction.update(motorcycleRef, { status: "reserved", reservedForUid: riderUid, reservedRentalId: target.id, updatedAt: serverTimestamp() });
          else if (newStatus === "completed" || newStatus === "cancelled") transaction.update(motorcycleRef, { status: "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), updatedAt: serverTimestamp() });
          if (previousRef && previousMotorcycle?.exists()) transaction.update(previousRef, { status: "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), updatedAt: serverTimestamp() });
        });
      } else if (spec.collection === "motorcycles") {
        const occupiedRental = rows.rentals.find(r => r.motorcycleId === target.id && ["active", "pending_acceptance"].includes(String(r.status)));
        if (occupiedRental && data.status !== editing?.status) throw new Error("A pending or active rental controls this motorcycle's availability.");
        if (!occupiedRental && ["rented", "reserved"].includes(String(data.status))) throw new Error("Use a rental agreement to reserve or rent a motorcycle.");
        if (editing) await updateDoc(target, { ...data, updatedAt: serverTimestamp() });
        else await setDoc(target, { ...data, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      } else if (editing) await updateDoc(target, { ...data, updatedAt: serverTimestamp() });
      else await setDoc(target, { ...data, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      let notificationNote = "";
      if (spec.collection === "rentals" && String(data.status ?? editing?.status ?? "pending_acceptance") === "pending_acceptance") {
        try { await sendEmailNotification({ token: await currentUser.getIdToken(), event: "rental_agreement_created", entityId: target.id }); }
        catch { notificationNote = " Agreement saved, but the rider email could not be sent."; }
      }
      await log(editing ? "update" : "create", spec.collection, target.id); setFormOpen(false); setEditing(null); setToast(`${spec.title} saved.${notificationNote}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save record."); } finally { setBusy(false); }
  }
  async function remove(name: CollectionName, row: Row) {
    if (!isAdmin || !confirm("Delete this record? This cannot be undone.")) return;
    setBusy(true);
    try {
      if (name === "motorcycles" && rows.rentals.some(r => r.motorcycleId === row.id && ["active", "pending_acceptance"].includes(String(r.status)))) throw new Error("End the active rental before deleting this motorcycle.");
      if (name === "riders" && rows.rentals.some(r => r.riderId === row.id && ["active", "pending_acceptance"].includes(String(r.status)))) throw new Error("Complete the active rental before deleting this rider.");
      await deleteDoc(doc(firestore, name, row.id)); await log("delete", name, row.id); setToast("Record deleted.");
    }
    catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
    finally { setBusy(false); }
  }
  async function saveTransaction(event: FormEvent<HTMLFormElement>, kind: "income" | "expense") {
    event.preventDefault(); setBusy(true); const f = new FormData(event.currentTarget);
    const amount = Number(f.get("amount")); const description = String(f.get("description") ?? "").trim();
    try {
      if (!(amount > 0) || !Number.isFinite(amount) || !description) throw new Error("Enter a description and positive amount.");
      const created = await addDoc(collection(firestore, "transactions"), { reference: `${kind === "income" ? "PAY" : "EXP"}-${crypto.randomUUID()}`, kind, category: String(f.get("category") || (kind === "income" ? "Rental income" : "Operating expense")), description, amount, status: "pending", ...(role === "rider" ? { riderUid: currentUser.uid } : {}), createdBy: currentUser.uid, createdAt: serverTimestamp() });
      await log("capture", "transactions", created.id);
      setToast("Saved as pending until an administrator confirms it."); setFormOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save transaction."); } finally { setBusy(false); }
  }
  async function decide(row: Row, status: "confirmed" | "rejected") {
    if (!isAdmin) return; setBusy(true);
    try { await updateDoc(doc(firestore, "transactions", row.id), { status, confirmedBy: currentUser.uid, confirmedAt: Timestamp.now() }); await log(status, "transactions", row.id); setToast(status === "confirmed" ? "Receipt confirmed." : "Transaction rejected."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update transaction."); } finally { setBusy(false); }
  }
  async function createFunding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isAdmin) return; setBusy(true); const f = new FormData(event.currentTarget);
    const price = Number(f.get("purchasePrice")); const costs = Number(f.get("approvedAcquisitionCosts") || 0); const excluded = Number(f.get("excludedPersonalCosts") || 0); const start = String(f.get("commencementDate"));
    try {
      if (price < 0 || costs < 0 || excluded < 0 || !start) throw new Error("Enter valid amounts and date.");
      const total = reimbursableAcquisitionAmount(price, costs); if (total <= 0) throw new Error("Reimbursable funding must be greater than zero."); const agreement = doc(collection(firestore, "fundingAgreements")); const batch = writeBatch(firestore);
      batch.set(agreement, { funderName: String(f.get("funderName")), purchasePrice: price, approvedAcquisitionCosts: costs, excludedPersonalCosts: excluded, reimbursableAmount: total, commencementDate: start, termMonths: 12, monthlyAmount: monthlyFundingRepayment(total), createdBy: currentUser.uid, createdAt: serverTimestamp() });
      fundingRepaymentSchedule(total).forEach((amount, i) => batch.set(doc(collection(firestore, "fundingRepayments")), { agreementId: agreement.id, dueDate: dueDateForMonth(start, i + 1), amount, status: "scheduled", createdAt: serverTimestamp() }));
      await batch.commit(); await log("create_schedule", "fundingAgreements", agreement.id); setFormOpen(false); setToast("Agreement and 12 repayments scheduled.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create schedule."); } finally { setBusy(false); }
  }
  async function setRepayment(row: Row, status: "paid" | "late" | "skipped") {
    if (!isAdmin) return;
    setBusy(true);
    try { await updateDoc(doc(firestore, "fundingRepayments", row.id), { status, ...(status === "paid" ? { paidAt: new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()) } : {}) }); await log(status, "fundingRepayments", row.id); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update repayment."); }
    finally { setBusy(false); }
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isAdmin) return; setBusy(true); const f = new FormData(event.currentTarget);
    const weeklyRentalRate = Number(f.get("weeklyRentalRate")); const partnerOneShare = Number(f.get("partnerOneShare")); const partnerTwoShare = Number(f.get("partnerTwoShare")); const monthlyReserve = Number(f.get("monthlyReserve"));
    try {
      if (weeklyRentalRate <= 0 || monthlyReserve < 0 || partnerOneShare < 0 || partnerTwoShare < 0 || partnerOneShare + partnerTwoShare !== 100) throw new Error("Shares must total 100%; rate and reserve must be valid.");
      await setDoc(doc(firestore, "businessSettings", "default"), { weeklyRentalRate, partnerOneShare, partnerTwoShare, monthlyReserve, updatedBy: currentUser.uid, updatedAt: serverTimestamp() }); await log("update", "businessSettings", "default"); setToast("Settings saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save settings."); } finally { setBusy(false); }
  }
  async function uploadDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); const f = new FormData(event.currentTarget); const file = f.get("file"); const ownerUid = String(f.get("userUid") || currentUser.uid);
    try {
      if (!(file instanceof File) || file.size === 0) throw new Error("Choose a file.");
      if (file.size > 10 * 1024 * 1024 || !new Set(["application/pdf", "image/jpeg", "image/png"]).has(file.type)) throw new Error("Use a PDF, JPG, or PNG up to 10 MB.");
      const uploaded = await uploadPrivateDriveFile({ endpoint: DRIVE_UPLOAD_ENDPOINT, token: await currentUser.getIdToken(), ownerUid, documentType: "other", file });
      const metadata = await addDoc(collection(firestore, "documents"), { userUid: ownerUid, provider: "google_drive", driveFileId: uploaded.driveFileId, driveUrl: uploaded.driveUrl, name: uploaded.name, contentType: uploaded.contentType, size: uploaded.size, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      await log("upload", "documents", metadata.id);
      setFormOpen(false); setToast("Document uploaded.");
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); } finally { setBusy(false); }
  }
  async function uploadBikeDocument(event: FormEvent<HTMLFormElement>, bike: Row) {
    event.preventDefault(); if (!isAdmin) return;
    setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    const documentType = String(form.get("documentType") || "registration");
    try {
      if (!(file instanceof File) || file.size === 0) throw new Error("Choose a bike document.");
      if (file.size > 10 * 1024 * 1024 || !new Set(["application/pdf", "image/jpeg", "image/png"]).has(file.type)) throw new Error("Use a PDF, JPG or PNG up to 10 MB.");
      const uploaded = await uploadPrivateDriveFile({ endpoint: DRIVE_UPLOAD_ENDPOINT, token: await currentUser.getIdToken(), ownerUid: bike.id, ownerType: "motorcycle", documentType, file });
      const metadata = await addDoc(collection(firestore, "documents"), { motorcycleId: bike.id, provider: "google_drive", driveFileId: uploaded.driveFileId, driveUrl: uploaded.driveUrl, name: uploaded.name, documentType, contentType: uploaded.contentType, size: uploaded.size, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      await log("upload", "documents", metadata.id);
      setToast("Motorcycle document uploaded.");
    } catch (e) { setError(e instanceof Error ? e.message : "Motorcycle document upload failed."); }
    finally { setBusy(false); }
  }
  async function respondToRentalAgreement(rental: Row, accepted: boolean) {
    if (role !== "rider") return;
    const signedName = signatureName.trim();
    if (accepted && (!profileName || signedName !== profileName.trim())) {
      setError("Type your full name exactly as it appears on your rider profile to accept.");
      return;
    }
    setBusy(true); setError("");
    try {
      const rentalRef = doc(firestore, "rentals", rental.id);
      await runTransaction(firestore, async transaction => {
        const liveRental = await transaction.get(rentalRef);
        if (!liveRental.exists()) throw new Error("This rental agreement is no longer available.");
        const data = liveRental.data();
        if (data.riderUid !== currentUser.uid || data.status !== "pending_acceptance" || data.agreementStatus !== "pending") throw new Error("This agreement is no longer awaiting your response.");
        const motorcycleRef = doc(firestore, "motorcycles", String(data.motorcycleId));
        const motorcycle = await transaction.get(motorcycleRef);
        if (!motorcycle.exists() || motorcycle.data().reservedRentalId !== rental.id || motorcycle.data().reservedForUid !== currentUser.uid) throw new Error("The motorcycle reservation no longer matches this agreement.");
        const acceptedAt = Timestamp.now();
        transaction.update(rentalRef, accepted ? { status: "active", agreementStatus: "accepted", acceptedByUid: currentUser.uid, signedName, agreementAcceptedAt: acceptedAt, updatedAt: serverTimestamp() } : { status: "cancelled", agreementStatus: "declined", declinedByUid: currentUser.uid, agreementDeclinedAt: acceptedAt, updatedAt: serverTimestamp() });
        transaction.update(motorcycleRef, { status: accepted ? "rented" : "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), updatedAt: serverTimestamp() });
      });
      await log(accepted ? "accept_agreement" : "decline_agreement", "rentals", rental.id);
      let notificationNote = "";
      try { await sendEmailNotification({ token: await currentUser.getIdToken(), event: accepted ? "rental_agreement_accepted" : "rental_agreement_declined", entityId: rental.id }); }
      catch { notificationNote = " The partner email could not be sent."; }
      setAgreementToReview(null); setSignatureName(""); setToast(`${accepted ? "Agreement accepted. Rental is now active." : "Agreement declined. Rental was cancelled."}${notificationNote}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your agreement response."); }
    finally { setBusy(false); }
  }
  async function openFile(row: Row) {
    if (typeof row.driveUrl === "string") { window.open(row.driveUrl, "_blank", "noopener,noreferrer"); return; }
    if (!fileStorage) { setError("This legacy file is in Firebase Storage, which is not configured."); return; }
    try { window.open(await getDownloadURL(ref(fileStorage, String(row.storagePath))), "_blank", "noopener,noreferrer"); }
    catch { setError("Cannot open file; check Drive or Storage access."); }
  }
  function exportCsv(name: string, headers: string[], values: unknown[][]) {
    const lines = [headers, ...values];
    const csv = lines.map(line => line.map(v => { const value = String(v ?? ""); const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value; return `"${guarded.replaceAll('"', '""')}"`; }).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }

  const spec = specs[tab];
  const motorcycleLabel = (bike: Row | undefined) => bike ? motorcycleLabelForForm(bike) : "Motorcycle unavailable";
  const riderLabel = (rider: Row | undefined) => rider ? text(rider.fullName) : "Rider unavailable";
  const rentalRows: Row[] = rows.rentals.map(row => ({ ...row, motorcycleLabel: typeof row.motorcycleLabelSnapshot === "string" ? row.motorcycleLabelSnapshot : motorcycleLabel(rows.motorcycles.find(bike => bike.id === row.motorcycleId)), riderLabel: riderLabel(rows.riders.find(rider => rider.id === row.riderId)) }));
  const maintenanceRows = rows.maintenanceRecords.map(row => ({ ...row, motorcycleLabel: motorcycleLabel(rows.motorcycles.find(bike => bike.id === row.motorcycleId)) }));
  const currentRiderRental = rentalRows.find(row => ["active", "pending_acceptance"].includes(String(row.status))) ?? rentalRows[0];
  const repaymentRows = rows.fundingRepayments.map(row => ({ ...row, agreementName: text(rows.fundingAgreements.find(agreement => agreement.id === row.agreementId)?.funderName) }));
  const riderDocumentGroups = rows.riders.map(rider => {
    const riderUid = typeof rider.userId === "string" ? rider.userId : rider.id;
    return { id: rider.id, name: text(rider.fullName) || "Unnamed rider", documents: rows.documents.filter(item => item.userUid === riderUid) };
  }).filter(group => group.documents.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const linkedRiderUids = new Set(rows.riders.map(rider => typeof rider.userId === "string" ? rider.userId : rider.id));
  const unlinkedRiderDocuments = rows.documents.filter(item => !item.motorcycleId && (typeof item.userUid !== "string" || !linkedRiderUids.has(item.userUid)));
  const motorcycleDocumentGroups = rows.motorcycles.map(bike => ({ id: bike.id, name: motorcycleLabel(bike), documents: rows.documents.filter(item => item.motorcycleId === bike.id) })).filter(group => group.documents.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const rowsForTab = tab === "Motorcycles" ? rows.motorcycles : tab === "Riders" ? rows.riders : tab === "Rentals" ? rentalRows : tab === "Maintenance" ? maintenanceRows : tab === "Funding repayment" ? repaymentRows : tab === "Documents" ? rows.documents : transactions.filter(r => tab === "Expenses" ? r.kind === "expense" : r.kind === "income");
  const columns = spec?.columns ?? (tab === "Payments" || tab === "Expenses" ? ["reference", "description", "category", "amount", "status", "createdAt"] : tab === "Funding repayment" ? ["dueDate", "amount", "status", "agreementName"] : tab === "Documents" ? ["name", "contentType", "size", "createdAt"] : []);
  const title: Record<Tab, string> = { Overview: "Business overview", Motorcycles: "Motorcycles", Riders: "Riders", Rentals: "Rentals", Payments: "Payments", Expenses: "Expenses", "Funding repayment": "Funding repayment", "Profit & distributions": "Profit & distributions", Maintenance: "Maintenance", Documents: "Documents", Reports: "Reports", Settings: "Settings" };

  return <div className="app-shell">
    <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}><div className="brand"><div className="workspace-brand-panel"><Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility"/></div><button className="mobile-close" onClick={() => setMobile(false)} aria-label="Close menu"><X size={18}/></button></div><div className="workspace-label">WORKSPACE</div><nav>{visibleNav.map(n => { const Icon = n.icon; return <button key={n.label} className={`nav-item ${tab === n.label ? "active" : ""}`} onClick={() => { setTab(n.label); setMobile(false); setError(""); setFormOpen(false); setEditing(null); }}><Icon size={17}/><span>{n.label}</span></button>; })}</nav><div className="sidebar-bottom"><div className="support-card"><Activity size={18}/><b>{role.replaceAll("_", " ")}</b><p>{currentUser.email}</p></div><div className="profile"><div className="avatar">{(currentUser.email?.[0] ?? "U").toUpperCase()}</div><div className="profile-copy"><b>{profileName || currentUser.displayName || currentUser.email || "Updaze user"}</b><small>{role.replaceAll("_", " ")}</small></div></div><button className="sidebar-logout" onClick={() => { if (auth) void signOut(auth).then(() => window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`)); }}><LogOut size={16}/><span>Sign out</span></button></div></aside>
    <main className="main-area"><header className="topbar"><button className="menu-toggle" onClick={() => setMobile(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="date-label">{new Date().toLocaleDateString("en-ZA")}</span></div></header>{busy && <div className="global-save-progress" role="progressbar" aria-label="Saving changes"><span/></div>}<div className="page-content">
      <div className="page-heading"><div><div className="eyebrow">UPDAZE MOBILITY</div><h1>{tab === "Overview" && role === "rider" ? "Rider dashboard" : title[tab]}</h1><p>{tab === "Overview" ? role === "rider" ? "Your personal rental and account activity." : "Live operating and financial position." : `Manage ${tab.toLowerCase()} records.`}</p></div>
        {isAdmin && spec && <button className="primary-button" onClick={() => { if (tab === "Riders") { window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apply/`); return; } setEditing(null); setFormOpen(v => !v); }}><Plus size={17}/>{tab === "Riders" ? "Open rider application" : `Add ${spec.title.toLowerCase()}`}</button>}
        {(tab === "Payments" || tab === "Expenses") && role !== "rider" && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>{tab === "Payments" ? "Record payment" : "Record expense"}</button>}
        {tab === "Payments" && role === "rider" && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>Submit payment</button>}
        {tab === "Funding repayment" && isAdmin && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>New agreement</button>}
        {tab === "Documents" && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>Upload document</button>}
      </div>
      {error && <div className="bottom-note" role="alert">{error}<button className="text-button" onClick={() => setError("")}>Dismiss</button></div>}{toast && <div className="toast" role="status">{toast}</div>}
      {tab === "Overview" && role === "rider" && <section className="rider-overview"><div className="rider-welcome"><span className="welcome-kicker">RIDER PORTAL</span><h2>Welcome, {profileName?.trim().split(/\s+/)[0] || "rider"}</h2><p>Your rental and account activity, in one place.</p></div><div className="metrics-grid rider-metrics"><Metric title="Rental status" value={currentRiderRental ? (labelMap[String(currentRiderRental.status)] ?? text(currentRiderRental.status)) : "No rental"} note={currentRiderRental ? "Your current motorcycle rental" : "A rental will appear here when issued"} icon={Bike}/><Metric title="Agreement" value={!currentRiderRental ? "—" : currentRiderRental.agreementStatus === "pending" ? "Needs your review" : labelMap[String(currentRiderRental.agreementStatus)] ?? "Not issued"} note="Review and accept agreements under Rentals" icon={FileText}/><Metric title="Your documents" value={String(rows.documents.length)} note="Documents on your rider profile" icon={FileText}/><Metric title="Your payment claims" value={String(transactions.length)} note={`${transactions.filter(item => item.status === "pending").length} awaiting review`} icon={Wallet}/></div>{currentRiderRental && <article className="panel rider-current-rental"><div><span className="eyebrow">YOUR MOTORCYCLE</span><h3>{text(currentRiderRental.motorcycleLabel)}</h3><p>{dateText(currentRiderRental.startDate)}{currentRiderRental.endDate ? ` to ${dateText(currentRiderRental.endDate)}` : ""} · {cash(currentRiderRental.weeklyRate)} per week</p></div><div className="form-actions"><span className="rental-state">{labelMap[String(currentRiderRental.status)] ?? text(currentRiderRental.status)}</span><button className="secondary-button" onClick={() => setTab("Rentals")}>Open rentals</button></div></article>}</section>}
{tab === "Overview" && role !== "rider" && <><div className="welcome-strip"><div><span className="welcome-kicker">UPDAZE MOBILITY</span><h2>Built to move. Managed to grow.</h2><p>Live fleet and confirmed financial activity.</p></div><div className="strip-bike"><Bike size={72}/></div><div className="strip-stat"><span>STANDARD RENTAL</span><b>{cash(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)}<small> / week</small></b><em>Per motorcycle</em></div></div><div className="metrics-grid"><Metric title="Motorcycles" value={String(rows.motorcycles.length)} note={`${rows.motorcycles.filter(r => r.status === "available").length} available`} icon={Bike}/><Metric title="Active rentals" value={String(rows.rentals.filter(r => r.status === "active").length)} note="Current agreements" icon={CalendarDays}/><Metric title="Riders" value={String(rows.riders.length)} note="Rider profiles" icon={Users}/><Metric title="Open maintenance" value={String(rows.maintenanceRecords.filter(r => r.status !== "completed").length)} note="Service records" icon={Wrench}/></div><div className="finance-grid"><Metric title="Confirmed income" value={cash(income)} note="Confirmed receipts only" icon={ArrowUpRight}/><Metric title="Confirmed expenses" value={cash(expenses)} note="Confirmed expense records" icon={ArrowDownRight}/><Metric title="Funding outstanding" value={cash(Math.max(0, fundingTotal - fundingPaid))} note={`${cash(scheduled)} due this month`} icon={CircleDollarSign}/><Metric title="Distributable profit" value={cash(profit.total)} note="After scheduled repayment and reserve" icon={Wallet}/></div><RecordTable rows={transactions.slice(0, 8)} columns={["reference", "description", "kind", "amount", "status", "createdAt"]} role={role} busy={busy} readOnly/></>}
      {spec && role !== "rider" && <><RecordTable rows={rowsForTab} columns={columns} role={role} busy={busy} onRowClick={tab === "Riders" ? row => setSelectedRider(row) : tab === "Motorcycles" && isAdmin ? row => setSelectedBike(row) : tab === "Rentals" ? row => { if (typeof row.agreementText === "string") setAgreementToReview(row); } : undefined} onEdit={row => { setEditing(row); setFormOpen(true); }} onDelete={row => void remove(spec.collection, row)}/>{formOpen && (tab !== "Riders" || Boolean(editing)) && <Modal error={error} title={`${editing ? "Edit" : "Add"} ${spec.title.toLowerCase()}`} busy={busy} onClose={() => { if (!busy) { setFormOpen(false); setEditing(null); } }}><RecordForm key={`${tab}-${editing?.id ?? "new"}`} spec={spec} initial={editing} standardRate={Number(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)} motorcycles={rows.motorcycles} riders={rows.riders} busy={busy} onCancel={() => { setFormOpen(false); setEditing(null); }} onSubmit={event => void saveGeneric(event, spec)}/></Modal>}</>}
      {selectedRider && tab === "Riders" && <Modal title={`${text(selectedRider.fullName)} — Documents`} busy={busy} onClose={() => setSelectedRider(null)}><p className="modal-info">Application and rider documents. Select Open to view a document in Google Drive.</p><RecordTable rows={rows.documents.filter(item => item.userUid === (selectedRider.userId ?? selectedRider.id))} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></Modal>}
      {selectedBike && tab === "Motorcycles" && <Modal title={`${motorcycleLabel(selectedBike)} — Documents`} error={error} busy={busy} onClose={() => setSelectedBike(null)}><BikeDocumentForm busy={busy} onCancel={() => setSelectedBike(null)} onSubmit={event => void uploadBikeDocument(event, selectedBike)}/><RecordTable rows={rows.documents.filter(item => item.motorcycleId === selectedBike.id)} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></Modal>}
      {agreementToReview && <Modal title={`Rental agreement ${text(agreementToReview.agreementReference)}`} error={error} busy={busy} onClose={() => { setAgreementToReview(null); setError(""); }}><div className="agreement-print"><pre>{text(agreementToReview.agreementText)}</pre></div><div className="form-actions agreement-actions"><button type="button" className="secondary-button" onClick={() => window.print()}>Print / Save PDF</button>{role === "rider" && agreementToReview.agreementStatus === "pending" && <><label className="agreement-signature">Type your full name<input value={signatureName} onChange={event => setSignatureName(event.target.value)} autoComplete="name"/></label><button type="button" className="secondary-button" disabled={busy} onClick={() => void respondToRentalAgreement(agreementToReview, false)}>Decline agreement</button><button type="button" className="primary-button" disabled={busy || !signatureName.trim()} onClick={() => void respondToRentalAgreement(agreementToReview, true)}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "Saving…" : "Accept agreement"}</button></>}</div></Modal>}
      {(tab === "Payments" || tab === "Expenses") && <><RecordTable rows={rowsForTab} columns={columns} role={role} busy={busy} onEdit={row => void decide(row, "confirmed")} onDelete={row => void decide(row, "rejected")} actionLabels={["Confirm", "Reject"]}/>{formOpen && <Modal error={error} title={tab === "Payments" ? "Record payment" : "Record expense"} busy={busy} onClose={() => !busy && setFormOpen(false)}><TransactionForm kind={tab === "Payments" ? "income" : "expense"} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void saveTransaction(event, tab === "Payments" ? "income" : "expense")}/></Modal>}</>}
      {tab === "Funding repayment" && <><RecordTable rows={rows.fundingAgreements} columns={["funderName", "purchasePrice", "approvedAcquisitionCosts", "excludedPersonalCosts", "reimbursableAmount", "commencementDate"]} role={role} busy={busy} readOnly/><RecordTable rows={rows.fundingRepayments} columns={columns} role={role} busy={busy} onEdit={row => void setRepayment(row, "paid")} onDelete={row => void setRepayment(row, "skipped")} actionLabels={["Mark paid", "Skip"]}/>{formOpen && <Modal error={error} title="New funding agreement" busy={busy} onClose={() => !busy && setFormOpen(false)}><FundingForm busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void createFunding(event)}/></Modal>}</>}
      {tab === "Profit & distributions" && <><div className="finance-grid"><Metric title="Income received" value={cash(income)} note="Confirmed income" icon={ArrowUpRight}/><Metric title="Operating expenses" value={cash(expenses)} note="Confirmed expenses" icon={ArrowDownRight}/><Metric title="Scheduled repayment" value={cash(scheduled)} note="Due this month" icon={CircleDollarSign}/><Metric title="Reserve" value={cash(reserve)} note="Monthly reserve" icon={Wallet}/></div><section className="panel"><h2>Distribution estimate</h2><p>Income is included only after an administrator confirms receipt.</p><div className="funding-row"><span>Distributable total</span><b>{cash(profit.total)}</b></div><div className="funding-row"><span>Partner 1 ({Number(settings?.partnerOneShare ?? 50)}%)</span><b>{cash(profit.partnerOne)}</b></div><div className="funding-row"><span>Partner 2 ({Number(settings?.partnerTwoShare ?? 50)}%)</span><b>{cash(profit.partnerTwo)}</b></div></section></>}
      {tab === "Settings" && <section className="panel settings-summary"><h2>Business settings</h2><div className="funding-row"><span>Standard weekly rental</span><b>{cash(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)}</b></div><div className="funding-row"><span>Partner shares</span><b>{Number(settings?.partnerOneShare ?? 50)}% / {Number(settings?.partnerTwoShare ?? 50)}%</b></div><div className="funding-row"><span>Monthly reserve</span><b>{cash(settings?.monthlyReserve ?? 0)}</b></div>{isAdmin && <button className="primary-button" onClick={() => setFormOpen(true)}><Pencil size={16}/>Edit settings</button>}{formOpen && <Modal error={error} title="Edit business settings" busy={busy} onClose={() => !busy && setFormOpen(false)}><SettingsForm settings={settings} busy={busy} canEdit={isAdmin} onCancel={() => setFormOpen(false)} onSubmit={event => void saveSettings(event)}/></Modal>}</section>}
      {tab === "Reports" && <section className="panel"><h2>Download reports</h2><p>Exports records visible to your role. Rider exports contain only the signed-in riderÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢s records.</p><div className="report-actions"><button className="secondary-button" onClick={() => exportCsv("updaze-transactions.csv", ["Reference", "Kind", "Category", "Description", "Amount ZAR", "Status", "Created"], transactions.map(r => [r.reference, r.kind, r.category, r.description, r.amount, r.status, dateText(r.createdAt)]))}><Download size={16}/>Transactions</button><button className="secondary-button" onClick={() => exportCsv("updaze-rentals.csv", ["Motorcycle", "Rider", "Start", "End", "Weekly rate", "Status"], rentalRows.map(r => [r.motorcycleLabel, r.riderLabel, r.startDate, r.endDate, r.weeklyRate, r.status]))}><Download size={16}/>Rentals</button>{role !== "rider" && <button className="secondary-button" onClick={() => exportCsv("updaze-fleet.csv", ["Fleet code", "Make", "Model", "Registration", "Status"], rows.motorcycles.map(r => [r.fleetCode, r.make, r.model, r.registrationNumber, r.status]))}><Download size={16}/>Fleet</button>}{role === "partner_admin" && <button className="secondary-button" onClick={() => exportCsv("updaze-riders.csv", ["Name", "Phone", "Email", "Status"], rows.riders.map(r => [r.fullName, r.phone, r.email, r.status]))}><Download size={16}/>Riders</button>}</div></section>}
      {tab === "Documents" && <>
        {role === "partner_admin" ? <>
          {riderDocumentGroups.map(group => <section className="panel records-panel document-group" key={`rider-${group.id}`}><div className="panel-heading"><div><h3>{group.name}</h3><p>{group.documents.length} document{group.documents.length === 1 ? "" : "s"}</p></div></div><RecordTable rows={group.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></section>)}
          {unlinkedRiderDocuments.length > 0 && <section className="panel records-panel document-group"><div className="panel-heading"><div><h3>Unlinked rider documents</h3><p>{unlinkedRiderDocuments.length} document{unlinkedRiderDocuments.length === 1 ? "" : "s"}</p></div></div><RecordTable rows={unlinkedRiderDocuments} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></section>}
          {motorcycleDocumentGroups.map(group => <section className="panel records-panel document-group" key={`motorcycle-${group.id}`}><div className="panel-heading"><div><h3>{group.name}</h3><p>Motorcycle documents · {group.documents.length} file{group.documents.length === 1 ? "" : "s"}</p></div></div><RecordTable rows={group.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></section>)}
          {rows.documents.length === 0 && <section className="panel records-panel"><p>No documents have been uploaded yet.</p></section>}
        </> : <section className="panel records-panel document-group"><div className="panel-heading"><div><h3>{profileName || "Your documents"}</h3><p>{rows.documents.length} document{rows.documents.length === 1 ? "" : "s"}</p></div></div><RecordTable rows={rows.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy}/></section>}
        {formOpen && <Modal error={error} title="Upload protected document" busy={busy} onClose={() => !busy && setFormOpen(false)}><DocumentForm role={role} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void uploadDocument(event)}/></Modal>}
      </>}
      {tab === "Rentals" && role === "rider" && <section className="panel rider-rentals"><h2>Your rentals and agreements</h2>{rentalRows.length === 0 ? <p>No rentals yet.</p> : rentalRows.map(rental => <article className="rental-agreement-card" key={rental.id}><div><h3>{text(rental.motorcycleLabel)}</h3><p>{text(rental.startDate)}{rental.endDate ? ` to ${text(rental.endDate)}` : ""} · {cash(rental.weeklyRate)} per week</p><span className="rental-state">{labelMap[String(rental.status)] ?? text(rental.status)}{rental.agreementStatus ? ` · Agreement ${labelMap[String(rental.agreementStatus)] ?? text(rental.agreementStatus)}` : ""}</span></div>{typeof rental.agreementText === "string" && <button className="primary-button" onClick={() => { setAgreementToReview(rental); setSignatureName(profileName ?? ""); }}>{rental.agreementStatus === "pending" ? "Review and accept" : "View agreement"}</button>}</article>)}</section>}
    </div></main>
  </div>;
}

function FieldInput({ field, value }: { field: Field; value?: string }) {
  if (field.type === "file") return <label>{field.label}<input name={field.name} type="file" required={field.required} accept="application/pdf,image/jpeg,image/png"/></label>;
  if (field.type === "select") return <label>{field.label}<select name={field.name} defaultValue={value ?? field.choices?.[0]?.value ?? field.options?.[0]} required={field.required}>{field.choices?.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}{field.options?.map(option => <option key={option} value={option}>{labelMap[option] ?? option}</option>)}</select></label>;
  return <label>{field.label}<input name={field.name} type={field.type ?? "text"} defaultValue={value} required={field.required} min={field.min} step={field.type === "number" ? "0.01" : undefined}/></label>;
}

function RecordForm({ spec, initial, standardRate, motorcycles, riders, busy, onCancel, onSubmit }: { spec: NonNullable<typeof specs[Tab]>; initial: Row | null; standardRate: number; motorcycles: Row[]; riders: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const fields = spec.fields.map(field => {
    if (field.name === "motorcycleId") return { ...field, choices: motorcycles.map(bike => ({ value: bike.id, label: motorcycleLabelForForm(bike) })) };
    if (field.name === "riderId") return { ...field, choices: riders.map(rider => ({ value: rider.id, label: String(rider.fullName ?? "Rider") })) };
    return field;
  });
  return <form className="data-form" onSubmit={onSubmit}><div className="form-grid">{fields.map(field => <FieldInput key={field.name} field={field} value={initial ? String(initial[field.name] ?? "") : field.name === "weeklyRate" ? String(standardRate) : spec.collection === "rentals" && field.name === "status" ? "pending_acceptance" : undefined}/>)}</div><div className="form-actions"><ProgressButton busy={busy} label="Save"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function motorcycleLabelForForm(bike: Row) { const registration = String(bike.registrationNumber ?? bike.fleetCode ?? "Unregistered"); return `${registration} - ${String(bike.model ?? "Model")} + ${String(bike.make ?? "Make")}`; }
function TransactionForm({ kind, busy, onCancel, onSubmit }: { kind: "income" | "expense"; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><div className="form-grid"><FieldInput field={{ name: "description", label: "Description", required: true }}/><FieldInput field={{ name: "category", label: "Category", required: true }}/><FieldInput field={{ name: "amount", label: "Amount (ZAR)", type: "number", min: 0.01, required: true }}/></div><div className="modal-info">Saved as pending. Only an administrator can confirm.</div><div className="form-actions"><ProgressButton busy={busy} label="Save pending"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function FundingForm({ busy, onCancel, onSubmit }: { busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>Licence, testing and training expenses are excluded from reimbursable funding.</p><div className="form-grid"><FieldInput field={{ name: "funderName", label: "Funder name", required: true }}/><FieldInput field={{ name: "purchasePrice", label: "Purchase price (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "approvedAcquisitionCosts", label: "Approved acquisition costs (ZAR)", type: "number", min: 0 }}/><FieldInput field={{ name: "excludedPersonalCosts", label: "Excluded personal costs (record only)", type: "number", min: 0 }}/><FieldInput field={{ name: "commencementDate", label: "Commencement date", type: "date", required: true }}/></div><div className="form-actions"><ProgressButton busy={busy} label="Create schedule"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function SettingsForm({ settings, busy, canEdit, onCancel, onSubmit }: { settings: Row | null; busy: boolean; canEdit: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const fields: Field[] = [{ name: "weeklyRentalRate", label: "Standard weekly rental amount (ZAR)", type: "number", min: 1, required: true }, { name: "partnerOneShare", label: "Partner 1 share (%)", type: "number", min: 0, required: true }, { name: "partnerTwoShare", label: "Partner 2 share (%)", type: "number", min: 0, required: true }, { name: "monthlyReserve", label: "Monthly reserve (ZAR)", type: "number", min: 0, required: true }];
  return <form className="data-form" onSubmit={onSubmit}><div className="form-grid">{fields.map(field => <FieldInput key={field.name} field={field} value={String(settings?.[field.name] ?? (field.name === "weeklyRentalRate" ? DEFAULT_WEEKLY_RENTAL : field.name === "monthlyReserve" ? 0 : 50))}/>)}</div><div className="form-actions"><ProgressButton busy={busy} label="Save settings" disabled={!canEdit}/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function DocumentForm({ role, busy, onCancel, onSubmit }: { role: Role; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>PDF, JPG or PNG, maximum 10 MB.</p><div className="form-grid">{role !== "rider" && <FieldInput field={{ name: "userUid", label: "Owner Firebase UID", required: true }}/>}<FieldInput field={{ name: "file", label: "Document file", type: "file", required: true }}/></div><div className="form-actions"><ProgressButton busy={busy} label="Upload"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function BikeDocumentForm({ busy, onCancel, onSubmit }: { busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>Upload registration, ownership, insurance, purchase or roadworthy documents. PDF, JPG or PNG, maximum 10 MB.</p><div className="form-grid"><FieldInput field={{ name: "documentType", label: "Document type", type: "select", options: ["registration", "insurance", "proof_of_ownership", "purchase_invoice", "roadworthy", "other_vehicle"], required: true }}/><FieldInput field={{ name: "file", label: "Document file", type: "file", required: true }}/></div><div className="form-actions"><ProgressButton busy={busy} label="Upload document"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Close</button></div></form>;
}
function ProgressButton({ busy, label, disabled = false }: { busy: boolean; label: string; disabled?: boolean }) {
  return <button className="primary-button progress-button" disabled={busy || disabled}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "SavingÃ¢â‚¬Â¦" : label}</button>;
}
function Modal({ title, busy, error, onClose, children }: { title: string; busy: boolean; error?: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="workspace-modal-title">{busy && <div className="modal-progress" role="progressbar" aria-label="Saving changes"><span/></div>}<div className="modal-heading"><div><span className="eyebrow">UPDAZE MOBILITY</span><h2 id="workspace-modal-title">{title}</h2></div><button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label="Close dialog"><X size={18}/></button></div>{error && <div className="auth-error" role="alert">{error}</div>}{children}</section></div>;
}
function RecordTable({ rows, columns, columnLabels = {}, role, busy, onEdit, onDelete, onRowClick, readOnly = false, actionLabels = ["Edit", "Delete"] }: { rows: Row[]; columns: string[]; columnLabels?: Record<string, string>; role: Role; busy: boolean; onEdit?: (row: Row) => void; onDelete?: (row: Row) => void; onRowClick?: (row: Row) => void; readOnly?: boolean; actionLabels?: [string, string] }) {
  return <section className="panel records-panel"><div className="table-wrap"><table><thead><tr>{columns.map(col => <th key={col}>{columnLabels[col] ?? col.replace(/[A-Z]/g, c => ` ${c}`).toUpperCase()}</th>)}{(onEdit || onDelete) && <th>ACTIONS</th>}</tr></thead><tbody>{rows.length === 0 ? <tr><td colSpan={columns.length + 1}>No records yet.</td></tr> : rows.map(row => <tr key={row.id} className={onRowClick ? "clickable-row" : undefined} onClick={onRowClick ? () => onRowClick(row) : undefined} onKeyDown={onRowClick ? event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onRowClick(row); } } : undefined} tabIndex={onRowClick ? 0 : undefined} role={onRowClick ? "button" : undefined}>{columns.map(col => <td key={col}>{col === "amount" || col.toLowerCase().includes("price") || col.toLowerCase().includes("cost") || col === "weeklyRate" ? cash(row[col]) : col === "createdAt" || col.toLowerCase().includes("date") || col === "paidAt" ? dateText(row[col]) : labelMap[String(row[col])] ?? text(row[col])}</td>)}{(onEdit || onDelete) && <td className="row-actions">{onEdit && <button className="text-button" disabled={busy || (actionLabels[0] !== "Open" && role !== "partner_admin") || (["Confirm", "Mark paid"].includes(actionLabels[0]) && row.status !== "pending" && row.status !== "scheduled" && row.status !== "late")} onClick={event => { event.stopPropagation(); onEdit(row); }}><Pencil size={14}/>{actionLabels[0]}</button>}{onDelete && <button className="text-button" disabled={busy || role !== "partner_admin" || (actionLabels[1] === "Reject" && row.status !== "pending")} onClick={event => { event.stopPropagation(); onDelete(row); }}><Trash2 size={14}/>{actionLabels[1]}</button>}</td>}</tr>)}</tbody></table></div></section>;
}
