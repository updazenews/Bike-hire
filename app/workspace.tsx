"use client";

import Image from "next/image";

import { useEffect, useState, type FormEvent } from "react";
import { deleteApp, initializeApp } from "firebase/app";
import { createUserWithEmailAndPassword, deleteUser, getAuth, sendPasswordResetEmail } from "firebase/auth";
import { addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type DocumentData, type Query } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import { Activity, ArrowDownRight, ArrowUpRight, Archive, Bike, CalendarDays, CheckCircle2, CircleAlert, CircleDollarSign, Clock3, FileText, Gauge, KeyRound, LayoutDashboard, LogOut, Plus, Settings, Users, Wallet, Wrench, Menu, X, Download, Pencil, Trash2, ListTodo } from "lucide-react";
import { signOut } from "firebase/auth";
import { auth, db, firebaseConfig, storage } from "@/lib/firebase/client";
import { useAuth } from "./auth-provider";
import { DRIVE_UPLOAD_ENDPOINT, uploadPrivateDriveFile } from "@/lib/drive-upload";
import { sendEmailNotification } from "@/lib/drive-notifications";
import { saveInvoicePdfToDrive } from "@/lib/invoice-drive";
import { DEFAULT_WEEKLY_RENTAL, distributableProfit, fundingRepaymentSchedule, monthlyFundingRepayment, reimbursableAcquisitionAmount, zar } from "@/lib/finance";
import { calculatePayrollNet, type PayrollAmounts } from "@/lib/operations";
import { calculateLateFee, nextWednesdayDate, weeklyInvoiceDates, wednesdayDueAt } from "@/lib/billing";

type Role = "super_admin" | "partner_admin" | "partner_finance" | "rider" | "staff";
type Tab = "Overview" | "My motorcycle" | "Motorcycles" | "Riders" | "Rentals" | "Payments" | "Expenses" | "Invoices" | "Funding repayment" | "Profit & distributions" | "Maintenance" | "Due tasks" | "Documents" | "Reports" | "Settings" | "Team access" | "Expense categories" | "Recurring expenses" | "HR" | "Payroll" | "Company documents";
type Row = { id: string; [key: string]: unknown };
type Field = { name: string; label: string; type?: "text" | "number" | "date" | "email" | "select" | "file"; required?: boolean; options?: string[]; choices?: { value: string; label: string }[]; min?: number };
type CollectionName = "motorcycles" | "riders" | "rentals" | "transactions" | "invoices" | "fundingAgreements" | "fundingRepayments" | "maintenanceRecords" | "documents" | "dueTasks" | "expenseCategories" | "recurringExpenses" | "employees" | "leaveRequests" | "payrollRecords" | "companyDocuments" | "weeklyInspections";
const ACCESS_MODULES = [{ key: "overview", label: "Overview" }, { key: "motorcycles", label: "Motorcycles" }, { key: "riders", label: "Riders" }, { key: "rentals", label: "Rentals" }, { key: "payments", label: "Payments" }, { key: "expenses", label: "Expenses" }, { key: "invoices", label: "Invoices" }, { key: "funding", label: "Funding repayment" }, { key: "finance", label: "Profit & distributions" }, { key: "maintenance", label: "Maintenance" }, { key: "dueTasks", label: "Due tasks" }, { key: "reports", label: "Reports" }, { key: "settings", label: "Settings" }, { key: "expenseCategories", label: "Expense categories" }, { key: "recurringExpenses", label: "Recurring expenses" }, { key: "hr", label: "HR" }, { key: "payroll", label: "Payroll" }, { key: "companyDocs", label: "Company documents" }];

const nav: { label: Tab; icon: typeof Bike }[] = [
  { label: "Overview", icon: LayoutDashboard }, { label: "My motorcycle", icon: Bike }, { label: "Motorcycles", icon: Bike }, { label: "Riders", icon: Users },
  { label: "Rentals", icon: CalendarDays }, { label: "Payments", icon: Wallet }, { label: "Expenses", icon: ArrowDownRight },
  { label: "Invoices", icon: FileText }, { label: "Expense categories", icon: Settings }, { label: "Recurring expenses", icon: CalendarDays },
  { label: "Funding repayment", icon: CircleDollarSign }, { label: "Profit & distributions", icon: Activity },
  { label: "Maintenance", icon: Wrench }, { label: "Due tasks", icon: ListTodo }, { label: "Documents", icon: FileText }, { label: "Reports", icon: Gauge }, { label: "Settings", icon: Settings }, { label: "Team access", icon: Users },
  { label: "HR", icon: Users }, { label: "Payroll", icon: CircleDollarSign }, { label: "Company documents", icon: FileText },
];
const navGroups: { label: string; tabs: Tab[] }[] = [
  { label: "Home", tabs: ["Overview"] },
  { label: "Fleet & riders", tabs: ["My motorcycle", "Motorcycles", "Riders", "Rentals", "Documents"] },
  { label: "Finance", tabs: ["Payments", "Expenses", "Invoices", "Funding repayment", "Profit & distributions", "Reports"] },
  { label: "Maintenance & operations", tabs: ["Maintenance", "Due tasks", "Expense categories", "Recurring expenses"] },
  { label: "People", tabs: ["Team access", "HR", "Payroll"] },
  { label: "Administration", tabs: ["Settings", "Company documents"] },
];
const specs: Partial<Record<Tab, { collection: CollectionName; title: string; fields: Field[]; columns: string[] }>> = {
  Motorcycles: { collection: "motorcycles", title: "Motorcycle", fields: [{ name: "fleetCode", label: "Fleet code", required: true }, { name: "make", label: "Make", required: true }, { name: "model", label: "Model", required: true }, { name: "registrationNumber", label: "Registration" }, { name: "vin", label: "VIN" }, { name: "engineCc", label: "Engine CC", type: "number" }, { name: "purchasePrice", label: "Purchase price (ZAR)", type: "number", min: 0 }, { name: "purchaseDate", label: "Purchase date", type: "date" }, { name: "currentMileage", label: "Mileage", type: "number", min: 0 }, { name: "licenseDiscExpiry", label: "License disc expiry", type: "date" }, { name: "insuranceExpiry", label: "Insurance expiry", type: "date" }, { name: "status", label: "Status", type: "select", options: ["available", "rented", "maintenance", "reserved", "retired"], required: true }], columns: ["fleetCode", "make", "model", "registrationNumber", "status"] },
  Riders: { collection: "riders", title: "Rider", fields: [{ name: "fullName", label: "Full name", required: true }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email" }, { name: "licenceCategory", label: "Licence category" }, { name: "licenceExpiry", label: "Licence expiry", type: "date" }, { name: "deliveryPlatform", label: "Delivery platform" }, { name: "status", label: "Status", type: "select", options: ["application_pending", "approved", "active", "suspended", "terminated"], required: true }], columns: ["fullName", "phone", "email", "status"] },
  Rentals: { collection: "rentals", title: "Rental", fields: [{ name: "motorcycleId", label: "Motorcycle", type: "select", required: true }, { name: "riderId", label: "Rider", type: "select", required: true }, { name: "startDate", label: "Start date", type: "date", required: true }, { name: "endDate", label: "End date", type: "date" }, { name: "weeklyRate", label: "Weekly rate (ZAR)", type: "number", min: 1, required: true }, { name: "status", label: "Status", type: "select", options: ["pending_acceptance", "active", "completed", "cancelled"], required: true }], columns: ["motorcycleLabel", "riderLabel", "startDate", "endDate", "weeklyRate", "status", "agreementStatus"] },
  Maintenance: { collection: "maintenanceRecords", title: "Maintenance record", fields: [{ name: "motorcycleId", label: "Motorcycle", type: "select", required: true }, { name: "description", label: "Work or issue", required: true }, { name: "reportedDate", label: "Reported date", type: "date", required: true }, { name: "dueDate", label: "Due date", type: "date" }, { name: "cost", label: "Cost (ZAR)", type: "number", min: 0 }, { name: "status", label: "Status", type: "select", options: ["open", "in_progress", "completed"], required: true }], columns: ["motorcycleLabel", "description", "reportedDate", "dueDate", "cost", "status"] },
  "Expense categories": { collection: "expenseCategories", title: "Expense category", fields: [{ name: "name", label: "Category name", required: true }, { name: "accountCode", label: "Account code" }, { name: "taxTreatment", label: "Bookkeeping tag (unverified; accountant review required)", type: "select", options: ["business_expense", "capital_asset", "partly_deductible", "non_deductible", "input_vat", "no_vat", "needs_review"], required: true }, { name: "status", label: "Status", type: "select", options: ["active", "inactive"], required: true }], columns: ["name", "accountCode", "taxTreatment", "status"] },
  "Recurring expenses": { collection: "recurringExpenses", title: "Recurring expense reminder", fields: [{ name: "description", label: "Expense description", required: true }, { name: "categoryId", label: "Expense category", type: "select", options: [""], required: true }, { name: "amount", label: "Expected amount (ZAR)", type: "number", min: 0.01, required: true }, { name: "frequency", label: "Frequency", type: "select", options: ["daily", "weekly", "fortnightly", "monthly", "quarterly", "annually"], required: true }, { name: "nextDueDate", label: "Next due date", type: "date", required: true }, { name: "status", label: "Status", type: "select", options: ["active", "paused"], required: true }], columns: ["description", "categoryName", "amount", "frequency", "nextDueDate", "status"] },
  HR: { collection: "employees", title: "Employee record", fields: [{ name: "fullName", label: "Full name", required: true }, { name: "email", label: "Work email", type: "email", required: true }, { name: "userUid", label: "Link portal account (optional)", type: "select", options: [""] }, { name: "jobTitle", label: "Job title (e.g. Driver)", required: true }, { name: "department", label: "Department", required: true }, { name: "employmentType", label: "Worker type", type: "select", options: ["employee", "contractor"], required: true }, { name: "startDate", label: "Start date", type: "date", required: true }, { name: "status", label: "Status", type: "select", options: ["active", "on_leave", "terminated"], required: true }], columns: ["fullName", "email", "jobTitle", "department", "employmentType", "startDate", "status"] },
};
const labelMap: Record<string, string> = { available: "Available", rented: "Rented", maintenance: "Maintenance", reserved: "Reserved", retired: "Retired", application_pending: "Application pending", approved: "Approved", active: "Active", inactive: "Inactive", paused: "Paused", suspended: "Suspended", terminated: "Terminated", completed: "Completed", cancelled: "Cancelled", open: "Open", in_progress: "In progress", confirmed: "Confirmed", pending: "Pending confirmation", rejected: "Rejected", scheduled: "Scheduled", late: "Late", paid: "Paid", skipped: "Skipped", overdue: "Overdue", due_soon: "Due soon", registration: "Registration document", insurance: "Insurance", proof_of_ownership: "Proof of ownership", purchase_invoice: "Purchase invoice", roadworthy: "Roadworthy certificate", other_vehicle: "Other motorcycle document", pending_acceptance: "Awaiting rider acceptance", accepted: "Accepted", declined: "Declined", business_expense: "Business expense tag (unverified)", capital_asset: "Capital asset tag (unverified)", partly_deductible: "Review allocation with practitioner", non_deductible: "Non-deductible tag (unverified)", input_vat: "VAT recorded, eligibility unverified", no_vat: "No VAT recorded", needs_review: "Practitioner review required", not_recorded: "Not recorded", tax_invoice_received: "Tax invoice received (not validated)", no_tax_invoice: "No tax invoice recorded", not_applicable: "Marked not applicable (unverified)", employee: "Employee", contractor: "Contractor", on_leave: "On leave", family_responsibility: "Family responsibility", annual: "Annual leave", sick: "Sick leave", unpaid: "Unpaid leave", withdrawn: "Withdrawn", draft: "Draft", payroll: "Payroll" };
const cash = (v: unknown) => zar(typeof v === "number" ? v : 0);
const dateText = (v: unknown) => v instanceof Timestamp ? v.toDate().toLocaleDateString("en-ZA") : typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}` : typeof v === "string" ? v : "—";
const text = (v: unknown) => typeof v === "string" ? v : "—";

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
  const make = String(bike.make ?? "Not recorded");
  const model = String(bike.model ?? "Not recorded");
  const registration = String(bike.registrationNumber ?? "Not recorded");
  const vin = String(bike.vin ?? "Not recorded");
  return `UPDAZE MOBILITY\nMOTORCYCLE RENTAL AGREEMENT\nRENT  •  RIDE  •  DELIVER\n\nAgreement reference: ${reference}\nVersion: 1.0\n\nPARTIES\nRental provider: Updaze Mobility\nRider: ${riderName}\n\nMOTORCYCLE IDENTIFICATION\nMake: ${make}\nModel: ${model}\nRegistration: ${registration}\nVIN: ${vin}\n\nRENTAL SCHEDULE\nStart date: ${saDate(startDate)}\nEnd date: ${endDate ? saDate(endDate) : "Open-ended, until ended under the rental terms"}\nWeekly rental amount: ${zar(weeklyRate)}\nPayment due: Every Wednesday by 20:00 South Africa time\nLate payment: R50 per started day after 20:00, unless a payment arrangement has been made and recorded by Updaze Mobility\nRefundable security deposit: R1 500, subject to receipt confirmation and the applicable return inspection\n\nTERMS\n1. The rider may use the motorcycle only while holding a valid licence for it and must comply with applicable road and safety laws.\n2. The rider must take reasonable care of the motorcycle, promptly report accidents, damage, theft or mechanical issues, and not lend, sublet or transfer it without written approval.\n3. The rider is responsible for the weekly rental amount shown above, due every Wednesday by 20:00 South Africa time. A late fee of R50 per started day applies after that deadline unless Updaze Mobility has recorded a payment arrangement. A payment claim or uploaded proof is not treated as received until Updaze Mobility confirms receipt.\n4. The motorcycle must be returned when the rental ends, with its supplied accessories and in the condition recorded at handover, subject to fair wear and tear.\n5. Any deposit deductions, damage responsibility, maintenance allocation, cancellation and dispute terms are governed by the full rental terms supplied by Updaze Mobility. No amount not shown in those terms is created by this summary.\n6. This agreement becomes active only after the rider accepts it in the portal and Updaze Mobility records the acceptance.\n\nELECTRONIC ACCEPTANCE\nThe rider's typed name, authenticated account, acceptance timestamp and this agreement version are recorded when accepted in the portal.\n`;
}

function agreementTextForDisplay(rental: Row, motorcycles: Row[]) {
  const stored = text(rental.agreementText);
  if (["Make:", "Model:", "Registration:", "VIN:"].every(label => stored.includes(label))) return stored;
  const bike = motorcycles.find(item => item.id === rental.motorcycleId);
  const details = `Make: ${text(bike?.make) || "Not recorded"}\nModel: ${text(bike?.model) || "Not recorded"}\nRegistration: ${text(bike?.registrationNumber) || "Not recorded"}\nVIN: ${text(bike?.vin) || "Not recorded"}`;
  if (/^Motorcycle:.*$/m.test(stored)) return stored.replace(/^(Motorcycle:.*)$/m, `$1\n\nMOTORCYCLE IDENTIFICATION\n${details}`);
  return `${stored}\n\nMOTORCYCLE IDENTIFICATION\n${details}`;
}

function joburgDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
function rentalInvoiceId(rentalId: string, dueDate: string) { return `rent-${rentalId}-${dueDate}`; }
function motorcycleSnapshotFromRental(rental: Row, riderUid: string): Row | undefined {
  if (typeof rental.motorcycleId !== "string" || !rental.motorcycleId) return undefined;
  const agreement = typeof rental.agreementText === "string" ? rental.agreementText : "";
  const agreementField = (name: string) => agreement.match(new RegExp(`^${name}:\\s*(.*)$`, "mi"))?.[1]?.trim() ?? "";
  return {
    id: rental.motorcycleId,
    fleetCode: text(rental.motorcycleLabelSnapshot) || "Agreement motorcycle",
    make: agreementField("Make") || "Not recorded",
    model: agreementField("Model") || "Not recorded",
    registrationNumber: agreementField("Registration") || "Not recorded",
    vin: agreementField("VIN") || "Not recorded",
    status: "rented",
    currentRiderUid: riderUid,
    currentRentalId: rental.id,
  };
}
function nextInspectionSunday(now = new Date()) {
  const localDate = joburgDate(now);
  const [year, month, day] = localDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  const afterDeadlineToday = weekday === 0 && time >= "18:00";
  const daysAhead = afterDeadlineToday ? 7 : (7 - weekday) % 7;
  return new Date(Date.UTC(year, month - 1, day + daysAhead)).toISOString().slice(0, 10);
}
function datetimeLocal(value: unknown) {
  if (!(value instanceof Timestamp)) return "";
  const date = value.toDate();
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}
function createInvoiceNumber(dueDate: string) { return `UPD-INV-${dueDate.replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`; }

function Metric({ title, value, note, icon: Icon }: { title: string; value: string; note: string; icon: typeof Bike }) {
  return <article className="metric-card"><div className="metric-top"><span>{title}</span><span className="metric-icon blue"><Icon size={18}/></span></div><strong>{value}</strong><small>{note}</small></article>;
}

export default function Workspace() {
  const { user, role, profileName, profileTitle, permissions } = useAuth();
  const [tab, setTab] = useState<Tab>("Overview");
  const [mobile, setMobile] = useState(false);
  const [rows, setRows] = useState<Record<CollectionName, Row[]>>({ motorcycles: [], riders: [], rentals: [], transactions: [], invoices: [], fundingAgreements: [], fundingRepayments: [], maintenanceRecords: [], documents: [], dueTasks: [], expenseCategories: [], recurringExpenses: [], employees: [], leaveRequests: [], payrollRecords: [], companyDocuments: [], weeklyInspections: [] });
  const [knownUsers, setKnownUsers] = useState<Row[]>([]);
  const [settings, setSettings] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [selectedRider, setSelectedRider] = useState<Row | null>(null);
  const [selectedBike, setSelectedBike] = useState<Row | null>(null);
  const [selectedBikeTab, setSelectedBikeTab] = useState<"details" | "readings" | "maintenance" | "documents">("details");
  const [selectedRiderBike, setSelectedRiderBike] = useState<{ bike: Row; rental: Row } | null>(null);
  const [appointmentRental, setAppointmentRental] = useState<Row | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<{ title: string; row: Row; collection?: CollectionName } | null>(null);
  const [editingTeamMember, setEditingTeamMember] = useState<Row | null>(null);
  const [editingTeamProfile, setEditingTeamProfile] = useState<Row | null>(null);
  const [invoiceArrangement, setInvoiceArrangement] = useState<Row | null>(null);
  const [agreementToReview, setAgreementToReview] = useState<Row | null>(null);
  const [signatureName, setSignatureName] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const firestore = db;
    if (!firestore || !user || !role) return;
    const stops: (() => void)[] = [];
    const listen = (name: CollectionName, source: Query<DocumentData>) => stops.push(onSnapshot(source, snap => setRows(current => ({ ...current, [name]: snap.docs.map(d => ({ id: d.id, ...d.data() })) })), e => setError(`${name}: ${e.code}`)));
    const staffCanRead = (module: string) => permissions.includes(`${module}.read`) || permissions.includes(`${module}.write`);
    if (role === "rider") {
      listen("riders", query(collection(firestore, "riders"), where("userId", "==", user.uid)));
      listen("rentals", query(collection(firestore, "rentals"), where("riderUid", "==", user.uid)));
      listen("transactions", query(collection(firestore, "transactions"), where("riderUid", "==", user.uid)));
      listen("invoices", query(collection(firestore, "invoices"), where("riderUid", "==", user.uid)));
      listen("documents", query(collection(firestore, "documents"), where("userUid", "==", user.uid)));
      listen("motorcycles", query(collection(firestore, "motorcycles"), where("currentRiderUid", "==", user.uid)));
      listen("weeklyInspections", query(collection(firestore, "weeklyInspections"), where("riderUid", "==", user.uid)));
    } else if (role === "staff") {
      if (staffCanRead("motorcycles")) listen("motorcycles", collection(firestore, "motorcycles"));
      if (staffCanRead("motorcycles") || staffCanRead("rentals")) listen("weeklyInspections", collection(firestore, "weeklyInspections"));
      if (staffCanRead("riders") || staffCanRead("hr")) listen("riders", collection(firestore, "riders"));
      if (staffCanRead("rentals")) listen("rentals", collection(firestore, "rentals"));
      if (staffCanRead("maintenance")) listen("maintenanceRecords", collection(firestore, "maintenanceRecords"));
      if (staffCanRead("dueTasks")) listen("dueTasks", collection(firestore, "dueTasks"));
      if (staffCanRead("invoices")) listen("invoices", collection(firestore, "invoices"));
      if (staffCanRead("expenses")) { listen("expenseCategories", collection(firestore, "expenseCategories")); listen("recurringExpenses", collection(firestore, "recurringExpenses")); }
      if (staffCanRead("hr") || staffCanRead("payroll")) listen("employees", collection(firestore, "employees"));
      if (staffCanRead("hr")) listen("leaveRequests", collection(firestore, "leaveRequests"));
      else listen("leaveRequests", query(collection(firestore, "leaveRequests"), where("employeeUid", "==", user.uid)));
      if (staffCanRead("payroll")) listen("payrollRecords", collection(firestore, "payrollRecords"));
      else listen("payrollRecords", query(collection(firestore, "payrollRecords"), where("employeeUid", "==", user.uid)));
      if (staffCanRead("companyDocs")) listen("companyDocuments", collection(firestore, "companyDocuments"));
      if (staffCanRead("funding") || permissions.includes("finance.read")) { listen("fundingAgreements", collection(firestore, "fundingAgreements")); listen("fundingRepayments", collection(firestore, "fundingRepayments")); }
      const listenTransactionKind = (kind: "income" | "expense") => stops.push(onSnapshot(query(collection(firestore, "transactions"), where("kind", "==", kind)), snap => setRows(current => ({ ...current, transactions: [...current.transactions.filter(row => row.kind !== kind), ...snap.docs.map(item => ({ id: item.id, ...item.data() }))] })), e => setError(`transactions: ${e.code}`)));
      if (staffCanRead("payments") || permissions.includes("finance.read")) listenTransactionKind("income");
      if (staffCanRead("expenses") || permissions.includes("finance.read")) listenTransactionKind("expense");
      if (permissions.includes("users.read") || staffCanRead("hr")) stops.push(onSnapshot(collection(firestore, "profiles"), snap => setKnownUsers(snap.docs.map(item => ({ id: item.id, ...item.data() }))), e => setError(`profiles: ${e.code}`)));
    } else {
      const names: CollectionName[] = ["motorcycles", "rentals", "transactions", "invoices", "fundingAgreements", "fundingRepayments", "maintenanceRecords", "dueTasks", "expenseCategories", "recurringExpenses", "weeklyInspections", ...(role === "partner_admin" || role === "super_admin" ? ["riders", "documents"] as CollectionName[] : []), ...(role === "super_admin" ? ["employees", "leaveRequests", "payrollRecords", "companyDocuments"] as CollectionName[] : [])];
      names.forEach(name => listen(name, collection(firestore, name)));
      stops.push(onSnapshot(collection(firestore, "profiles"), snap => setKnownUsers(snap.docs.map(item => ({ id: item.id, ...item.data() }))), e => setError(`profiles: ${e.code}`)));
    }
    if (role !== "rider" && (role !== "staff" || staffCanRead("settings") || permissions.includes("finance.read"))) stops.push(onSnapshot(doc(firestore, "businessSettings", "default"), snap => setSettings(snap.exists() ? { id: snap.id, ...snap.data() } : null), e => setError(`businessSettings: ${e.code}`)));
    return () => stops.forEach(stop => stop());
  }, [user, role, permissions]);

  if (!user || !role || !db) return null;
  const firestore = db;
  const fileStorage = storage;
  const currentUser = user;
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "partner_admin" || isSuperAdmin;
  const staffCanRead = (module: string) => permissions.includes(`${module}.read`) || permissions.includes(`${module}.write`);
  const canManageTeamAccess = isAdmin || (role === "staff" && permissions.includes("hr.write"));
  function canManageModule(module: string) {
    if (module === "companyDocs") return isSuperAdmin || (role === "staff" && permissions.includes("companyDocs.write"));
    if (["hr", "payroll"].includes(module)) return isSuperAdmin || (role === "staff" && permissions.includes(`${module}.write`));
    return isAdmin || (role === "staff" && permissions.includes(`${module}.write`)) || (role === "partner_finance" && ["payments", "expenses", "expenseCategories", "recurringExpenses"].includes(module));
  }
  const navPermission: Partial<Record<Tab, string>> = { Overview: "overview", Motorcycles: "motorcycles", Riders: "riders", Rentals: "rentals", Payments: "payments", Expenses: "expenses", Invoices: "invoices", "Funding repayment": "funding", "Profit & distributions": "finance", Maintenance: "maintenance", "Due tasks": "dueTasks", Reports: "reports", Settings: "settings", "Expense categories": "expenses", "Recurring expenses": "expenses", HR: "hr", Payroll: "payroll", "Company documents": "companyDocs", "Team access": "hr" };
  const visibleNav = role === "rider" ? nav.filter(n => ["Overview", "My motorcycle", "Rentals", "Payments", "Invoices", "Documents"].includes(n.label)) : role === "partner_finance" ? nav.filter(n => !["Documents", "Riders", "Team access", "HR", "Payroll", "Company documents", "My motorcycle"].includes(n.label)) : role === "partner_admin" ? nav.filter(n => !["HR", "Payroll", "Company documents", "My motorcycle"].includes(n.label)) : role === "staff" ? nav.filter(n => n.label !== "Documents" && n.label !== "My motorcycle" && (n.label === "Team access" ? permissions.includes("hr.write") : staffCanRead(navPermission[n.label] ?? ""))) : nav.filter(n => n.label !== "My motorcycle");
  const visibleNavGroups = navGroups.map(group => ({ ...group, items: visibleNav.filter(item => group.tabs.includes(item.label)) })).filter(group => group.items.length > 0);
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
    if (role === "rider" || (role === "staff" && !permissions.includes("audit.write"))) return;
    try { await addDoc(collection(firestore, "auditLogs"), { actorUid: currentUser.uid, action, entity, entityId: id, createdAt: serverTimestamp() }); }
    catch { setError("The change saved, but its audit event could not be written."); }
  }
  async function persistInvoicePdf(invoiceId: string) {
    const saved = await saveInvoicePdfToDrive(await currentUser.getIdToken(), invoiceId);
    await updateDoc(doc(firestore, "invoices", invoiceId), { driveFileId: saved.driveFileId, driveUrl: saved.driveUrl, pdfName: saved.name, pdfSavedAt: Timestamp.now() });
    await log("save_pdf", "invoices", invoiceId);
  }
  async function createChargeInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isAdmin) return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget);
    const riderId = String(form.get("riderId") || ""); const kind = String(form.get("kind") || "other_charge");
    const description = String(form.get("description") || "").trim(); const amount = Number(form.get("amount"));
    const dueDate = String(form.get("dueDate") || ""); const arrangementUntil = String(form.get("arrangementUntil") || "");
    try {
      const rider = rows.riders.find(item => item.id === riderId);
      if (!rider || typeof rider.userId !== "string") throw new Error("Select a rider linked to an account.");
      if (!description || !(amount > 0) || !Number.isFinite(amount) || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || new Date(String(dueDate) + "T00:00:00Z").getUTCDay() !== 3) throw new Error("Enter a description, positive amount, and a Wednesday due date.");
      if (arrangementUntil && (!/^\d{4}-\d{2}-\d{2}$/.test(arrangementUntil) || arrangementUntil < dueDate)) throw new Error("Arrangement date must be on or after the invoice due date.");
      const invoiceRef = doc(collection(firestore, "invoices"));
      const invoiceNumber = createInvoiceNumber(dueDate);
      await setDoc(invoiceRef, { invoiceNumber, kind, riderUid: rider.userId, riderId, description, amount, issueDate: joburgDate(new Date()), dueDate, dueAt: Timestamp.fromDate(wednesdayDueAt(dueDate)), dueTime: "20:00", lateFeePerDay: 50, ...(arrangementUntil ? { arrangementUntil } : {}), status: "due", createdBy: currentUser.uid, createdAt: serverTimestamp() });
      await persistInvoicePdf(invoiceRef.id);
      await log("create", "invoices", invoiceRef.id); setFormOpen(false); setToast(`Invoice ${invoiceNumber} generated and saved in Drive.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create invoice."); }
    finally { setBusy(false); }
  }
  async function markInvoicePaid(invoice: Row) {
    if (!isAdmin || invoice.status !== "due") return;
    setBusy(true); setError("");
    try {
      const now = Timestamp.now(); const batch = writeBatch(firestore);
      const paidAmount = Number(invoice.totalDue ?? invoice.amount);
      const invoiceRef = doc(firestore, "invoices", invoice.id);
      const receiptRef = doc(collection(firestore, "transactions"));
      if (!(paidAmount > 0)) throw new Error("Invoice amount is invalid.");
      batch.update(invoiceRef, { status: "paid", paidAt: now, paidByUid: currentUser.uid, paidAmount, receiptTransactionId: receiptRef.id });
      batch.set(receiptRef, { reference: String(invoice.invoiceNumber), kind: "income", category: invoice.kind === "rental_weekly" ? "Rental income" : "Rider invoice", description: `Paid invoice ${String(invoice.invoiceNumber)}: ${text(invoice.description)}`, amount: paidAmount, status: "confirmed", invoiceId: invoice.id, riderUid: invoice.riderUid, riderId: invoice.riderId, linkedEntityType: "rider", linkedEntityId: invoice.riderId, linkedEntityName: invoice.riderName ?? riderLabel(rows.riders.find(item => item.id === invoice.riderId)), createdBy: currentUser.uid, confirmedBy: currentUser.uid, createdAt: now, confirmedAt: now });
      await batch.commit();
      await log("mark_paid", "invoices", invoice.id);
      void persistInvoicePdf(invoice.id).catch(e => setError(e instanceof Error ? `Invoice marked paid; PDF refresh failed: ${e.message}` : "Invoice marked paid; PDF refresh failed."));
      setToast(`Invoice ${text(invoice.invoiceNumber)} marked paid and recorded as received.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not mark invoice paid."); }
    finally { setBusy(false); }
  }
  async function saveInvoiceArrangement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isAdmin || !invoiceArrangement) return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget); const arrangementUntil = String(form.get("arrangementUntil") || "");
    try {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(arrangementUntil) || arrangementUntil < String(invoiceArrangement.dueDate)) throw new Error("Choose an extension date on or after the invoice due date.");
      await updateDoc(doc(firestore, "invoices", invoiceArrangement.id), { arrangementUntil, arrangementByUid: currentUser.uid, arrangementRecordedAt: Timestamp.now() });
      await log("set_arrangement", "invoices", invoiceArrangement.id); setInvoiceArrangement(null); setToast("Payment arrangement saved. Late fees are paused through the agreed date.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save payment arrangement."); }
    finally { setBusy(false); }
  }
  async function generateWeeklyInvoice(rental: Row, dueDate: string) {
    if (!currentUser || (role !== "rider" && !isAdmin) || rental.status !== "active" || rental.agreementStatus !== "accepted") return;
    const ownerUid = String(rental.riderUid ?? "");
    if (role === "rider" && ownerUid !== currentUser.uid) return;
    const invoiceId = rentalInvoiceId(rental.id, dueDate);
    const invoiceRef = doc(firestore, "invoices", invoiceId);
    setBusy(true); setError("");
    try {
      let created = false;
      await runTransaction(firestore, async transaction => {
        const existing = await transaction.get(invoiceRef);
        if (existing.exists()) return;
        const dueAt = wednesdayDueAt(dueDate);
        transaction.set(invoiceRef, { invoiceNumber: createInvoiceNumber(dueDate), kind: "rental_weekly", riderUid: ownerUid, riderId: rental.riderId, rentalId: rental.id, description: `Weekly motorcycle rental · ${text(rental.motorcycleLabelSnapshot)}`, amount: Number(rental.weeklyRate), issueDate: joburgDate(new Date()), dueDate, dueAt: Timestamp.fromDate(dueAt), dueTime: "20:00", lateFeePerDay: 50, status: "due", createdBy: currentUser.uid, createdAt: serverTimestamp() });
        created = true;
      });
      await persistInvoicePdf(invoiceId);
      setToast(`${created ? "Invoice generated" : "Invoice PDF refreshed"} and saved to Google Drive.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not generate the invoice PDF."); }
    finally { setBusy(false); }
  }
  async function saveGeneric(event: FormEvent<HTMLFormElement>, spec: NonNullable<typeof specs[Tab]>) {
    event.preventDefault(); const moduleName = tab === "Funding repayment" ? "funding" : ["Expense categories", "Recurring expenses"].includes(tab) ? "expenses" : tab.toLowerCase(); if (!canManageModule(moduleName)) return; setBusy(true); setError("");
    const f = new FormData(event.currentTarget); const data: Record<string, unknown> = {};
    try {
      spec.fields.forEach(field => { const v = String(f.get(field.name) ?? "").trim(); if (v || field.required) { const parsed = field.type === "number" ? Number(v) : v; if (field.type === "number" && (!Number.isFinite(parsed) || (field.min !== undefined && Number(parsed) < field.min))) throw new Error(`${field.label} is invalid.`); data[field.name] = parsed; } });
      if (spec.collection === "recurringExpenses") {
        const category = rows.expenseCategories.find(item => item.id === data.categoryId && item.status === "active");
        if (!category) throw new Error("Select an active expense category.");
        if (typeof data.nextDueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.nextDueDate)) throw new Error("Choose a valid next due date.");
        data.categoryName = category.name;
      }
      const target = editing ? doc(firestore, spec.collection, editing.id) : doc(collection(firestore, spec.collection));
      if (spec.collection === "rentals") {
        const motorcycleId = String(data.motorcycleId ?? editing?.motorcycleId ?? "");
        const riderId = String(data.riderId ?? editing?.riderId ?? "");
        const motorcycle = rows.motorcycles.find(row => row.id === motorcycleId);
        const rider = rows.riders.find(row => row.id === riderId);
        if (!motorcycle || !rider) throw new Error("Select an existing motorcycle and rider.");
        const riderUid = typeof rider.userId === "string" ? rider.userId : "";
        if (!riderUid) throw new Error("Add this rider’s Firebase account UID to their rider profile before creating a rental.");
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
          // Clear old acceptance fields only when reissuing an existing rental.
          // New rentals use Transaction.set(), which rejects deleteField() sentinels.
          if (editing) {
            rentalData.agreementAcceptedAt = deleteField();
            rentalData.acceptedByUid = deleteField();
            rentalData.signedName = deleteField();
          }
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
          else if (newStatus === "completed" || newStatus === "cancelled") transaction.update(motorcycleRef, { status: "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), currentRiderUid: deleteField(), currentRentalId: deleteField(), updatedAt: serverTimestamp() });
          if (previousRef && previousMotorcycle?.exists()) transaction.update(previousRef, { status: "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), currentRiderUid: deleteField(), currentRentalId: deleteField(), updatedAt: serverTimestamp() });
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
    const moduleName = name === "motorcycles" ? "motorcycles" : name === "riders" ? "riders" : name === "rentals" ? "rentals" : name === "maintenanceRecords" ? "maintenance" : name === "dueTasks" ? "dueTasks" : name === "expenseCategories" || name === "recurringExpenses" ? "expenses" : name === "employees" || name === "leaveRequests" ? "hr" : name === "payrollRecords" ? "payroll" : name === "companyDocuments" ? "companyDocs" : "";
    if (!moduleName || !canManageModule(moduleName) || !confirm("Delete this record? This cannot be undone.")) return;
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
    event.preventDefault(); if (role !== "rider" && !canManageModule(kind === "income" ? "payments" : "expenses")) return; setBusy(true); const f = new FormData(event.currentTarget);
    const amount = Number(f.get("amount")); const description = String(f.get("description") ?? "").trim(); const comments = String(f.get("comments") ?? "").trim();
    try {
      if (!(amount > 0) || !Number.isFinite(amount) || !description) throw new Error("Enter a description and positive amount.");
      const frequency = kind === "expense" ? String(f.get("frequency") || "once") : "once";
      const categoryId = kind === "expense" ? String(f.get("categoryId") || "") : "";
      const expenseCategory = kind === "expense" ? rows.expenseCategories.find(item => item.id === categoryId && item.status === "active") : undefined;
      if (kind === "expense" && !expenseCategory) throw new Error("Select an active expense category.");
      if (kind === "expense" && frequency !== "once") {
        const nextDueDate = String(f.get("nextDueDate") || "");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) throw new Error("Choose a valid next due date.");
        const schedule = await addDoc(collection(firestore, "recurringExpenses"), { description, categoryId, categoryName: expenseCategory?.name, taxTreatment: expenseCategory?.taxTreatment ?? "needs_review", amount, frequency, nextDueDate, status: "active", createdBy: currentUser.uid, createdAt: serverTimestamp() });
        await log("create_reminder", "recurringExpenses", schedule.id); setToast("Recurring expense reminder saved. No payment or expense transaction was recorded."); setFormOpen(false); return;
      }
      const linkedEntityType = role === "rider" ? "rider" : String(f.get("linkedEntityType") || "general");
      const linkedEntityId = role === "rider" ? currentUser.uid : String(f.get("linkedEntityId") || "");
      let linkedEntityName = role === "rider" ? (profileName || currentUser.displayName || currentUser.email || "Rider") : "";
      let riderUid = role === "rider" ? currentUser.uid : "";
      if (role === "rider") {
        // Rider payment submissions are always linked to the signed-in account.
      } else if (linkedEntityType === "motorcycle") {
        const bike = rows.motorcycles.find(item => item.id === linkedEntityId);
        if (!bike) throw new Error("Select a motorcycle to link this record to.");
        linkedEntityName = motorcycleLabelForForm(bike);
      } else if (linkedEntityType === "rider" || linkedEntityType === "user") {
        const linkedUser = knownUsers.find(item => item.id === linkedEntityId && (linkedEntityType !== "rider" || item.role === "rider"));
        if (!linkedUser) throw new Error(`Select a ${linkedEntityType === "rider" ? "rider" : "user"} to link this record to.`);
        linkedEntityName = text(linkedUser.fullName) || "User";
        if (linkedUser.role === "rider") riderUid = linkedUser.id;
      } else if (linkedEntityType !== "general") throw new Error("Choose a valid link type.");
      if (linkedEntityType === "general" && !comments) throw new Error("Add a comment explaining this general payment or expense.");
      if (comments.length > 2000) throw new Error("Keep comments under 2,000 characters.");
      const linkData = { linkedEntityType, ...(linkedEntityType === "general" ? {} : { linkedEntityId, linkedEntityName }), ...(riderUid ? { riderUid } : {}) };
      const transactionDate = String(f.get("transactionDate") || "");
      const counterparty = String(f.get("counterparty") || "").trim();
      const sourceDocumentNumber = String(f.get("sourceDocumentNumber") || "").trim();
      const vatAmountRaw = String(f.get("vatAmount") || "");
      const vatAmount = vatAmountRaw ? Number(vatAmountRaw) : null;
      const vatEvidence = String(f.get("vatEvidence") || "not_recorded");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(transactionDate)) throw new Error("Enter the transaction date shown by the source record.");
      if (counterparty.length > 160 || sourceDocumentNumber.length > 100) throw new Error("Keep supplier and source reference fields within their length limits.");
      if (vatAmount !== null && (!Number.isFinite(vatAmount) || vatAmount < 0 || vatAmount > amount)) throw new Error("Enter a VAT amount from zero up to the transaction amount.");
      const created = await addDoc(collection(firestore, "transactions"), { reference: `${kind === "income" ? "PAY" : "EXP"}-${crypto.randomUUID()}`, kind, category: String(expenseCategory?.name ?? f.get("category") ?? "Rental income"), ...(expenseCategory ? { categoryId: expenseCategory.id, taxTreatment: expenseCategory.taxTreatment ?? "needs_review" } : {}), description, transactionDate, ...(counterparty ? { counterparty } : {}), ...(sourceDocumentNumber ? { sourceDocumentNumber } : {}), ...(vatAmount !== null ? { vatAmount } : {}), vatEvidence, ...(comments ? { comments } : {}), amount, status: "pending", ...linkData, createdBy: currentUser.uid, createdAt: serverTimestamp() });
      await log("capture", "transactions", created.id);
      setToast("Saved as pending until an administrator confirms it."); setFormOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save transaction."); } finally { setBusy(false); }
  }
  async function savePayrollRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!canManageModule("payroll")) return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget);
    try {
      const employee = rows.employees.find(item => item.id === String(form.get("employeeRecordId") ?? "") && item.status === "active");
      const payPeriod = String(form.get("payPeriod") ?? ""); const payDate = String(form.get("payDate") ?? "");
      if (!employee || !/^\d{4}-\d{2}$/.test(payPeriod) || !/^\d{4}-\d{2}-\d{2}$/.test(payDate)) throw new Error("Choose an active employee or contractor and enter a valid pay period and pay date.");
      const amounts: PayrollAmounts = { gross: Number(form.get("gross")), paye: Number(form.get("paye")), employeeUif: Number(form.get("employeeUif")), employerUif: Number(form.get("employerUif")), sdl: Number(form.get("sdl")), otherDeductions: Number(form.get("otherDeductions") || 0) };
      const netPay = calculatePayrollNet(amounts);
      if (Object.values(amounts).some(value => !Number.isFinite(value) || value < 0)) throw new Error("Enter valid non-negative payroll amounts.");
      const payrollId = `${employee.id}_${payPeriod}`;
      const payrollRef = doc(firestore, "payrollRecords", payrollId);
      await runTransaction(firestore, async transaction => {
        const existing = await transaction.get(payrollRef);
        if (existing.exists()) throw new Error("A payroll preparation record already exists for this person and pay period.");
        transaction.set(payrollRef, { employeeRecordId: employee.id, ...(typeof employee.userUid === "string" ? { employeeUid: employee.userUid } : {}), employeeName: String(employee.fullName ?? ""), workerType: employee.employmentType === "contractor" ? "contractor" : "employee", payPeriod, payDate, ...amounts, netPay, status: "draft", createdBy: currentUser.uid, createdAt: serverTimestamp() });
      });
      await log("create_payroll_workpaper", "payrollRecords", payrollId);
      setFormOpen(false); setToast("Internal payroll preparation record saved. Review it with your payroll practitioner; this does not submit an EMP201, EMP501 or employee certificate to SARS.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save payroll preparation record."); }
    finally { setBusy(false); }
  }
  async function updatePayrollStatus(row: Row, status: "approved" | "paid") {
    if (!canManageModule("payroll") || (status === "approved" && row.status !== "draft") || (status === "paid" && row.status !== "approved")) return;
    setBusy(true);
    try {
      const fields = status === "approved" ? { status, approvedBy: currentUser.uid, approvedAt: Timestamp.now() } : { status, paidBy: currentUser.uid, paidAt: Timestamp.now() };
      await updateDoc(doc(firestore, "payrollRecords", row.id), { ...fields, updatedAt: Timestamp.now() });
      await log(status, "payrollRecords", row.id); setToast(status === "approved" ? "Payroll workpaper approved internally." : "Payroll payment marked as paid internally.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update payroll record."); }
    finally { setBusy(false); }
  }
  async function createDueTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!canManageModule("dueTasks")) return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget);
    try {
      const title = String(form.get("title") ?? "").trim(); const dueDate = String(form.get("dueDate") ?? "");
      const description = String(form.get("description") ?? "").trim(); const linkType = String(form.get("linkType") ?? "general"); const linkId = String(form.get("linkedEntityId") ?? "");
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error("Enter a task name and a valid due date.");
      let linkedEntityName = "";
      if (linkType === "motorcycle") { const bike = rows.motorcycles.find(item => item.id === linkId); if (!bike) throw new Error("Select a motorcycle."); linkedEntityName = motorcycleLabelForForm(bike); }
      else if (linkType === "rider" || linkType === "user") { const linkedUser = knownUsers.find(item => item.id === linkId && (linkType !== "rider" || item.role === "rider")); if (!linkedUser) throw new Error(`Select a ${linkType === "rider" ? "rider" : "user"}.`); linkedEntityName = text(linkedUser.fullName) || "User"; }
      else if (linkType !== "general") throw new Error("Choose a valid task link.");
      const data = { title, description, dueDate, status: "open", linkType, ...(linkType === "general" ? {} : { linkedEntityId: linkId, linkedEntityName }), createdBy: currentUser.uid, createdAt: serverTimestamp() };
      const created = await addDoc(collection(firestore, "dueTasks"), data); await log("create", "dueTasks", created.id);
      setToast("Due task added."); setFormOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add due task."); } finally { setBusy(false); }
  }
  async function completeDueTask(row: Row) {
    if (!canManageModule("dueTasks") || row.status !== "open") return;
    setBusy(true);
    try { await updateDoc(doc(firestore, "dueTasks", row.id), { status: "completed", completedBy: currentUser.uid, completedAt: Timestamp.now() }); await log("complete", "dueTasks", row.id); setToast("Due task completed."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not complete this task."); }
    finally { setBusy(false); }
  }
  async function saveTeamAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!isAdmin) return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim(); const email = String(form.get("email") ?? "").trim().toLowerCase(); const jobTitle = String(form.get("jobTitle") ?? "").trim();
    const allowedPermissions = new Set(ACCESS_MODULES.flatMap(module => [`${module.key}.read`, `${module.key}.write`]));
    const selectedPermissions = form.getAll("permission").map(String).filter(permission => allowedPermissions.has(permission));
    try {
      if (!fullName || !jobTitle || (!editingTeamMember && !/^\S+@\S+\.\S+$/.test(email))) throw new Error("Enter a name, job title, and valid email address.");
      if (!editingTeamMember && selectedPermissions.length === 0) throw new Error("Grant at least one module permission to create this account.");
      if (editingTeamMember) {
        if (editingTeamMember.role !== "staff") throw new Error("Only staff module permissions can be changed here. Rider and partner roles are managed through their dedicated workflows.");
        await updateDoc(doc(firestore, "profiles", editingTeamMember.id), { fullName, jobTitle, permissions: selectedPermissions, updatedBy: currentUser.uid, updatedAt: serverTimestamp() });
        await log("update_access", "profiles", editingTeamMember.id);
        setToast(selectedPermissions.length ? "Staff access updated." : "Staff access removed from all modules.");
      } else {
        const secondaryApp = initializeApp(firebaseConfig, `staff-provision-${crypto.randomUUID()}`);
        const secondaryAuth = getAuth(secondaryApp);
        try {
          const account = await createUserWithEmailAndPassword(secondaryAuth, email, `${crypto.randomUUID()}Aa1!`);
          try {
            const authenticationEmail = account.user.email;
            if (!authenticationEmail) throw new Error("Firebase Authentication did not return an email for this account.");
            await setDoc(doc(firestore, "profiles", account.user.uid), { fullName, email: authenticationEmail, jobTitle, role: "staff", permissions: selectedPermissions, createdBy: currentUser.uid, createdAt: serverTimestamp() });
          } catch (error) {
            await deleteUser(account.user);
            throw error;
          }
          let resetSent = true;
          try { await sendPasswordResetEmail(secondaryAuth, email); } catch { resetSent = false; }
          setToast(resetSent ? `Staff account created. A password setup email was sent to ${email}.` : `Staff account created, but Firebase could not send a password setup email. Send a password reset from Firebase Console for ${email}.`);
          await log("create_staff", "profiles", account.user.uid);
        } finally {
          if (secondaryAuth.currentUser) await signOut(secondaryAuth);
          await deleteApp(secondaryApp);
        }
      }
      setFormOpen(false); setEditingTeamMember(null);
    } catch (error) { setError(error instanceof Error ? error.message : "Could not save staff access."); }
    finally { setBusy(false); }
  }
  async function saveHrTeamProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (role !== "staff" || !permissions.includes("hr.write") || editingTeamProfile?.role !== "staff") return;
    setBusy(true); setError(""); const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim(); const jobTitle = String(form.get("jobTitle") ?? "").trim();
    try {
      if (!fullName || !jobTitle) throw new Error("Enter the team member’s name and job title.");
      await updateDoc(doc(firestore, "profiles", editingTeamProfile.id), { fullName, jobTitle, updatedBy: currentUser.uid, updatedAt: serverTimestamp() });
      await log("update_hr_profile", "profiles", editingTeamProfile.id);
      setToast("Team member profile updated. HR cannot change portal roles or module permissions."); setEditingTeamProfile(null); setFormOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update team member."); }
    finally { setBusy(false); }
  }
  async function sendTeamPasswordReset(member: Row) {
    if (!canManageTeamAccess || !auth) return;
    const email = text(member.email).trim();
    if (!email) { setError("This profile has no saved Firebase Authentication email. Ask the user to sign in or correct their account email first."); return; }
    setBusy(true); setError("");
    try {
      await sendPasswordResetEmail(auth, email);
      await log("send_password_reset", "profiles", member.id);
      setToast(`Firebase sent a password reset email to ${email}.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not send the password reset email."); }
    finally { setBusy(false); }
  }
  async function decide(row: Row, status: "confirmed" | "rejected") {
    if (!isAdmin) return; setBusy(true);
    try { await updateDoc(doc(firestore, "transactions", row.id), { status, confirmedBy: currentUser.uid, confirmedAt: Timestamp.now() }); await log(status, "transactions", row.id); setToast(status === "confirmed" ? "Receipt confirmed." : "Transaction rejected."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update transaction."); } finally { setBusy(false); }
  }
  async function createFunding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!canManageModule("funding")) return; setBusy(true); const f = new FormData(event.currentTarget);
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
    if (!canManageModule("funding")) return;
    setBusy(true);
    try { await updateDoc(doc(firestore, "fundingRepayments", row.id), { status, ...(status === "paid" ? { paidAt: new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()) } : {}) }); await log(status, "fundingRepayments", row.id); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update repayment."); }
    finally { setBusy(false); }
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!canManageModule("settings")) return; setBusy(true); const f = new FormData(event.currentTarget);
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
      let firstInvoiceId: string | null = null;
      let firstInvoice: Record<string, unknown> | null = null;
      await runTransaction(firestore, async transaction => {
        const liveRental = await transaction.get(rentalRef);
        if (!liveRental.exists()) throw new Error("This rental agreement is no longer available.");
        const data = liveRental.data();
        if (data.riderUid !== currentUser.uid || data.status !== "pending_acceptance" || data.agreementStatus !== "pending") throw new Error("This agreement is no longer awaiting your response.");
        const motorcycleRef = doc(firestore, "motorcycles", String(data.motorcycleId));
        const motorcycle = await transaction.get(motorcycleRef);
        if (!motorcycle.exists() || motorcycle.data().reservedRentalId !== rental.id || motorcycle.data().reservedForUid !== currentUser.uid) throw new Error("The motorcycle reservation no longer matches this agreement.");
        const acceptedAt = Timestamp.now();
        if (accepted) {
          const dueDate = nextWednesdayDate(acceptedAt.toDate());
          firstInvoiceId = rentalInvoiceId(rental.id, dueDate);
          firstInvoice = { invoiceNumber: createInvoiceNumber(dueDate), kind: "rental_weekly", riderUid: currentUser.uid, riderId: data.riderId, rentalId: rental.id, description: `Weekly motorcycle rental · ${text(data.motorcycleLabelSnapshot) || text(data.agreementReference)}`, amount: Number(data.weeklyRate), issueDate: joburgDate(acceptedAt.toDate()), dueDate, dueAt: Timestamp.fromDate(wednesdayDueAt(dueDate)), dueTime: "20:00", lateFeePerDay: 50, status: "due", createdBy: currentUser.uid, createdAt: acceptedAt };
        }
        transaction.update(rentalRef, accepted ? { status: "active", agreementStatus: "accepted", acceptedByUid: currentUser.uid, signedName, agreementAcceptedAt: acceptedAt, updatedAt: serverTimestamp() } : { status: "cancelled", agreementStatus: "declined", declinedByUid: currentUser.uid, agreementDeclinedAt: acceptedAt, updatedAt: serverTimestamp() });
        transaction.update(motorcycleRef, accepted ? { status: "rented", currentRiderUid: currentUser.uid, currentRentalId: rental.id, reservedForUid: deleteField(), reservedRentalId: deleteField(), updatedAt: serverTimestamp() } : { status: "available", reservedForUid: deleteField(), reservedRentalId: deleteField(), updatedAt: serverTimestamp() });
      });
      let invoiceWarning = "";
      if (accepted && firstInvoiceId && firstInvoice) {
        try {
          // Keep invoice creation outside the acceptance transaction. This lets
          // the rental and motorcycle transition succeed independently, while
          // invoice rules can validate against the now-active rental state.
          await setDoc(doc(firestore, "invoices", firstInvoiceId), firstInvoice);
          try { await persistInvoicePdf(firstInvoiceId); }
          catch (e) { invoiceWarning = e instanceof Error ? ` Invoice created; saving its PDF to Drive failed: ${e.message}` : " Invoice created; saving its PDF to Drive failed. Retry from Invoices."; }
        } catch (e) {
          invoiceWarning = e instanceof Error ? ` First invoice could not be created: ${e.message}` : " First invoice could not be created. Generate it from Invoices.";
        }
      }
      await log(accepted ? "accept_agreement" : "decline_agreement", "rentals", rental.id);
      let notificationNote = "";
      try { await sendEmailNotification({ token: await currentUser.getIdToken(), event: accepted ? "rental_agreement_accepted" : "rental_agreement_declined", entityId: rental.id }); }
      catch { notificationNote = " The partner email could not be sent."; }
      setAgreementToReview(null); setSignatureName(""); setToast(`${accepted ? (invoiceWarning ? "Agreement accepted." : "Agreement accepted. Your first weekly invoice was generated for the next Wednesday at 20:00.") : "Agreement declined. Rental was cancelled."}${invoiceWarning}${notificationNote}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your agreement response."); }
    finally { setBusy(false); }
  }
  async function scheduleCollectionAppointment(event: FormEvent<HTMLFormElement>, rental: Row) {
    event.preventDefault();
    if (!isAdmin || rental.status !== "active" || rental.agreementStatus !== "accepted") return;
    const form = new FormData(event.currentTarget);
    const appointmentValue = String(form.get("collectionAppointmentAt") || "");
    const location = String(form.get("collectionLocation") || "").trim();
    const instructions = String(form.get("collectionInstructions") || "").trim();
    const appointmentAt = new Date(appointmentValue.length === 16 ? `${appointmentValue}:00+02:00` : appointmentValue);
    if (!appointmentValue || Number.isNaN(appointmentAt.getTime()) || appointmentAt.getTime() <= Date.now()) {
      setError("Choose a future collection date and time."); return;
    }
    if (!location) { setError("Enter the collection location."); return; }
    setBusy(true); setError("");
    try {
      const update = { collectionAppointmentAt: Timestamp.fromDate(appointmentAt), collectionLocation: location, collectionInstructions: instructions, collectionAppointmentSetBy: currentUser.uid, collectionAppointmentUpdatedAt: serverTimestamp() };
      await updateDoc(doc(firestore, "rentals", rental.id), update);
      setSelectedRecord(current => current?.row.id === rental.id ? { ...current, row: { ...current.row, ...update, collectionAppointmentUpdatedAt: Timestamp.now() } } : current);
      let note = "";
      try { await sendEmailNotification({ token: await currentUser.getIdToken(), event: "rental_collection_scheduled", entityId: rental.id }); }
      catch (e) { note = e instanceof Error ? ` Appointment saved, but rider email failed: ${e.message}` : " Appointment saved, but rider email failed."; }
      setAppointmentRental(null);
      setToast(`Collection appointment saved.${note}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save the collection appointment."); }
    finally { setBusy(false); }
  }
  async function syncActiveRentalMotorcycles() {
    if (!isAdmin) return;
    setBusy(true); setError("");
    try {
      const activeRentals = rentalRows.filter(rental => rental.status === "active" && rental.agreementStatus === "accepted" && typeof rental.motorcycleId === "string" && typeof rental.riderUid === "string");
      await Promise.all(activeRentals.map(rental => updateDoc(doc(firestore, "motorcycles", String(rental.motorcycleId)), { status: "rented", currentRiderUid: rental.riderUid, currentRentalId: rental.id, updatedAt: serverTimestamp() })));
      setToast(`Synced ${activeRentals.length} active rental motorcycle assignment${activeRentals.length === 1 ? "" : "s"}.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sync active motorcycle assignments."); }
    finally { setBusy(false); }
  }
  async function submitWeeklyBikeInspection(event: FormEvent<HTMLFormElement>, bike: Row, rental: Row, weekEnding: string) {
    event.preventDefault();
    if (role !== "rider") { setError("Sign in with the rider account linked to this motorcycle to submit its weekly check-in."); return; }
    if (rental.status !== "active" || rental.agreementStatus !== "accepted" || rental.riderUid !== currentUser.uid) { setError("This check-in is not linked to your active accepted rental. Refresh the page or contact an administrator."); return; }
    if (!rental.id || !rental.riderId || !bike.id) { setError("The rental is missing its rider or motorcycle link. Contact an administrator to repair the assignment."); return; }
    if (weekEnding !== nextInspectionSunday()) { setError("The Sunday 18:00 deadline passed. Submit for the next Sunday check-in."); return; }
    const form = new FormData(event.currentTarget);
    const odometerKm = Number(form.get("odometerKm"));
    const photos = form.getAll("inspectionPhotos").filter((file): file is File => file instanceof File && file.size > 0);
    if (!Number.isInteger(odometerKm) || odometerKm < 0) { setError("Enter the odometer reading as a whole number of kilometres."); return; }
    if (photos.length < 2 || photos.length > 6) { setError("Capture or choose between 2 and 6 inspection photos."); return; }
    if (photos.some(file => !["image/jpeg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024)) { setError("Each inspection photo must be a JPG or PNG up to 10 MB."); return; }
    setBusy(true); setError("");
    try {
      const uploaded = [];
      for (const file of photos) uploaded.push(await uploadPrivateDriveFile({ endpoint: DRIVE_UPLOAD_ENDPOINT, token: await currentUser.getIdToken(), ownerUid: bike.id, ownerType: "inspection", rentalId: rental.id, documentType: "inspection", file }));
      const inspectionId = `${rental.id}_${weekEnding}`;
      await setDoc(doc(firestore, "weeklyInspections", inspectionId), {
        riderUid: currentUser.uid, riderId: rental.riderId, riderName: profileName || currentUser.displayName || currentUser.email || "Rider", rentalId: rental.id, motorcycleId: bike.id,
        motorcycleLabel: motorcycleLabelForForm(bike), weekEnding, odometerKm,
        photoDriveFileIds: uploaded.map(file => file.driveFileId), photoDriveUrls: uploaded.map(file => file.driveUrl), photoNames: uploaded.map(file => file.name),
        status: "submitted", submittedAt: Timestamp.now(), createdAt: serverTimestamp(), createdBy: currentUser.uid,
      });
      setToast(`Odometer reading and ${uploaded.length} inspection photos submitted for Sunday ${weekEnding}.`);
      setSelectedRiderBike(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not submit the weekly motorcycle inspection."); }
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
  function openDueItem(item: Row) {
    const source = item.sourceRow as Row | undefined;
    if (!source) return;
    if (item.sourceType === "motorcycle") { setTab("Motorcycles"); setSelectedBike(source); }
    else if (item.sourceType === "rider") { setTab("Riders"); setSelectedRider(source); }
    else if (item.sourceType === "rental") { setTab("Rentals"); setSelectedRecord({ title: "Rental contract", row: source, collection: "rentals" }); }
    else if (item.sourceType === "maintenance") { setTab("Maintenance"); setSelectedRecord({ title: "Maintenance record", row: source, collection: "maintenanceRecords" }); }
    else setSelectedRecord({ title: "Due task", row: source, collection: "dueTasks" });
  }

  const spec = specs[tab];
  const motorcycleLabel = (bike: Row | undefined) => bike ? motorcycleLabelForForm(bike) : "Motorcycle unavailable";
  const riderLabel = (rider: Row | undefined) => rider ? text(rider.fullName) : "Rider unavailable";
  const rentalRows: Row[] = rows.rentals.map(row => ({ ...row, motorcycleLabel: typeof row.motorcycleLabelSnapshot === "string" ? row.motorcycleLabelSnapshot : motorcycleLabel(rows.motorcycles.find(bike => bike.id === row.motorcycleId)), riderLabel: riderLabel(rows.riders.find(rider => rider.id === row.riderId)) }));
  const maintenanceRows: Row[] = rows.maintenanceRecords.map(row => ({ ...row, motorcycleLabel: motorcycleLabel(rows.motorcycles.find(bike => bike.id === row.motorcycleId)) }));
  const currentRiderRental = rentalRows.find(row => ["active", "pending_acceptance"].includes(String(row.status))) ?? rentalRows[0];
  const riderAssignedBike = role === "rider" && currentRiderRental?.status === "active" && currentRiderRental.agreementStatus === "accepted"
    ? rows.motorcycles.find(bike => bike.id === currentRiderRental.motorcycleId && bike.currentRentalId === currentRiderRental.id && bike.currentRiderUid === currentUser.uid) ?? motorcycleSnapshotFromRental(currentRiderRental, currentUser.uid)
    : undefined;
      const selectedBikeRental = selectedBike ? rentalRows.find(row => row.motorcycleId === selectedBike.id && ["active", "pending_acceptance"].includes(String(row.status))) : undefined;
  const selectedBikeRider = selectedBikeRental ? rows.riders.find(rider => rider.id === selectedBikeRental.riderId) : undefined;
  const repaymentRows = rows.fundingRepayments.map(row => ({ ...row, agreementName: text(rows.fundingAgreements.find(agreement => agreement.id === row.agreementId)?.funderName) }));
  const isUpcoming = (date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const days = Math.floor((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
    return days <= 60;
  };
  const generatedDueItems: Row[] = [];
  rows.motorcycles.forEach(bike => {
    for (const [field, label] of [["licenseDiscExpiry", "License disc renewal"], ["insuranceExpiry", "Insurance renewal"]]) {
      const dueDate = bike[field];
      if (typeof dueDate === "string" && isUpcoming(dueDate)) generatedDueItems.push({ id: `auto-${field}-${bike.id}`, title: label, dueDate, entityName: motorcycleLabel(bike), status: dueDate < today ? "overdue" : "due_soon", sourceType: "motorcycle", sourceRow: bike });
    }
  });
  if (role === "partner_admin") rows.riders.forEach(rider => {
    const dueDate = rider.licenceExpiry;
    if (typeof dueDate === "string" && isUpcoming(dueDate)) generatedDueItems.push({ id: `auto-rider-licence-${rider.id}`, title: "Rider licence renewal", dueDate, entityName: text(rider.fullName), status: dueDate < today ? "overdue" : "due_soon", sourceType: "rider", sourceRow: rider });
  });
  rentalRows.forEach(rental => {
    const dueDate = rental.endDate;
    if (rental.status === "active" && typeof dueDate === "string" && isUpcoming(dueDate)) generatedDueItems.push({ id: `auto-contract-${rental.id}`, title: "Rental contract expiry", dueDate, entityName: `${text(rental.riderLabel)} · ${text(rental.motorcycleLabel)}`, status: dueDate < today ? "overdue" : "due_soon", sourceType: "rental", sourceRow: rental });
  });
  maintenanceRows.forEach(record => {
    const dueDate = record.dueDate;
    if (record.status !== "completed" && typeof dueDate === "string" && isUpcoming(dueDate)) generatedDueItems.push({ id: `auto-maintenance-${record.id}`, title: "Maintenance due", dueDate, entityName: text(record.motorcycleLabel), status: dueDate < today ? "overdue" : "due_soon", sourceType: "maintenance", sourceRow: record });
  });
  const customDueItems: Row[] = rows.dueTasks.filter(task => task.status === "open").map(task => ({ ...task, entityName: text(task.linkedEntityName) || "General task", sourceType: "custom", sourceRow: task }));
  const dueItems: Row[] = [...generatedDueItems, ...customDueItems].sort((a, b) => String(a.dueDate ?? "").localeCompare(String(b.dueDate ?? "")));
  const riderDocumentGroups = rows.riders.map(rider => {
    const riderUid = typeof rider.userId === "string" ? rider.userId : rider.id;
    return { id: rider.id, name: text(rider.fullName) || "Unnamed rider", documents: rows.documents.filter(item => item.userUid === riderUid) };
  }).filter(group => group.documents.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const linkedRiderUids = new Set(rows.riders.map(rider => typeof rider.userId === "string" ? rider.userId : rider.id));
  const unlinkedRiderDocuments = rows.documents.filter(item => !item.motorcycleId && (typeof item.userUid !== "string" || !linkedRiderUids.has(item.userUid)));
  const motorcycleDocumentGroups = rows.motorcycles.map(bike => ({ id: bike.id, name: motorcycleLabel(bike), documents: rows.documents.filter(item => item.motorcycleId === bike.id) })).filter(group => group.documents.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const teamMembers: Row[] = knownUsers.map(item => {
    const keys = Array.isArray(item.permissions) ? [...new Set(item.permissions.map(String).map(permission => permission.split(".")[0]))] : [];
    const accountRole = String(item.role ?? "unassigned");
    const accessSummary = accountRole === "rider" ? "Rider portal only · no staff/admin permissions" : accountRole === "partner_admin" ? "Partner administrator" : accountRole === "partner_finance" ? "Partner finance" : accountRole === "super_admin" ? "Super admin" : keys.map(key => ACCESS_MODULES.find(module => module.key === key)?.label ?? key).join(", ") || "No module access";
    const authEmail = text(item.email) || text(rows.riders.find(rider => rider.userId === item.id)?.email);
    return { ...item, email: authEmail, profileRole: labelMap[accountRole] ?? accountRole.replaceAll("_", " "), jobTitle: text(item.jobTitle) || (accountRole === "rider" ? "Rider / driver" : "—"), accessSummary };
  });
  const invoiceRows: Row[] = rows.invoices.map((invoice): Row => {
    const dueAt = invoice.dueAt instanceof Timestamp ? invoice.dueAt.toDate() : typeof invoice.dueDate === "string" ? wednesdayDueAt(invoice.dueDate) : new Date();
    const arrangement = typeof invoice.arrangementUntil === "string" ? wednesdayDueAt(invoice.arrangementUntil) : null;
    const late = invoice.status === "paid" ? { overdueDays: 0, fee: 0 } : calculateLateFee(dueAt, new Date(), arrangement);
    const amount = Number(invoice.amount) || 0;
    return { ...invoice, displayStatus: invoice.status === "paid" ? "paid" : late.overdueDays > 0 ? "overdue" : "due", overdueDays: late.overdueDays, lateFee: late.fee, totalDue: invoice.status === "paid" ? Number(invoice.paidAmount ?? amount) : amount + late.fee, riderName: text(rows.riders.find(item => item.id === invoice.riderId)?.fullName) || text(invoice.riderName) || "Rider" };
  });
  const allRiderRentalSchedule = role === "rider" ? rentalRows.filter(rental => rental.status === "active" && rental.agreementStatus === "accepted").flatMap(rental => {
    const acceptedAt = rental.agreementAcceptedAt instanceof Timestamp ? rental.agreementAcceptedAt.toDate() : new Date(`${String(rental.startDate)}T12:00:00+02:00`);
    const dueDates = typeof rental.endDate === "string" ? weeklyInvoiceDates(acceptedAt, rental.endDate) : weeklyInvoiceDates(new Date());
    return dueDates.map(dueDate => {
      const invoice = invoiceRows.find(item => item.id === rentalInvoiceId(rental.id, dueDate));
      return { id: rentalInvoiceId(rental.id, dueDate), rental, dueDate, dueAt: wednesdayDueAt(dueDate), invoice };
    });
  }).sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : [];
  // Show one next unpaid weekly invoice; retain admin-created specific charges and past invoice history.
  const nextWeeklyScheduleItem = allRiderRentalSchedule.find(item => item.invoice?.status !== "paid");
  const riderRentalSchedule = nextWeeklyScheduleItem ? [nextWeeklyScheduleItem] : [];
  const riderWeeklyInvoiceCutoff = riderRentalSchedule[0]?.dueDate ?? joburgDate(new Date());
  const visibleInvoiceRows = role === "rider"
    ? invoiceRows.filter(invoice => invoice.kind !== "rental_weekly" || (typeof invoice.dueDate === "string" && invoice.dueDate <= riderWeeklyInvoiceCutoff))
    : invoiceRows;
  const rowsForTab = tab === "Motorcycles" ? rows.motorcycles : tab === "Riders" ? rows.riders : tab === "Rentals" ? rentalRows : tab === "Maintenance" ? maintenanceRows : tab === "Invoices" ? visibleInvoiceRows : tab === "Funding repayment" ? repaymentRows : tab === "Due tasks" ? dueItems : tab === "Documents" ? rows.documents : tab === "Expense categories" ? rows.expenseCategories : tab === "Recurring expenses" ? rows.recurringExpenses : tab === "HR" ? rows.employees : tab === "Payroll" ? rows.payrollRecords : transactions.filter(r => tab === "Expenses" ? r.kind === "expense" : r.kind === "income");
  const columns = spec?.columns ?? (tab === "Invoices" ? ["invoiceNumber", "riderName", "description", "amount", "dueDate", "lateFee", "displayStatus"] : tab === "Payments" || tab === "Expenses" ? ["reference", "transactionDate", "counterparty", "sourceDocumentNumber", "category", "amount", "status"] : tab === "Payroll" ? ["employeeName", "workerType", "payPeriod", "payDate", "gross", "paye", "employeeUif", "employerUif", "sdl", "netPay", "status"] : tab === "Funding repayment" ? ["dueDate", "amount", "status", "agreementName"] : tab === "Due tasks" ? ["title", "dueDate", "entityName", "status"] : tab === "Documents" ? ["name", "contentType", "size", "createdAt"] : []);
  const title: Record<Tab, string> = { Overview: "Business overview", "My motorcycle": "My motorcycle", Motorcycles: "Motorcycles", Riders: "Riders", Rentals: "Rentals", Payments: "Payments", Expenses: "Expenses", Invoices: "Invoices", "Funding repayment": "Funding repayment", "Profit & distributions": "Profit & distributions", Maintenance: "Maintenance", "Due tasks": "Due tasks", Documents: "Documents", Reports: "Reports", Settings: "Settings", "Team access": "Team access", "Expense categories": "Expense categories", "Recurring expenses": "Recurring expense reminders", HR: "Human resources", Payroll: "Payroll preparation", "Company documents": "Company documents" };

  return <div className="app-shell">
    <aside className={`sidebar ${mobile ? "sidebar-open" : ""}`}><div className="brand"><div className="workspace-brand-panel"><Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility"/></div><button className="mobile-close" onClick={() => setMobile(false)} aria-label="Close menu"><X size={18}/></button></div><div className="workspace-label">WORKSPACE</div><nav>{visibleNavGroups.map(group => <section className="nav-group" key={group.label}><h2>{group.label}</h2>{group.items.map(n => { const Icon = n.icon; return <button key={n.label} className={`nav-item ${tab === n.label ? "active" : ""}`} onClick={() => { setTab(n.label); setMobile(false); setError(""); setFormOpen(false); setEditing(null); setEditingTeamMember(null); setEditingTeamProfile(null); }}><Icon size={17}/><span>{n.label}</span></button>; })}</section>)}</nav><div className="sidebar-bottom"><div className="support-card"><Activity size={18}/><b>{profileTitle || role.replaceAll("_", " ")}</b><p>{currentUser.email}</p></div><div className="profile"><div className="avatar">{(currentUser.email?.[0] ?? "U").toUpperCase()}</div><div className="profile-copy"><b>{profileName || currentUser.displayName || currentUser.email || "Updaze user"}</b><small>{profileTitle || role.replaceAll("_", " ")}</small></div></div><button className="sidebar-logout" onClick={() => { if (auth) void signOut(auth).then(() => window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`)); }}><LogOut size={16}/><span>Sign out</span></button></div></aside>
    <main className="main-area"><header className="topbar"><button className="menu-toggle" onClick={() => setMobile(true)} aria-label="Open menu"><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{tab}</b></div><div className="top-actions"><span className="date-label">{new Date().toLocaleDateString("en-ZA")}</span></div></header>{busy && <div className="global-save-progress" role="progressbar" aria-label="Saving changes"><span/></div>}<div className="page-content">
      <div className="page-heading"><div><div className="eyebrow">UPDAZE MOBILITY</div><h1>{tab === "Overview" && role === "rider" ? "Rider dashboard" : title[tab]}</h1><p>{tab === "Overview" ? role === "rider" ? "Your personal rental and account activity." : "Live operating and financial position." : `Manage ${tab.toLowerCase()} records.`}</p></div>
        {spec && canManageModule(navPermission[tab] ?? "") && <button className="primary-button" onClick={() => { if (tab === "Riders" && isAdmin) { window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/apply/`); return; } setEditing(null); setFormOpen(v => !v); }}><Plus size={17}/>{tab === "Riders" && isAdmin ? "Open rider application" : `Add ${spec.title.toLowerCase()}`}</button>}
        {(tab === "Payments" || tab === "Expenses") && canManageModule(tab === "Payments" ? "payments" : "expenses") && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>{tab === "Payments" ? "Record payment" : "Record expense"}</button>}
        {tab === "Invoices" && isAdmin && <button className="primary-button" onClick={() => setFormOpen(true)}><Plus size={17}/>Create rider invoice</button>}
        {tab === "Payments" && role === "rider" && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>Submit payment</button>}
        {tab === "Funding repayment" && canManageModule("funding") && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>New agreement</button>}
        {tab === "Due tasks" && canManageModule("dueTasks") && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>Add due task</button>}
        {tab === "Team access" && isAdmin && <button className="primary-button" onClick={() => { setEditingTeamMember(null); setFormOpen(true); }}><Plus size={17}/>Add staff account</button>}
        {tab === "Payroll" && canManageModule("payroll") && <button className="primary-button" onClick={() => setFormOpen(true)}><Plus size={17}/>Add payroll workpaper</button>}
        {tab === "Documents" && <button className="primary-button" onClick={() => setFormOpen(v => !v)}><Plus size={17}/>Upload document</button>}
      </div>
      {error && <div className="bottom-note" role="alert">{error}<button className="text-button" onClick={() => setError("")}>Dismiss</button></div>}{toast && <div className="toast" role="status">{toast}</div>}
      {tab === "My motorcycle" && role === "rider" && <section className="panel rider-motorcycle-page"><div className="panel-heading"><div><h2>My assigned motorcycle</h2><p>Open your bike to submit the weekly odometer and inspection photos. Check-ins are due Sundays by 18:00 South Africa time.</p></div></div>{riderAssignedBike && currentRiderRental ? <><button type="button" className="assigned-bike-card" onClick={() => setSelectedRiderBike({ bike: riderAssignedBike, rental: currentRiderRental })}><span className="bike-status-icon rented"><Bike size={20}/></span><span><b>{motorcycleLabelForForm(riderAssignedBike)}</b><small>Registration {text(riderAssignedBike.registrationNumber) || "Not recorded"} · Click to open bike details</small></span><span className="status-arrow">Open</span></button>{selectedRiderBike && <section className="panel rider-bike-details"><div className="panel-heading"><div><span className="eyebrow">ASSIGNED MOTORCYCLE</span><h3>{motorcycleLabelForForm(selectedRiderBike.bike)}</h3></div><button className="text-button" onClick={() => setSelectedRiderBike(null)}>Close details</button></div><RecordDetails row={selectedRiderBike.bike}/>{selectedRiderBike.rental.collectionAppointmentAt instanceof Timestamp && <div className="related-record"><b>Collection appointment</b><span>{datetimeLocal(selectedRiderBike.rental.collectionAppointmentAt).replace("T", " · ")} · {text(selectedRiderBike.rental.collectionLocation)}</span></div>}{(() => { const due = nextInspectionSunday(); const inspection = rows.weeklyInspections.find(item => item.rentalId === selectedRiderBike.rental.id && item.weekEnding === due); return <section className="weekly-inspection"><div><h3>Weekly inspection · due {dateText(due)} at 18:00</h3><p>Enter the current odometer reading and capture 2–6 clear photos showing the motorcycle condition.</p></div>{inspection ? <p className="inspection-submitted"><CheckCircle2 size={17}/>Submitted: {Number(inspection.odometerKm).toLocaleString("en-ZA")} km · {dateText(inspection.submittedAt)}</p> : <WeeklyInspectionForm busy={busy} weekEnding={due} onSubmit={event => void submitWeeklyBikeInspection(event, selectedRiderBike.bike, selectedRiderBike.rental, due)}/>}</section>; })()}<h3 className="detail-section-title">Previous odometer readings and inspections</h3>{rows.weeklyInspections.filter(item => item.rentalId === selectedRiderBike.rental.id).sort((a, b) => String(b.weekEnding).localeCompare(String(a.weekEnding))).map(item => <article className="inspection-history-card" key={item.id}><div><b>{dateText(item.weekEnding)} · {Number(item.odometerKm).toLocaleString("en-ZA")} km</b><small>Submitted {dateText(item.submittedAt)}</small></div><div className="inspection-photo-links">{(Array.isArray(item.photoDriveUrls) ? item.photoDriveUrls : []).map((url, index) => <a key={`${item.id}-${index}`} href={String(url)} target="_blank" rel="noreferrer">Photo {index + 1}</a>)}</div></article>)}</section>}</> : <p>No active accepted rental motorcycle is assigned to your account yet.</p>}</section>}
      {tab === "My motorcycle" && role === "rider" && currentRiderRental?.status === "active" && <section className="panel motorcycle-collection-status"><div className="panel-heading"><div><span className="eyebrow">COLLECTION STATUS</span><h2>{currentRiderRental.collectionAppointmentAt instanceof Timestamp ? "Collection appointment scheduled" : "Awaiting collection appointment"}</h2></div><span className={`status-mark ${currentRiderRental.collectionAppointmentAt instanceof Timestamp ? "scheduled" : "pending"}`}>{currentRiderRental.collectionAppointmentAt instanceof Timestamp ? "Scheduled" : "Pending"}</span></div>{currentRiderRental.collectionAppointmentAt instanceof Timestamp ? <p>Your assigned motorcycle is ready for collection on <b>{datetimeLocal(currentRiderRental.collectionAppointmentAt).replace("T", " at ")} South Africa time</b> at <b>{text(currentRiderRental.collectionLocation) || "the location provided by Updaze Mobility"}</b>. Check this page for any updated appointment details.</p> : <p>Your accepted agreement and assigned motorcycle are visible above. Updaze Mobility will add the collection date, time, and location here and email you when the appointment is arranged.</p>}</section>}
      {tab === "Rentals" && isAdmin && rentalRows.some(rental => rental.status === "active" && rental.agreementStatus === "accepted") && <section className="panel collection-appointments"><div className="panel-heading"><div><h2>Motorcycle collection appointments</h2><p>Schedule and email collection details after a rider accepts the agreement.</p></div></div>{rentalRows.filter(rental => rental.status === "active" && rental.agreementStatus === "accepted").map(rental => <article className="inspection-history-card" key={`collection-${rental.id}`}><div><b>{text(rental.riderLabel)} · {text(rental.motorcycleLabel)}</b><small>{rental.collectionAppointmentAt ? `Scheduled ${datetimeLocal(rental.collectionAppointmentAt).replace("T", " · ")} at ${text(rental.collectionLocation)}` : "Collection appointment not set"}</small></div><button className="secondary-button" onClick={() => setAppointmentRental(rental)}>{rental.collectionAppointmentAt ? "Edit appointment" : "Schedule collection"}</button></article>)}</section>}
      {appointmentRental && <Modal title={`Collection appointment · ${text(appointmentRental.riderLabel)}`} error={error} busy={busy} onClose={() => !busy && setAppointmentRental(null)}><CollectionAppointmentForm initial={appointmentRental} busy={busy} onCancel={() => setAppointmentRental(null)} onSubmit={event => void scheduleCollectionAppointment(event, appointmentRental)}/></Modal>}
      {tab === "Motorcycles" && isAdmin && <div className="inspection-sync-row"><span>For rentals accepted before weekly motorcycle check-ins were added, sync active bike assignments once.</span><button type="button" className="secondary-button" disabled={busy} onClick={() => void syncActiveRentalMotorcycles()}>Sync active assignments</button></div>}
      {tab === "HR" && <div className="due-task-intro"><b>Driver and staff records:</b> set the job title to Driver and link the existing rider / driver portal account. That link records the person for HR and payroll preparation; it does not grant admin or finance permissions. Rider portal access continues to come from the approved rider account.</div>}
      {tab === "Overview" && role === "rider" && <section className="rider-overview"><div className="rider-welcome"><span className="welcome-kicker">RIDER PORTAL</span><h2>Welcome, {profileName?.trim().split(/\s+/)[0] || "rider"}</h2><p>Your rental and account activity, in one place.</p></div><div className="metrics-grid rider-metrics"><Metric title="Rental status" value={currentRiderRental ? (labelMap[String(currentRiderRental.status)] ?? text(currentRiderRental.status)) : "No rental"} note={currentRiderRental ? "Your current motorcycle rental" : "A rental will appear here when issued"} icon={Bike}/><Metric title="Agreement" value={!currentRiderRental ? "—" : currentRiderRental.agreementStatus === "pending" ? "Needs your review" : labelMap[String(currentRiderRental.agreementStatus)] ?? "Not issued"} note="Review and accept agreements under Rentals" icon={FileText}/><Metric title="Your documents" value={String(rows.documents.length)} note="Documents on your rider profile" icon={FileText}/><Metric title="Your payment claims" value={String(transactions.length)} note={`${transactions.filter(item => item.status === "pending").length} awaiting review`} icon={Wallet}/></div>{currentRiderRental && <article className="panel rider-current-rental"><div><span className="eyebrow">YOUR MOTORCYCLE</span><h3>{text(currentRiderRental.motorcycleLabel)}</h3><p>{dateText(currentRiderRental.startDate)}{currentRiderRental.endDate ? ` to ${dateText(currentRiderRental.endDate)}` : ""} · {cash(currentRiderRental.weeklyRate)} per week</p></div><div className="form-actions"><span className="rental-state">{labelMap[String(currentRiderRental.status)] ?? text(currentRiderRental.status)}</span><button className="secondary-button" onClick={() => setTab("Rentals")}>Open rentals</button></div></article>}{riderRentalSchedule.length > 0 && <section className="panel rider-invoice-schedule"><div className="panel-heading"><div><h2>Weekly invoices</h2><p>Rent is due Wednesdays by 20:00. Late fees are R50 per started day unless an arrangement is recorded.</p></div><button className="secondary-button" onClick={() => setTab("Invoices")}>Open invoices</button></div><div className="invoice-schedule-list">{riderRentalSchedule.map(item => <article className="invoice-schedule-row" key={item.id}><div><b>{dateText(item.dueDate)} · {text(item.rental.motorcycleLabel)}</b><small>{item.invoice ? `Invoice ${text(item.invoice.invoiceNumber)} · ${labelMap[String(item.invoice.displayStatus)] ?? text(item.invoice.displayStatus)}` : "Invoice not generated yet"}</small></div><strong>{cash(item.invoice?.totalDue ?? item.rental.weeklyRate)}</strong>{item.invoice?.driveUrl ? <a className="secondary-button" href={String(item.invoice.driveUrl)} target="_blank" rel="noreferrer">Download PDF</a> : item.invoice ? <button className="secondary-button" disabled={busy} onClick={() => void persistInvoicePdf(item.invoice!.id)}>Save PDF</button> : <button className="primary-button" disabled={busy} onClick={() => void generateWeeklyInvoice(item.rental, item.dueDate)}>Generate invoice</button>}</article>)}</div></section>}</section>}
      {tab === "Overview" && role !== "rider" && <><div className="welcome-strip"><div><span className="welcome-kicker">UPDAZE MOBILITY</span><h2>Built to move. Managed to grow.</h2><p>Live fleet and confirmed financial activity.</p></div><div className="strip-bike"><Bike size={72}/></div><div className="strip-stat"><span>STANDARD RENTAL</span><b>{cash(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)}<small> / week</small></b><em>Per motorcycle</em></div></div><div className="metrics-grid"><Metric title="Motorcycles" value={String(rows.motorcycles.length)} note={`${rows.motorcycles.filter(r => r.status === "available").length} available`} icon={Bike}/><Metric title="Active rentals" value={String(rows.rentals.filter(r => r.status === "active").length)} note="Current agreements" icon={CalendarDays}/><Metric title="Riders" value={String(rows.riders.length)} note="Rider profiles" icon={Users}/><Metric title="Open maintenance" value={String(rows.maintenanceRecords.filter(r => r.status !== "completed").length)} note="Service records" icon={Wrench}/></div><div className="finance-grid"><Metric title="Confirmed income" value={cash(income)} note="Confirmed receipts only" icon={ArrowUpRight}/><Metric title="Confirmed expenses" value={cash(expenses)} note="Confirmed expense records" icon={ArrowDownRight}/><Metric title="Funding outstanding" value={cash(Math.max(0, fundingTotal - fundingPaid))} note={`${cash(scheduled)} due this month`} icon={CircleDollarSign}/><Metric title="Distributable profit" value={cash(profit.total)} note="After scheduled repayment and reserve" icon={Wallet}/></div><RecordTable rows={transactions.slice(0, 8)} columns={["reference", "description", "kind", "amount", "status", "createdAt"]} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: row.kind === "expense" ? "Expense details" : "Payment details", row, collection: "transactions" })} readOnly/></>}
      {spec && role !== "rider" && <><RecordTable rows={rowsForTab} columns={columns} role={role} busy={busy} canManage={canManageModule(navPermission[tab] ?? "")} onRowClick={row => { if (tab === "Riders") setSelectedRider(row); else if (tab === "Motorcycles") setSelectedBike(row); else if (tab === "Rentals" && typeof row.agreementText === "string") setAgreementToReview(row); else setSelectedRecord({ title: spec.title, row, collection: spec.collection }); }} onEdit={canManageModule(navPermission[tab] ?? "") ? row => { setEditing(row); setFormOpen(true); } : undefined} onDelete={canManageModule(navPermission[tab] ?? "") ? row => void remove(spec.collection, row) : undefined}/>{formOpen && (tab !== "Riders" || Boolean(editing)) && <Modal error={error} title={`${editing ? "Edit" : "Add"} ${spec.title.toLowerCase()}`} busy={busy} onClose={() => { if (!busy) { setFormOpen(false); setEditing(null); } }}><RecordForm key={`${tab}-${editing?.id ?? "new"}`} spec={spec} initial={editing} standardRate={Number(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)} motorcycles={rows.motorcycles} riders={rows.riders} users={knownUsers} expenseCategories={rows.expenseCategories} busy={busy} onCancel={() => { setFormOpen(false); setEditing(null); }} onSubmit={event => void saveGeneric(event, spec)}/></Modal>}</>}
      {selectedRider && tab === "Riders" && <Modal title={text(selectedRider.fullName)} busy={busy} onClose={() => setSelectedRider(null)}><p className="modal-info">Rider profile and associated application documents.</p><RecordDetails row={selectedRider}/><section className="related-record"><b>Current rental</b>{rentalRows.find(rental => rental.riderId === selectedRider.id && ["active", "pending_acceptance"].includes(String(rental.status))) ? (() => { const rental = rentalRows.find(item => item.riderId === selectedRider.id && ["active", "pending_acceptance"].includes(String(item.status)))!; return <button className="text-button" onClick={() => { setTab("Rentals"); setSelectedRider(null); setSelectedRecord({ title: "Rental", row: rental, collection: "rentals" }); }}>{text(rental.motorcycleLabel)} · {labelMap[String(rental.status)] ?? text(rental.status)}</button>; })() : <span>No current rental</span>}</section><h3 className="detail-section-title">Documents</h3><RecordTable rows={rows.documents.filter(item => item.userUid === (selectedRider.userId ?? selectedRider.id))} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Document details", row, collection: "documents" })} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/><div className="detail-actions">{canManageModule("riders") && <><button className="secondary-button" onClick={() => { setEditing(selectedRider); setSelectedRider(null); setFormOpen(true); }}><Pencil size={15}/>Edit rider</button><button className="danger-button" onClick={() => { void remove("riders", selectedRider); setSelectedRider(null); }}><Trash2 size={15}/>Delete rider</button></>}</div></Modal>}
      {selectedBike && tab === "Motorcycles" && <Modal title={motorcycleLabel(selectedBike)} error={error} busy={busy} onClose={() => { setSelectedBike(null); setSelectedBikeTab("details"); }}>
        <nav className="bike-detail-tabs" role="tablist" aria-label="Motorcycle history" style={{ display: "flex", gap: 4, overflowX: "auto", borderBottom: "1px solid #e3e8ec", marginBottom: 16 }}>
          <button type="button" role="tab" aria-selected={selectedBikeTab === "details"} className={selectedBikeTab === "details" ? "active" : ""} style={{ flex: "0 0 auto", border: 0, borderBottom: selectedBikeTab === "details" ? "2px solid #12b8a6" : "2px solid transparent", background: "transparent", color: "#142b3b", padding: "10px 12px", fontWeight: 600 }} onClick={() => setSelectedBikeTab("details")}>Bike details</button>
          <button type="button" role="tab" aria-selected={selectedBikeTab === "readings"} className={selectedBikeTab === "readings" ? "active" : ""} style={{ flex: "0 0 auto", border: 0, borderBottom: selectedBikeTab === "readings" ? "2px solid #12b8a6" : "2px solid transparent", background: "transparent", color: "#142b3b", padding: "10px 12px", fontWeight: 600 }} onClick={() => setSelectedBikeTab("readings")}>Rider readings</button>
          <button type="button" role="tab" aria-selected={selectedBikeTab === "maintenance"} className={selectedBikeTab === "maintenance" ? "active" : ""} style={{ flex: "0 0 auto", border: 0, borderBottom: selectedBikeTab === "maintenance" ? "2px solid #12b8a6" : "2px solid transparent", background: "transparent", color: "#142b3b", padding: "10px 12px", fontWeight: 600 }} onClick={() => setSelectedBikeTab("maintenance")}>Maintenance history</button>
          <button type="button" role="tab" aria-selected={selectedBikeTab === "documents"} className={selectedBikeTab === "documents" ? "active" : ""} style={{ flex: "0 0 auto", border: 0, borderBottom: selectedBikeTab === "documents" ? "2px solid #12b8a6" : "2px solid transparent", background: "transparent", color: "#142b3b", padding: "10px 12px", fontWeight: 600 }} onClick={() => setSelectedBikeTab("documents")}>Documents</button>
        </nav>
        {selectedBikeTab === "details" && <>
          <div className="bike-detail-status"><StatusMark value={String(selectedBike.status ?? "unknown")}/></div>
          <RecordDetails row={selectedBike}/>
          <section className="related-record"><b>Assigned rider</b>{selectedBikeRider ? <button className="text-button" onClick={() => { setTab("Riders"); setSelectedBike(null); setSelectedBikeTab("details"); setSelectedRider(selectedBikeRider); }}>{text(selectedBikeRider.fullName)} · View rider details</button> : <span>No rider currently assigned</span>}</section>
          <div className="detail-actions">{canManageModule("motorcycles") && <><button className="secondary-button" onClick={() => { setEditing(selectedBike); setSelectedBike(null); setFormOpen(true); }}><Pencil size={15}/>Edit motorcycle</button><button className="danger-button" onClick={() => { void remove("motorcycles", selectedBike); setSelectedBike(null); }}><Trash2 size={15}/>Delete motorcycle</button></>}</div>
        </>}
        {selectedBikeTab === "readings" && <section className="bike-history-section"><div className="panel-heading"><div><h3>Rider odometer and inspection submissions</h3><p>Weekly readings and inspection photos recorded for this motorcycle.</p></div></div>{rows.weeklyInspections.filter(item => item.motorcycleId === selectedBike.id).sort((a, b) => String(b.weekEnding).localeCompare(String(a.weekEnding))).map(item => <article className="inspection-history-card" key={item.id}><div><b>{dateText(item.weekEnding)} · {Number(item.odometerKm).toLocaleString("en-ZA")} km</b><small>{text(item.riderName)} · Submitted {dateText(item.submittedAt)}</small></div><div className="inspection-photo-links">{(Array.isArray(item.photoDriveUrls) ? item.photoDriveUrls : []).map((url, index) => <a key={`${item.id}-${index}`} href={String(url)} target="_blank" rel="noreferrer">Photo {index + 1}</a>)}</div></article>)}{!rows.weeklyInspections.some(item => item.motorcycleId === selectedBike.id) && <p className="history-empty">No rider readings or inspection submissions have been recorded for this motorcycle.</p>}</section>}
        {selectedBikeTab === "maintenance" && <section className="bike-history-section"><div className="panel-heading"><div><h3>Maintenance history</h3><p>Reported work, due dates, costs, and service status for this motorcycle.</p></div></div><RecordTable rows={maintenanceRows.filter(item => item.motorcycleId === selectedBike.id)} columns={["description", "reportedDate", "dueDate", "cost", "status"]} columnLabels={{ description: "Work or issue", reportedDate: "Reported", dueDate: "Due date", cost: "Cost (ZAR)" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Maintenance record", row, collection: "maintenanceRecords" })} onEdit={canManageModule("maintenance") ? row => { setEditing(row); setTab("Maintenance"); setSelectedBike(null); setFormOpen(true); } : undefined} actionLabels={["Edit", "Delete"]}/>{!maintenanceRows.some(item => item.motorcycleId === selectedBike.id) && <p className="history-empty">No maintenance history has been recorded for this motorcycle.</p>}</section>}
        {selectedBikeTab === "documents" && <section className="bike-history-section"><div className="panel-heading"><div><h3>Motorcycle documents</h3><p>Registration, insurance, ownership, purchase, and roadworthy records.</p></div></div>{isAdmin && <BikeDocumentForm busy={busy} onCancel={() => setSelectedBike(null)} onSubmit={event => void uploadBikeDocument(event, selectedBike)}/>}<RecordTable rows={rows.documents.filter(item => item.motorcycleId === selectedBike.id)} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Document details", row, collection: "documents" })} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></section>}
      </Modal>}
      {selectedRecord && <Modal title={selectedRecord.title} error={error} busy={busy} onClose={() => setSelectedRecord(null)}><RecordDetails row={selectedRecord.row}/>{selectedRecord.collection === "invoices" && <><section className="invoice-detail-note"><strong>Total due now: {cash(selectedRecord.row.status === "paid" ? selectedRecord.row.amount : (invoiceRows.find(item => item.id === selectedRecord.row.id)?.totalDue ?? selectedRecord.row.amount))}</strong><span>Due Wednesdays at 20:00 South African time. Late fees are R50 per started day after the due time, unless an arrangement is recorded.</span>{typeof selectedRecord.row.arrangementUntil === "string" && <span>Arrangement recorded through {dateText(selectedRecord.row.arrangementUntil)}.</span>}</section><div className="detail-actions">{typeof selectedRecord.row.driveUrl === "string" ? <a className="secondary-button" href={String(selectedRecord.row.driveUrl)} target="_blank" rel="noreferrer">Download PDF</a> : <button className="secondary-button" disabled={busy} onClick={() => void persistInvoicePdf(selectedRecord.row.id)}>Generate PDF</button>}{isAdmin && selectedRecord.row.status === "due" && <><button className="secondary-button" onClick={() => setInvoiceArrangement(selectedRecord.row)}>Record arrangement</button><button className="primary-button" disabled={busy} onClick={() => void markInvoicePaid(selectedRecord.row)}>Mark paid</button></>}</div></>}{typeof selectedRecord.row.motorcycleId === "string" && rows.motorcycles.find(bike => bike.id === selectedRecord?.row.motorcycleId) && <section className="related-record"><b>Motorcycle</b><button className="text-button" onClick={() => { const bike = rows.motorcycles.find(item => item.id === selectedRecord.row.motorcycleId); setTab("Motorcycles"); setSelectedRecord(null); if (bike) setSelectedBike(bike); }}>{motorcycleLabel(rows.motorcycles.find(bike => bike.id === selectedRecord?.row.motorcycleId))} · View details</button></section>}{typeof selectedRecord.row.riderId === "string" && rows.riders.find(rider => rider.id === selectedRecord?.row.riderId) && <section className="related-record"><b>Rider</b><button className="text-button" onClick={() => { const rider = rows.riders.find(item => item.id === selectedRecord.row.riderId); setTab("Riders"); setSelectedRecord(null); if (rider) setSelectedRider(rider); }}>{riderLabel(rows.riders.find(rider => rider.id === selectedRecord?.row.riderId))} · View details</button></section>}{typeof selectedRecord.row.linkedEntityName === "string" && <section className="related-record"><b>Linked to</b>{selectedRecord.row.linkedEntityType === "motorcycle" ? <button className="text-button" onClick={() => { const bike = rows.motorcycles.find(item => item.id === selectedRecord.row.linkedEntityId); setTab("Motorcycles"); setSelectedRecord(null); if (bike) setSelectedBike(bike); }}>{text(selectedRecord.row.linkedEntityName)} · View motorcycle</button> : <span>{text(selectedRecord.row.linkedEntityName)} · {text(selectedRecord.row.linkedEntityType).replaceAll("_", " ")}</span>}</section>}{typeof selectedRecord.row.agreementText === "string" && <button className="secondary-button" onClick={() => { setAgreementToReview(selectedRecord.row); setSelectedRecord(null); }}><FileText size={15}/>View rental agreement</button>}{selectedRecord.collection && specs[tab]?.collection === selectedRecord.collection && isAdmin && <div className="detail-actions"><button className="secondary-button" onClick={() => { setEditing(selectedRecord.row); setSelectedRecord(null); setFormOpen(true); }}><Pencil size={15}/>Edit {specs[tab]?.title.toLowerCase()}</button><button className="danger-button" onClick={() => { void remove(selectedRecord.collection!, selectedRecord.row); setSelectedRecord(null); }}><Trash2 size={15}/>Delete</button></div>}{selectedRecord.collection === "transactions" && isAdmin && selectedRecord.row.status === "pending" && <div className="detail-actions"><button className="primary-button" onClick={() => { void decide(selectedRecord.row, "confirmed"); setSelectedRecord(null); }}>Confirm receipt</button><button className="danger-button" onClick={() => { void decide(selectedRecord.row, "rejected"); setSelectedRecord(null); }}>Reject</button></div>}{selectedRecord.collection === "fundingRepayments" && isAdmin && <div className="detail-actions"><button className="primary-button" disabled={selectedRecord.row.status === "paid"} onClick={() => { void setRepayment(selectedRecord.row, "paid"); setSelectedRecord(null); }}>Mark paid</button><button className="secondary-button" disabled={selectedRecord.row.status === "paid"} onClick={() => { void setRepayment(selectedRecord.row, "skipped"); setSelectedRecord(null); }}>Skip repayment</button></div>}{selectedRecord.collection === "documents" && <div className="detail-actions"><button className="secondary-button" onClick={() => { void openFile(selectedRecord.row); }}><FileText size={15}/>Open document</button></div>}{selectedRecord.collection === "dueTasks" && isAdmin && selectedRecord.row.status === "open" && <div className="detail-actions"><button className="primary-button" onClick={() => { void completeDueTask(selectedRecord.row); setSelectedRecord(null); }}>Mark task complete</button></div>}{canManageTeamAccess && typeof selectedRecord.row.role === "string" && <div className="detail-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => void sendTeamPasswordReset(selectedRecord.row)}><KeyRound size={15}/>Send password reset email</button></div>}</Modal>}
      {invoiceArrangement && <Modal title={`Payment arrangement · ${text(invoiceArrangement.invoiceNumber)}`} error={error} busy={busy} onClose={() => !busy && setInvoiceArrangement(null)}><ArrangementForm invoice={invoiceArrangement} busy={busy} onCancel={() => setInvoiceArrangement(null)} onSubmit={event => void saveInvoiceArrangement(event)}/></Modal>}      {agreementToReview && <Modal title={`Rental agreement ${text(agreementToReview.agreementReference)}`} error={error} busy={busy} onClose={() => { setAgreementToReview(null); setError(""); }}><article className="agreement-print"><header className="agreement-brand"><Image src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/brand/updaze-primary-logo.png`} width={780} height={200} alt="Updaze Mobility — Rent, Ride, Deliver"/><span>RENT <i>•</i> RIDE <i>•</i> DELIVER</span></header><pre>{agreementTextForDisplay(agreementToReview, rows.motorcycles)}</pre><footer className="agreement-brand-footer"><span>UPDAZE MOBILITY</span><span>Your Ride. Our Mobility.</span></footer></article><div className="form-actions agreement-actions"><button type="button" className="secondary-button" onClick={() => window.print()}>Print / Save PDF</button>{role === "rider" && agreementToReview.agreementStatus === "pending" && <><label className="agreement-signature">Type your full name<input value={signatureName} onChange={event => setSignatureName(event.target.value)} autoComplete="name"/></label><button type="button" className="secondary-button" disabled={busy} onClick={() => void respondToRentalAgreement(agreementToReview, false)}>Decline agreement</button><button type="button" className="primary-button" disabled={busy || !signatureName.trim()} onClick={() => void respondToRentalAgreement(agreementToReview, true)}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "Saving…" : "Accept agreement"}</button></>}</div></Modal>}
      {tab === "Invoices" && <><p className="due-task-intro">Weekly rent invoices are due on Wednesdays by 20:00. Late fees accrue at R50 per started day unless an administrator records an arrangement. Rider-specific traffic fines and other charges appear here.</p><RecordTable rows={invoiceRows} columns={columns} columnLabels={{ invoiceNumber: "Invoice", riderName: "Rider", dueDate: "Due date", lateFee: "Late fee", displayStatus: "Status" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: `Invoice ${text(row.invoiceNumber)}`, row, collection: "invoices" })} onEdit={isAdmin ? row => row.driveUrl ? void openFile(row) : void persistInvoicePdf(row.id) : undefined} actionLabels={["Download PDF", "Delete"]}/>{formOpen && isAdmin && <Modal error={error} title="Create rider invoice" busy={busy} onClose={() => !busy && setFormOpen(false)}><InvoiceForm riders={rows.riders} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void createChargeInvoice(event)}/></Modal>}</>}      {(tab === "Payments" || tab === "Expenses") && <><RecordTable rows={rowsForTab} columns={columns} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: tab === "Payments" ? "Payment details" : "Expense details", row, collection: "transactions" })} onEdit={row => void decide(row, "confirmed")} onDelete={row => void decide(row, "rejected")} actionLabels={["Confirm", "Reject"]}/>{formOpen && <Modal error={error} title={tab === "Payments" ? "Record payment" : "Record expense"} busy={busy} onClose={() => !busy && setFormOpen(false)}><TransactionForm kind={tab === "Payments" ? "income" : "expense"} role={role} motorcycles={rows.motorcycles} users={knownUsers} expenseCategories={rows.expenseCategories} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void saveTransaction(event, tab === "Payments" ? "income" : "expense")}/></Modal>}</>}
      {tab === "Due tasks" && <><p className="due-task-intro">Upcoming license, insurance, contract, and maintenance dates appear automatically within 60 days. Overdue items stay visible until their source date is updated. Custom reminders can be marked complete.</p><RecordTable rows={dueItems} columns={["title", "dueDate", "entityName", "status"]} columnLabels={{ title: "Task", dueDate: "Due date", entityName: "Bike, rider, or record" }} role={role} busy={busy} onRowClick={openDueItem} onEdit={row => row.sourceType === "custom" ? void completeDueTask(row) : openDueItem(row)} actionLabels={["Open / Complete", "Delete"]}/>{formOpen && <Modal error={error} title="Add due task" busy={busy} onClose={() => !busy && setFormOpen(false)}><DueTaskForm motorcycles={rows.motorcycles} users={knownUsers} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void createDueTask(event)}/></Modal>}</>}
      {tab === "Funding repayment" && <><RecordTable rows={rows.fundingAgreements} columns={["funderName", "purchasePrice", "approvedAcquisitionCosts", "excludedPersonalCosts", "reimbursableAmount", "commencementDate"]} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Funding agreement details", row, collection: "fundingAgreements" })} readOnly/><RecordTable rows={rows.fundingRepayments} columns={columns} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Funding repayment details", row, collection: "fundingRepayments" })} onEdit={row => void setRepayment(row, "paid")} onDelete={row => void setRepayment(row, "skipped")} actionLabels={["Mark paid", "Skip"]}/>{formOpen && <Modal error={error} title="New funding agreement" busy={busy} onClose={() => !busy && setFormOpen(false)}><FundingForm busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void createFunding(event)}/></Modal>}</>}
      {tab === "Profit & distributions" && <><div className="finance-grid"><Metric title="Income received" value={cash(income)} note="Confirmed income" icon={ArrowUpRight}/><Metric title="Operating expenses" value={cash(expenses)} note="Confirmed expenses" icon={ArrowDownRight}/><Metric title="Scheduled repayment" value={cash(scheduled)} note="Due this month" icon={CircleDollarSign}/><Metric title="Reserve" value={cash(reserve)} note="Monthly reserve" icon={Wallet}/></div><section className="panel"><h2>Distribution estimate</h2><p>Income is included only after an administrator confirms receipt.</p><div className="funding-row"><span>Distributable total</span><b>{cash(profit.total)}</b></div><div className="funding-row"><span>Partner 1 ({Number(settings?.partnerOneShare ?? 50)}%)</span><b>{cash(profit.partnerOne)}</b></div><div className="funding-row"><span>Partner 2 ({Number(settings?.partnerTwoShare ?? 50)}%)</span><b>{cash(profit.partnerTwo)}</b></div></section></>}
      {tab === "Settings" && <section className="panel settings-summary"><h2>Business settings</h2><div className="funding-row"><span>Standard weekly rental</span><b>{cash(settings?.weeklyRentalRate ?? DEFAULT_WEEKLY_RENTAL)}</b></div><div className="funding-row"><span>Partner shares</span><b>{Number(settings?.partnerOneShare ?? 50)}% / {Number(settings?.partnerTwoShare ?? 50)}%</b></div><div className="funding-row"><span>Monthly reserve</span><b>{cash(settings?.monthlyReserve ?? 0)}</b></div>{isAdmin && <button className="primary-button" onClick={() => setFormOpen(true)}><Pencil size={16}/>Edit settings</button>}{formOpen && <Modal error={error} title="Edit business settings" busy={busy} onClose={() => !busy && setFormOpen(false)}><SettingsForm settings={settings} busy={busy} canEdit={isAdmin} onCancel={() => setFormOpen(false)} onSubmit={event => void saveSettings(event)}/></Modal>}</section>}
      {tab === "Reports" && <section className="panel"><h2>Internal record exports</h2><p>These CSV files are bookkeeping workpapers only. They are not SARS return files, IRP5/IT3(a) certificates, or evidence of compliance. Keep the underlying source documents and have a tax practitioner verify treatment before filing.</p><div className="report-actions"><button className="secondary-button" onClick={() => exportCsv("updaze-transaction-ledger.csv", ["Reference", "Kind", "Transaction date", "Counterparty", "Source document number", "Category", "Bookkeeping tag (unverified)", "Description", "Amount ZAR", "VAT amount entered", "VAT evidence status (unverified)", "Status", "Recorded"], transactions.map(r => [r.reference, r.kind, r.transactionDate ?? dateText(r.createdAt), r.counterparty, r.sourceDocumentNumber, r.category, r.taxTreatment, r.description, r.amount, r.vatAmount, r.vatEvidence, r.status, dateText(r.createdAt)]))}><Download size={16}/>Transaction ledger</button><button className="secondary-button" onClick={() => exportCsv("updaze-rentals.csv", ["Motorcycle", "Rider", "Start", "End", "Weekly rate", "Status"], rentalRows.map(r => [r.motorcycleLabel, r.riderLabel, r.startDate, r.endDate, r.weeklyRate, r.status]))}><Download size={16}/>Rentals</button>{role !== "rider" && <button className="secondary-button" onClick={() => exportCsv("updaze-fleet.csv", ["Fleet code", "Make", "Model", "Registration", "Status"], rows.motorcycles.map(r => [r.fleetCode, r.make, r.model, r.registrationNumber, r.status]))}><Download size={16}/>Fleet</button>}{role === "partner_admin" && <button className="secondary-button" onClick={() => exportCsv("updaze-riders.csv", ["Name", "Phone", "Email", "Status"], rows.riders.map(r => [r.fullName, r.phone, r.email, r.status]))}><Download size={16}/>Riders</button>}{canManageModule("payroll") && <button className="secondary-button" onClick={() => exportCsv("updaze-payroll-workpapers.csv", ["Employee / contractor", "Worker type", "Pay period", "Pay date", "Gross ZAR", "PAYE entered", "Employee UIF entered", "Employer UIF entered", "SDL entered", "Other deductions", "Net pay", "Internal status"], rows.payrollRecords.map(r => [r.employeeName, r.workerType, r.payPeriod, r.payDate, r.gross, r.paye, r.employeeUif, r.employerUif, r.sdl, r.otherDeductions, r.netPay, r.status]))}><Download size={16}/>Payroll workpapers</button>}</div><div className="due-task-intro"><b>Filing boundary:</b> This app does not connect to SARS eFiling/e@syFile and does not submit ITR14, IRP6, VAT201, EMP201/EMP501 or employee tax certificates. The payroll CSV is an internal workpaper, not a SARS import file. Keep source documents in their original form, in an orderly and safe place, and preserve them through audits or investigations even where the normal five-year period has passed. <a href="https://www.sars.gov.za/client-segments/record-keeping/" target="_blank" rel="noreferrer">SARS record-keeping guidance</a>.</div><div className="due-task-intro"><b>VAT threshold (SARS update from 1 April 2026):</b> compulsory registration generally applies when taxable supplies exceed R2.3 million in a rolling 12-month period, including cases where written contracts mean the threshold will be exceeded. Eligibility and exceptions depend on the business facts; this app does not determine whether registration is required. <a href="https://www.sars.gov.za/types-of-tax/value-added-tax/register-for-vat/" target="_blank" rel="noreferrer">Confirm current SARS criteria</a>.</div><h3 className="detail-section-title">Official SARS references</h3><ul className="sars-reference-list"><li><a href="https://www.sars.gov.za/types-of-tax/corporate-income-tax/" target="_blank" rel="noreferrer">Corporate income tax, ITR14 and company obligations</a></li><li><a href="https://www.sars.gov.za/types-of-tax/provisional-tax/" target="_blank" rel="noreferrer">Provisional tax and IRP6</a></li><li><a href="https://www.sars.gov.za/types-of-tax/value-added-tax/register-for-vat/" target="_blank" rel="noreferrer">VAT registration and current thresholds</a></li><li><a href="https://www.sars.gov.za/businesses-and-employers/government/tax-invoices/" target="_blank" rel="noreferrer">Tax invoice requirements</a></li><li><a href="https://www.sars.gov.za/guide-to-the-employer-reconciliation-process/" target="_blank" rel="noreferrer">EMP201 / EMP501 and employee certificates</a></li></ul></section>}
      {tab === "Payroll" && <><section className="panel"><h2>Payroll preparation records</h2><p>Internal recordkeeping only. The app does not calculate SARS payroll liabilities, submit EMP201 or EMP501 declarations, issue IRP5/IT3(a) certificates, or certify tax compliance. Have source values reviewed and submit through SARS eFiling/e@syFile or an authorised payroll provider.</p><RecordTable rows={rows.payrollRecords} columns={columns} role={role} busy={busy} canManage={canManageModule("payroll")} onRowClick={row => setSelectedRecord({ title: `Payroll workpaper · ${text(row.employeeName)} · ${text(row.payPeriod)}`, row, collection: "payrollRecords" })} onEdit={canManageModule("payroll") ? row => void updatePayrollStatus(row, row.status === "draft" ? "approved" : "paid") : undefined} actionLabels={["Approve / mark paid", "Delete"]}/>{formOpen && canManageModule("payroll") && <Modal error={error} title="Add payroll workpaper" busy={busy} onClose={() => !busy && setFormOpen(false)}><PayrollForm employees={rows.employees} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void savePayrollRecord(event)}/></Modal>}</section></>}
      {tab === "Team access" && canManageTeamAccess && <><p className="due-task-intro">Admins can edit staff module access. HR can update staff names and job titles, manage employment records in HR, and send Firebase password resets. Rider accounts remain rider-only.</p><RecordTable rows={teamMembers} columns={["fullName", "email", "jobTitle", "profileRole", "accessSummary"]} columnLabels={{ profileRole: "Portal role", accessSummary: "Access" }} role={role} busy={busy} readOnly onRowClick={row => { if (row.role === "staff" && isAdmin) { setEditingTeamMember(row); setFormOpen(true); } else if (row.role === "staff" && role === "staff") { setEditingTeamProfile(row); setFormOpen(true); } else if (row.role === "rider") { const rider = rows.riders.find(item => item.userId === row.id); setSelectedRecord({ title: "Rider / driver details", row: rider ? { ...rider, role: "rider" } : row }); } else setSelectedRecord({ title: "Portal user", row }); }}/>{editingTeamProfile && <Modal error={error} title={`Edit HR profile · ${text(editingTeamProfile.fullName)}`} busy={busy} onClose={() => { if (!busy) { setEditingTeamProfile(null); setFormOpen(false); } }}><TeamProfileForm initial={editingTeamProfile} busy={busy} onCancel={() => { setEditingTeamProfile(null); setFormOpen(false); }} onSubmit={event => void saveHrTeamProfile(event)}/><button type="button" className="secondary-button" disabled={busy} onClick={() => void sendTeamPasswordReset(editingTeamProfile)}><KeyRound size={15}/>Send password reset email</button></Modal>}{editingTeamMember && <Modal error={error} title={`Edit staff access · ${text(editingTeamMember.fullName)}`} busy={busy} onClose={() => { if (!busy) { setFormOpen(false); setEditingTeamMember(null); } }}><TeamAccessForm initial={editingTeamMember} busy={busy} onCancel={() => { setFormOpen(false); setEditingTeamMember(null); }} onSubmit={event => void saveTeamAccess(event)}/><button type="button" className="secondary-button" disabled={busy} onClick={() => void sendTeamPasswordReset(editingTeamMember)}><KeyRound size={15}/>Send password reset email</button></Modal>}{formOpen && !editingTeamMember && !editingTeamProfile && isAdmin && <Modal error={error} title="Add staff account" busy={busy} onClose={() => !busy && setFormOpen(false)}><TeamAccessForm initial={null} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void saveTeamAccess(event)}/></Modal>}</>}
      {tab === "Documents" && <>
        {role === "partner_admin" ? <>
          {riderDocumentGroups.map(group => <details className="panel document-group" key={`rider-${group.id}`}><summary><span><b>{group.name}</b><small>{group.documents.length} document{group.documents.length === 1 ? "" : "s"}</small></span></summary><RecordTable rows={group.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Document details", row, collection: "documents" })} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></details>)}
          {unlinkedRiderDocuments.length > 0 && <details className="panel document-group"><summary><span><b>Unlinked rider documents</b><small>{unlinkedRiderDocuments.length} document{unlinkedRiderDocuments.length === 1 ? "" : "s"}</small></span></summary><RecordTable rows={unlinkedRiderDocuments} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Document details", row, collection: "documents" })} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></details>}
          {motorcycleDocumentGroups.map(group => <details className="panel document-group" key={`motorcycle-${group.id}`}><summary><span><b>{group.name}</b><small>Motorcycle documents · {group.documents.length} file{group.documents.length === 1 ? "" : "s"}</small></span></summary><RecordTable rows={group.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy} onRowClick={row => setSelectedRecord({ title: "Document details", row, collection: "documents" })} onEdit={row => void openFile(row)} actionLabels={["Open", "Delete"]}/></details>)}
          {rows.documents.length === 0 && <section className="panel records-panel"><p>No documents have been uploaded yet.</p></section>}
        </> : <section className="panel records-panel document-group"><div className="panel-heading"><div><h3>{profileName || "Your documents"}</h3><p>{rows.documents.length} document{rows.documents.length === 1 ? "" : "s"}</p></div></div><RecordTable rows={rows.documents} columns={["name", "documentType", "createdAt"]} columnLabels={{ documentType: "Type", createdAt: "Date uploaded" }} role={role} busy={busy}/></section>}
        {formOpen && <Modal error={error} title="Upload protected document" busy={busy} onClose={() => !busy && setFormOpen(false)}><DocumentForm role={role} busy={busy} onCancel={() => setFormOpen(false)} onSubmit={event => void uploadDocument(event)}/></Modal>}
      </>}
      {tab === "Rentals" && role === "rider" && <section className="panel rider-rentals"><h2>Your rentals and agreements</h2>{rentalRows.length === 0 ? <p>No rentals yet.</p> : rentalRows.map(rental => <article className="rental-agreement-card" key={rental.id}><div><h3>{text(rental.motorcycleLabel)}</h3><p>{text(rental.startDate)}{rental.endDate ? ` to ${text(rental.endDate)}` : ""} · {cash(rental.weeklyRate)} per week</p><span className="rental-state">{labelMap[String(rental.status)] ?? text(rental.status)}{rental.agreementStatus ? ` · Agreement ${labelMap[String(rental.agreementStatus)] ?? text(rental.agreementStatus)}` : ""}</span></div>{typeof rental.agreementText === "string" && <button className="primary-button" onClick={() => { setAgreementToReview(rental); setSignatureName(profileName ?? ""); }}>{rental.agreementStatus === "pending" ? "Review and accept" : "View agreement"}</button>}</article>)}</section>}
    </div></main>
  </div>;
}

function CollectionAppointmentForm({ initial, busy, onCancel, onSubmit }: { initial: Row; busy: boolean; onCancel: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>The rider will receive an email with the collection time, location, and notes.</p><div className="form-grid"><label>Collection date and time<input type="datetime-local" name="collectionAppointmentAt" required defaultValue={datetimeLocal(initial.collectionAppointmentAt)}/></label><label>Collection location<input name="collectionLocation" required maxLength={240} defaultValue={text(initial.collectionLocation)}/></label><label className="wide-field">Instructions for the rider<textarea name="collectionInstructions" rows={3} maxLength={1000} defaultValue={text(initial.collectionInstructions)}/></label></div><div className="form-actions"><ProgressButton busy={busy} label="Save appointment and notify rider"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}

function WeeklyInspectionForm({ busy, weekEnding, onSubmit }: { busy: boolean; weekEnding: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form weekly-inspection-form" onSubmit={onSubmit}><div className="form-grid"><label>Odometer reading (km)<input type="number" name="odometerKm" min="0" max="9999999" step="1" required inputMode="numeric"/></label><label className="wide-field">Motorcycle inspection photos<input type="file" name="inspectionPhotos" accept="image/jpeg,image/png" capture="environment" multiple required/><small>Use the camera to capture 2–6 clear JPG or PNG photos. Due Sunday {dateText(weekEnding)} at 18:00.</small></label></div><div className="form-actions"><ProgressButton busy={busy} label="Submit weekly check-in"/></div></form>;
}

function FieldInput({ field, value }: { field: Field; value?: string }) {
  if (field.type === "file") return <label>{field.label}<input name={field.name} type="file" required={field.required} accept="application/pdf,image/jpeg,image/png"/></label>;
  if (field.type === "select") return <label>{field.label}<select name={field.name} defaultValue={value ?? field.choices?.[0]?.value ?? field.options?.[0]} required={field.required}>{field.choices?.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}{field.options?.map(option => <option key={option} value={option}>{labelMap[option] ?? option}</option>)}</select></label>;
  return <label>{field.label}<input name={field.name} type={field.type ?? "text"} defaultValue={value} required={field.required} min={field.min} step={field.type === "number" ? "0.01" : undefined}/></label>;
}

function RecordForm({ spec, initial, standardRate, motorcycles, riders, users, expenseCategories, busy, onCancel, onSubmit }: { spec: NonNullable<typeof specs[Tab]>; initial: Row | null; standardRate: number; motorcycles: Row[]; riders: Row[]; users: Row[]; expenseCategories: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const fields = spec.fields.map(field => {
    if (field.name === "motorcycleId") return { ...field, choices: motorcycles.map(bike => ({ value: bike.id, label: motorcycleLabelForForm(bike) })) };
    if (field.name === "riderId") return { ...field, choices: riders.map(rider => ({ value: rider.id, label: String(rider.fullName ?? "Rider") })) };
    if (field.name === "userUid") return { ...field, choices: [{ value: "", label: "No linked portal account" }, ...users.map(person => ({ value: person.id, label: `${String(person.fullName ?? person.email ?? "User")} · ${String(person.role ?? "unassigned").replaceAll("_", " ")}` }))] };
    if (field.name === "categoryId") return { ...field, choices: expenseCategories.filter(category => category.status === "active").map(category => ({ value: category.id, label: String(category.name ?? "Category") })) };
    return field;
  });
  return <form className="data-form" onSubmit={onSubmit}><div className="form-grid">{fields.map(field => <FieldInput key={field.name} field={field} value={initial ? String(initial[field.name] ?? "") : field.name === "weeklyRate" ? String(standardRate) : spec.collection === "rentals" && field.name === "status" ? "pending_acceptance" : undefined}/>)}</div><div className="form-actions"><ProgressButton busy={busy} label="Save"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function motorcycleLabelForForm(bike: Row) { const registration = String(bike.registrationNumber ?? bike.fleetCode ?? "Unregistered"); return `${registration} - ${String(bike.model ?? "Model")} + ${String(bike.make ?? "Make")}`; }
function TransactionForm({ kind, role, motorcycles, users, expenseCategories, busy, onCancel, onSubmit }: { kind: "income" | "expense"; role: Role; motorcycles: Row[]; users: Row[]; expenseCategories: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const [linkedEntityType, setLinkedEntityType] = useState("general");
  const [frequency, setFrequency] = useState("once");
  const riders = users.filter(user => user.role === "rider");
  const activeCategories = expenseCategories.filter(category => category.status === "active");
  return <form className="data-form" onSubmit={onSubmit}>
    <p>{kind === "expense" ? "Record the source document details from the receipt or supplier invoice. Category and VAT tags are bookkeeping notes only; confirm treatment with your tax practitioner." : "Link this payment to the bike or person it belongs to and capture the date and source reference."}</p>
    <div className="form-grid">
      <FieldInput field={{ name: "description", label: "Description", required: true }}/>
      {kind === "expense" ? <label>Expense category<select name="categoryId" required defaultValue=""><option value="" disabled>{activeCategories.length ? "Select category" : "Create a category first"}</option>{activeCategories.map(category => <option key={category.id} value={category.id}>{String(category.name)} - {labelMap[String(category.taxTreatment)] ?? "Review tax treatment"}</option>)}</select></label> : <FieldInput field={{ name: "category", label: "Category", required: true }}/>}
      <FieldInput field={{ name: "amount", label: "Amount (ZAR)", type: "number", min: 0.01, required: true }}/>
      {frequency === "once" && <FieldInput field={{ name: "transactionDate", label: "Date on source record", type: "date", required: true }} value={joburgDate(new Date())}/>}
      {frequency === "once" && <FieldInput field={{ name: "counterparty", label: kind === "expense" ? "Supplier name" : "Customer / payer name" }}/>}
      {frequency === "once" && <FieldInput field={{ name: "sourceDocumentNumber", label: "Invoice / receipt number" }}/>}
      {frequency === "once" && kind === "expense" && <><FieldInput field={{ name: "vatAmount", label: "VAT amount shown on source document (ZAR)", type: "number", min: 0 }}/><FieldInput field={{ name: "vatEvidence", label: "VAT evidence status (recording only)", type: "select", options: ["not_recorded", "tax_invoice_received", "no_tax_invoice", "not_applicable", "needs_review"], required: true }} value="not_recorded"/></>}
      {kind === "expense" && <label>Frequency<select name="frequency" value={frequency} onChange={event => setFrequency(event.target.value)}><option value="once">One-time expense</option><option value="daily">Daily reminder</option><option value="weekly">Weekly reminder</option><option value="fortnightly">Fortnightly reminder</option><option value="monthly">Monthly reminder</option><option value="quarterly">Quarterly reminder</option><option value="annually">Annual reminder</option></select></label>}
      {kind === "expense" && frequency !== "once" && <FieldInput field={{ name: "nextDueDate", label: "Next due date", type: "date", required: true }} value={joburgDate(new Date())}/>}
      {role !== "rider" && frequency === "once" && <label>Link this {kind === "expense" ? "expense" : "payment"} to<select name="linkedEntityType" value={linkedEntityType} onChange={event => setLinkedEntityType(event.target.value)}><option value="general">General - no bike or person</option><option value="motorcycle">Motorcycle</option><option value="rider">Rider</option><option value="user">Other user / partner</option></select></label>}
      {role !== "rider" && frequency === "once" && linkedEntityType === "motorcycle" && <label>Motorcycle<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select motorcycle</option>{motorcycles.map(bike => <option key={bike.id} value={bike.id}>{motorcycleLabelForForm(bike)}</option>)}</select></label>}
      {role !== "rider" && frequency === "once" && linkedEntityType === "rider" && <label>Rider<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select rider</option>{riders.map(rider => <option key={rider.id} value={rider.id}>{text(rider.fullName) || "Rider"}</option>)}</select></label>}
      {role !== "rider" && frequency === "once" && linkedEntityType === "user" && <label>User or partner<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select user</option>{users.map(user => <option key={user.id} value={user.id}>{text(user.fullName) || "User"} - {text(user.role).replaceAll("_", " ")}</option>)}</select></label>}
      {kind === "expense" && frequency === "once" && role !== "rider" && linkedEntityType === "general" && <label className="form-wide">Comments about this general expense<textarea name="comments" maxLength={2000} required rows={4} placeholder="For example: travel to the traffic department to pay motorcycle tickets."/></label>}
    </div>
    {role === "rider" && <div className="modal-info">This payment claim will be linked to your rider account.</div>}
    {kind === "expense" && frequency !== "once" && <div className="modal-info">This creates a reminder only. It does not create an expense transaction or mark anything as paid.</div>}
    {kind === "expense" && activeCategories.length === 0 && <div className="modal-info">Add an expense category in Expense categories before recording an expense.</div>}
    {frequency === "once" && <div className="modal-info">Keep the original invoice, receipt, contract or other supporting record. The values entered here are not verified and do not establish deductibility, VAT entitlement or SARS compliance.</div>}
    {kind === "income" && <div className="modal-info">Saved as pending. Only an administrator can confirm receipt.</div>}
    <div className="form-actions"><ProgressButton busy={busy} label={kind === "expense" && frequency !== "once" ? "Save reminder" : "Save pending"} disabled={kind === "expense" && activeCategories.length === 0}/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}
function PayrollForm({ employees, busy, onCancel, onSubmit }: { employees: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const active = employees.filter(employee => employee.status === "active");
  const today = joburgDate(new Date());
  return <form className="data-form" onSubmit={onSubmit}><div className="modal-info">Enter amounts reviewed by your payroll practitioner or payroll system. PAYE, UIF and SDL are not calculated or validated against current SARS rules here. This internal workpaper does not file an EMP201, EMP501, IRP5 or IT3(a).</div><div className="form-grid"><label>Employee / contractor<select name="employeeRecordId" required defaultValue=""><option value="" disabled>{active.length ? "Select person" : "Add an active employee in HR first"}</option>{active.map(employee => <option value={employee.id} key={employee.id}>{String(employee.fullName ?? "Worker")} · {employee.employmentType === "contractor" ? "Contractor" : "Employee"}</option>)}</select></label><FieldInput field={{ name: "payPeriod", label: "Pay period (YYYY-MM)", required: true }} value={today.slice(0, 7)}/><FieldInput field={{ name: "payDate", label: "Pay date", type: "date", required: true }} value={today}/><FieldInput field={{ name: "gross", label: "Gross pay (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "paye", label: "PAYE entered from reviewed calculation (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "employeeUif", label: "Employee UIF (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "employerUif", label: "Employer UIF (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "sdl", label: "SDL (ZAR)", type: "number", min: 0, required: true }}/><FieldInput field={{ name: "otherDeductions", label: "Other deductions (ZAR)", type: "number", min: 0 }}/></div><div className="form-actions"><ProgressButton busy={busy} label="Save draft workpaper" disabled={!active.length}/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function DueTaskForm({ motorcycles, users, busy, onCancel, onSubmit }: { motorcycles: Row[]; users: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const [linkType, setLinkType] = useState("general");
  const riders = users.filter(user => user.role === "rider");
  return <form className="data-form" onSubmit={onSubmit}><p>Save an additional reminder for a ticket, renewal, appointment, or other deadline.</p><div className="form-grid"><FieldInput field={{ name: "title", label: "Task", required: true }}/><FieldInput field={{ name: "dueDate", label: "Due date", type: "date", required: true }}/><FieldInput field={{ name: "description", label: "Notes" }}/><label>Related to<select name="linkType" value={linkType} onChange={event => setLinkType(event.target.value)}><option value="general">General task</option><option value="motorcycle">Motorcycle</option><option value="rider">Rider</option><option value="user">Other user / partner</option></select></label>{linkType === "motorcycle" && <label>Motorcycle<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select motorcycle</option>{motorcycles.map(bike => <option key={bike.id} value={bike.id}>{motorcycleLabelForForm(bike)}</option>)}</select></label>}{linkType === "rider" && <label>Rider<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select rider</option>{riders.map(rider => <option key={rider.id} value={rider.id}>{text(rider.fullName) || "Rider"}</option>)}</select></label>}{linkType === "user" && <label>User or partner<select name="linkedEntityId" required defaultValue=""><option value="" disabled>Select user</option>{users.map(user => <option key={user.id} value={user.id}>{text(user.fullName) || "User"} · {text(user.role).replaceAll("_", " ")}</option>)}</select></label>}</div><div className="form-actions"><ProgressButton busy={busy} label="Save task"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}
function ArrangementForm({ invoice, busy, onCancel, onSubmit }: { invoice: Row; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>Late fees pause through the agreed date. Record arrangements made directly with the rider.</p><div className="form-grid"><FieldInput field={{ name: "arrangementUntil", label: "Arrangement through", type: "date", required: true }} value={String(invoice.arrangementUntil ?? invoice.dueDate ?? "")}/></div><div className="form-actions"><ProgressButton busy={busy} label="Save arrangement"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}

function InvoiceForm({ riders, busy, onCancel, onSubmit }: { riders: Row[]; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><p>Generate a rider-specific invoice for a traffic fine or another charge. An optional arrangement date pauses late fees through that date.</p><div className="form-grid"><label>Rider<select name="riderId" required defaultValue=""><option value="" disabled>Select rider</option>{riders.filter(rider => typeof rider.userId === "string").map(rider => <option key={rider.id} value={rider.id}>{text(rider.fullName)}</option>)}</select></label><label>Invoice type<select name="kind"><option value="traffic_fine">Traffic fine</option><option value="other_charge">Other charge</option></select></label><FieldInput field={{ name: "description", label: "Description", required: true }}/><FieldInput field={{ name: "amount", label: "Amount (ZAR)", type: "number", min: 0.01, required: true }}/><FieldInput field={{ name: "dueDate", label: "Due date (payment due by 20:00)", type: "date", required: true }} value={nextWednesdayDate(new Date())}/><FieldInput field={{ name: "arrangementUntil", label: "Agreed extension through (optional)", type: "date" }}/></div><div className="form-actions"><ProgressButton busy={busy} label="Generate invoice"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
}

function TeamAccessForm({ initial, busy, onCancel, onSubmit }: { initial: Row | null; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  const existing = Array.isArray(initial?.permissions) ? initial.permissions.filter((permission): permission is string => typeof permission === "string") : [];
  return <form className="data-form" onSubmit={onSubmit}>
    <div className="form-grid">
      <label>Full name<input name="fullName" required defaultValue={String(initial?.fullName ?? "")}/></label>
      <label>Firebase Authentication email<input name="email" type="email" required={!initial} readOnly={Boolean(initial)} defaultValue={String(initial?.email ?? "")}/></label>
      <label>Job title<input name="jobTitle" required placeholder="Payroll administrator, HR…" defaultValue={String(initial?.jobTitle ?? "")}/></label>
    </div>
    {!initial && <p className="modal-info">This email is used to create the Firebase Authentication account; the profile email is saved from the email Firebase returns after account creation. The staff member receives a password setup email. Grant only the modules needed for their role.</p>}
    <div className="table-wrap permission-table-wrap"><table className="permission-table"><thead><tr><th>Module</th><th>View</th><th>Manage</th></tr></thead><tbody>{ACCESS_MODULES.map(module => <tr key={module.key}><td>{module.label}</td><td><label className="permission-choice"><input type="checkbox" name="permission" value={`${module.key}.read`} defaultChecked={existing.includes(`${module.key}.read`) || existing.includes(`${module.key}.write`)}/>View</label></td><td><label className="permission-choice"><input type="checkbox" name="permission" value={`${module.key}.write`} defaultChecked={existing.includes(`${module.key}.write`)}/>Manage</label></td></tr>)}</tbody></table></div>
    <div className="form-actions"><ProgressButton busy={busy} label={initial ? "Save access" : "Create staff account"}/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}

function TeamProfileForm({ initial, busy, onCancel, onSubmit }: { initial: Row; busy: boolean; onCancel: () => void; onSubmit: (e: FormEvent<HTMLFormElement>) => void }) {
  return <form className="data-form" onSubmit={onSubmit}><div className="modal-info">HR can update this staff profile’s name and job title. Portal roles and module access remain controlled by an administrator.</div><div className="form-grid"><label>Full name<input name="fullName" required defaultValue={String(initial.fullName ?? "")}/></label><label>Firebase Authentication email<input type="email" readOnly value={String(initial.email ?? "")}/></label><label>Job title<input name="jobTitle" required defaultValue={String(initial.jobTitle ?? "")}/></label></div><div className="form-actions"><ProgressButton busy={busy} label="Save HR profile"/><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div></form>;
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
  return <button type="submit" className="primary-button progress-button" disabled={busy || disabled}>{busy && <span className="spinner" aria-hidden="true"/>}{busy ? "Saving…" : label}</button>;
}
function Modal({ title, busy, error, onClose, children }: { title: string; busy: boolean; error?: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="workspace-modal-title">{busy && <div className="modal-progress" role="progressbar" aria-label="Saving changes"><span/></div>}<div className="modal-heading"><div><span className="eyebrow">UPDAZE MOBILITY</span><h2 id="workspace-modal-title">{title}</h2></div><button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label="Close dialog"><X size={18}/></button></div>{error && <div className="auth-error" role="alert">{error}</div>}{children}</section></div>;
}
function RecordTable({ rows, columns, columnLabels = {}, role, busy, onEdit, onDelete, onRowClick, readOnly = false, canManage = false, actionLabels = ["Edit", "Delete"] }: { rows: Row[]; columns: string[]; columnLabels?: Record<string, string>; role: Role; busy: boolean; onEdit?: (row: Row) => void; onDelete?: (row: Row) => void; onRowClick?: (row: Row) => void; readOnly?: boolean; canManage?: boolean; actionLabels?: [string, string] }) {
  const [search, setSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const candidates = ["status", "agreementStatus", "make", "model", "kind", "category", "documentType"];
  const filters = candidates.map(key => ({ key, values: [...new Set(rows.map(row => row[key]).filter((value): value is string => typeof value === "string" && value.length > 0))].sort() })).filter(filter => (filter.key === "status" || filter.key === "agreementStatus" ? filter.values.length > 0 : filter.values.length > 1) && filter.values.length <= 30);
  const queryText = search.trim().toLocaleLowerCase();
  const visibleRows = rows.filter(row => {
    const matchesText = !queryText || Object.entries(row).some(([key, value]) => !["id", "userUid", "riderUid", "createdBy", "driveFileId"].includes(key) && (typeof value === "string" || typeof value === "number") && String(value).toLocaleLowerCase().includes(queryText));
    return matchesText && filters.every(filter => !activeFilters[filter.key] || String(row[filter.key] ?? "") === activeFilters[filter.key]);
  });
  const showControls = rows.length > 0;
  return <section className="panel records-panel">{showControls && <div className="record-tools"><label className="record-search"><span className="sr-only">Search records</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search this list…"/></label>{filters.map(filter => <label className="record-filter" key={filter.key}><span className="sr-only">Filter by {filter.key}</span><select value={activeFilters[filter.key] ?? ""} onChange={event => setActiveFilters(current => ({ ...current, [filter.key]: event.target.value }))}><option value="">All {filter.key === "status" || filter.key === "agreementStatus" ? "statuses" : filter.key.replace(/([A-Z])/g, " $1").toLowerCase()}</option>{filter.values.map(value => <option key={value} value={value}>{labelMap[value] ?? value}</option>)}</select></label>)}<span className="record-count">{visibleRows.length} of {rows.length}</span></div>}<div className="table-wrap"><table><thead><tr>{columns.map(col => <th key={col}>{columnLabels[col] ?? col.replace(/[A-Z]/g, c => ` ${c}`).toUpperCase()}</th>)}{(onEdit || onDelete) && <th>ACTIONS</th>}</tr></thead><tbody>{visibleRows.length === 0 ? <tr><td colSpan={columns.length + ((onEdit || onDelete) ? 1 : 0)}>{rows.length ? "No matching records." : "No records yet."}</td></tr> : visibleRows.map(row => <tr key={row.id} className={onRowClick ? "clickable-row" : undefined} onClick={onRowClick ? () => onRowClick(row) : undefined} onKeyDown={onRowClick ? event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onRowClick(row); } } : undefined} tabIndex={onRowClick ? 0 : undefined} role={onRowClick ? "button" : undefined}>{columns.map(col => <td key={col}>{["status", "agreementStatus"].includes(col) && row[col] ? <StatusMark value={String(row[col])}/> : col === "amount" || col.toLowerCase().includes("price") || col.toLowerCase().includes("cost") || col.toLowerCase().includes("vat") || col === "gross" || col === "paye" || col === "employeeUif" || col === "employerUif" || col === "sdl" || col === "otherDeductions" || col === "netPay" || col === "weeklyRate" ? cash(row[col]) : col === "createdAt" || col.toLowerCase().includes("date") || col === "paidAt" ? dateText(row[col]) : labelMap[String(row[col])] ?? text(row[col])}</td>)}{(onEdit || onDelete) && <td className="row-actions">{onEdit && <button className="text-button" disabled={busy || readOnly || (actionLabels[0] !== "Open" && role !== "partner_admin" && !canManage) || (actionLabels[0] === "Approve / mark paid" && !["draft", "approved"].includes(String(row.status))) || (["Confirm", "Mark paid"].includes(actionLabels[0]) && row.status !== "pending" && row.status !== "scheduled" && row.status !== "late")} onClick={event => { event.stopPropagation(); onEdit(row); }}><Pencil size={14}/>{actionLabels[0]}</button>}{onDelete && <button className="text-button" disabled={busy || readOnly || (role !== "partner_admin" && !canManage) || (actionLabels[1] === "Reject" && row.status !== "pending")} onClick={event => { event.stopPropagation(); onDelete(row); }}><Trash2 size={14}/>{actionLabels[1]}</button>}</td>}</tr>)}</tbody></table></div></section>;
}

function StatusMark({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  const good = ["available", "active", "approved", "completed", "confirmed", "paid", "accepted"].includes(normalized);
  const warning = ["reserved", "pending", "pending_acceptance", "scheduled", "in_progress", "late", "due_soon"].includes(normalized);
  const urgent = normalized === "overdue";
  const maintenance = ["maintenance", "open"].includes(normalized);
  const Icon = good ? CheckCircle2 : urgent ? CircleAlert : warning ? Clock3 : maintenance ? Wrench : normalized === "retired" || normalized === "cancelled" ? Archive : CircleAlert;
  return <span className={`status-mark ${good ? "good" : urgent ? "urgent" : warning ? "warning" : maintenance ? "maintenance" : "neutral"}`}><Icon size={15}/>{labelMap[value] ?? value.replaceAll("_", " ")}</span>;
}

function RecordDetails({ row }: { row: Row }) {
  const entries = Object.entries(row).filter(([key, value]) => value !== undefined && value !== null && !["id", "createdBy", "updatedBy", "userUid", "riderUid", "driveFileId", "driveUrl", "agreementText"].includes(key) && !/(?:uid|^id$|Id$|passport|identityNumber)/i.test(key) && (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value instanceof Timestamp));
  return <dl className="detail-grid">{entries.length ? entries.map(([key, value]) => {
    const label = key.replace(/([A-Z])/g, " $1").replace(/^./, letter => letter.toUpperCase());
    const display = typeof value === "boolean" ? value ? "Yes" : "No" : value instanceof Timestamp ? dateText(value) : typeof value === "number" && /(amount|price|cost|rate|reserve|reimbursable)/i.test(key) ? cash(value) : labelMap[String(value)] ?? String(value);
    return <div key={key}><dt>{label}</dt><dd>{display}</dd></div>;
  }) : <p>No additional details have been saved.</p>}</dl>;
}
