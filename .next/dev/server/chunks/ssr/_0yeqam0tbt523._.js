(()=>{"use strict";module.exports=["[project]/app/apply/page.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>ApplyPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$firebase$2f$auth$2f$dist$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/firebase/auth/dist/index.mjs [app-ssr] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$auth$2f$dist$2f$node$2d$esm$2f$totp$2d$I265uCa_$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__x__as__createUserWithEmailAndPassword$3e$__ = __turbopack_context__.i("[project]/node_modules/@firebase/auth/dist/node-esm/totp-I265uCa_.js [app-ssr] (ecmascript) <export x as createUserWithEmailAndPassword>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$auth$2f$dist$2f$node$2d$esm$2f$totp$2d$I265uCa_$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__af__as__signInWithEmailAndPassword$3e$__ = __turbopack_context__.i("[project]/node_modules/@firebase/auth/dist/node-esm/totp-I265uCa_.js [app-ssr] (ecmascript) <export af as signInWithEmailAndPassword>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$firebase$2f$firestore$2f$dist$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/firebase/firestore/dist/index.mjs [app-ssr] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__t__as__doc$3e$__ = __turbopack_context__.i("[project]/node_modules/@firebase/firestore/dist/common-CSCnbSE9.node.mjs [app-ssr] (ecmascript) <export t as doc>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@firebase/firestore/dist/index.node.mjs [app-ssr] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__ = __turbopack_context__.i("[project]/node_modules/@firebase/firestore/dist/common-CSCnbSE9.node.mjs [app-ssr] (ecmascript) <export bk as serverTimestamp>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/firebase/client.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$drive$2d$upload$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/drive-upload.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
const base = ("TURBOPACK compile-time value", "") ?? "";
const depositUrl = process.env.NEXT_PUBLIC_DEPOSIT_PAYMENT_URL;
const citizenDocs = [
    {
        key: "identity",
        title: "South African identity document",
        help: "Upload a certified copy of your SA ID. Do not enter the ID number into this form.",
        required: true
    },
    {
        key: "licence",
        title: "Valid motorcycle licence",
        help: "Upload a clear, certified copy showing the valid motorcycle licence category.",
        required: true
    },
    {
        key: "address",
        title: "Recent proof of your address",
        help: "Upload a recent utility bill, bank statement or other accepted proof.",
        required: true
    },
    {
        key: "kinIdentity",
        title: "Next of kin ID or passport",
        help: "Upload a certified copy of your next of kin's ID or passport.",
        required: true
    },
    {
        key: "kinAddress",
        title: "Next of kin proof of address",
        help: "Upload recent proof of your next of kin's address.",
        required: true
    }
];
const nonCitizenDocs = [
    {
        key: "passport",
        title: "Passport",
        help: "Upload a certified copy of your valid passport and relevant entry or residence permit where applicable.",
        required: true
    },
    {
        key: "licence",
        title: "Valid motorcycle licence",
        help: "Upload a clear, certified copy showing a licence valid for use in South Africa.",
        required: true
    },
    {
        key: "address",
        title: "Recent proof of your address",
        help: "Upload a recent utility bill, bank statement or other accepted proof.",
        required: true
    },
    {
        key: "kinIdentity",
        title: "Next of kin ID or passport",
        help: "Upload a certified copy of your next of kin's ID or passport.",
        required: true
    },
    {
        key: "kinAddress",
        title: "Next of kin proof of address",
        help: "Upload recent proof of your next of kin's address.",
        required: true
    }
];
const initial = {
    fullName: "",
    dateOfBirth: "",
    citizen: "yes",
    email: "",
    password: "",
    phone: "",
    address: "",
    city: "",
    nextName: "",
    nextRelationship: "",
    nextPhone: ""
};
function ApplyPage() {
    const [step, setStep] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const [applicant, setApplicant] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(initial);
    const [files, setFiles] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({});
    const [uploadedDocs, setUploadedDocs] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({});
    const [accepted, setAccepted] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [accountCreated, setAccountCreated] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const steps = [
        "Requirements",
        "Personal details",
        "Contact & account",
        "Next of kin",
        "Documents & deposit"
    ];
    const docs = applicant.citizen === "yes" ? citizenDocs : nonCitizenDocs;
    function set(key, value) {
        setApplicant((current)=>({
                ...current,
                [key]: value
            }));
    }
    function phoneE164(value) {
        const trimmed = value.replace(/[\s()-]/g, "");
        return trimmed.startsWith("0") ? `+27${trimmed.slice(1)}` : trimmed.startsWith("+") ? trimmed : `+${trimmed}`;
    }
    async function createAccount() {
        if (!__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"] || !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"]) throw new Error("Firebase is not configured.");
        if (applicant.password.length < 8) throw new Error("Use a password with at least 8 characters.");
        let account;
        try {
            account = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$auth$2f$dist$2f$node$2d$esm$2f$totp$2d$I265uCa_$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__x__as__createUserWithEmailAndPassword$3e$__["createUserWithEmailAndPassword"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"], applicant.email.trim().toLowerCase(), applicant.password);
        } catch (error) {
            if (!(error && typeof error === "object" && "code" in error && error.code === "auth/email-already-in-use")) throw error;
            account = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$auth$2f$dist$2f$node$2d$esm$2f$totp$2d$I265uCa_$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__af__as__signInWithEmailAndPassword$3e$__["signInWithEmailAndPassword"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"], applicant.email.trim().toLowerCase(), applicant.password);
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
        setStep((value)=>Math.min(4, value + 1));
    }
    async function accountStep() {
        setBusy(true);
        setError("");
        try {
            await createAccount();
            setError("Account created. Your mobile number is saved as a contact number; phone verification is currently disabled.");
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not create the account or send a code.");
        } finally{
            setBusy(false);
        }
    }
    async function finish(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            if (!__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"]?.currentUser || !__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"]) throw new Error("Sign in again to continue your application.");
            if (!accepted) throw new Error("Please confirm the privacy and application declarations.");
            if (!accountCreated) throw new Error("Create your account before submitting the application.");
            const missing = docs.find((item)=>item.required && !files[item.key]);
            if (missing) throw new Error(`Upload: ${missing.title}.`);
            const uid = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"].currentUser.uid;
            const depositReference = `UPDAZE-${crypto.randomUUID()}`;
            const profileRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__t__as__doc$3e$__["doc"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"], "profiles", uid);
            const riderRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__t__as__doc$3e$__["doc"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"], "riders", uid);
            const [existingProfile, existingRider] = await Promise.all([
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getDoc"])(profileRef),
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getDoc"])(riderRef)
            ]);
            if (existingProfile.exists() && existingProfile.data().role !== "rider") throw new Error("This account already has a different workspace role.");
            if (!existingProfile.exists() || !existingRider.exists()) {
                const application = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["writeBatch"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"]);
                if (!existingProfile.exists()) application.set(profileRef, {
                    fullName: applicant.fullName.trim(),
                    role: "rider",
                    applicationStatus: "pending_review",
                    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__["serverTimestamp"])()
                });
                if (!existingRider.exists()) application.set(riderRef, {
                    userId: uid,
                    fullName: applicant.fullName.trim(),
                    email: applicant.email.trim().toLowerCase(),
                    phone: phoneE164(applicant.phone),
                    dateOfBirth: applicant.dateOfBirth,
                    citizenship: applicant.citizen === "yes" ? "south_african" : "non_south_african",
                    residentialAddress: applicant.address.trim(),
                    city: applicant.city.trim(),
                    nextOfKinName: applicant.nextName.trim(),
                    nextOfKinRelationship: applicant.nextRelationship.trim(),
                    nextOfKinPhone: phoneE164(applicant.nextPhone),
                    status: "application_pending",
                    depositStatus: "pending",
                    depositReference,
                    applicationSubmittedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__["serverTimestamp"])(),
                    privacyAcceptedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__["serverTimestamp"])(),
                    termsAcceptedAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__["serverTimestamp"])()
                });
                await application.commit();
            }
            for (const item of docs){
                const file = files[item.key];
                if (!file) continue;
                if (file.size > 10 * 1024 * 1024) throw new Error(`${item.title} exceeds 10 MB.`);
                if (![
                    "application/pdf",
                    "image/jpeg",
                    "image/png"
                ].includes(file.type)) throw new Error(`${item.title} must be PDF, JPG or PNG.`);
                if (uploadedDocs[item.key]) continue;
                if ((await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["getDoc"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__t__as__doc$3e$__["doc"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"], "documents", `${uid}_${item.key}`))).exists()) continue;
                const uploaded = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$drive$2d$upload$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["uploadPrivateDriveFile"])({
                    endpoint: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$drive$2d$upload$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["DRIVE_UPLOAD_ENDPOINT"],
                    token: await __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["auth"].currentUser.getIdToken(),
                    ownerUid: uid,
                    documentType: item.key,
                    file
                });
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$index$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["setDoc"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__t__as__doc$3e$__["doc"])(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["db"], "documents", `${uid}_${item.key}`), {
                    userUid: uid,
                    createdBy: uid,
                    provider: "google_drive",
                    driveFileId: uploaded.driveFileId,
                    driveUrl: uploaded.driveUrl,
                    name: uploaded.name,
                    documentType: item.key,
                    contentType: uploaded.contentType,
                    size: uploaded.size,
                    createdAt: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$firebase$2f$firestore$2f$dist$2f$common$2d$CSCnbSE9$2e$node$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__bk__as__serverTimestamp$3e$__["serverTimestamp"])()
                });
                setUploadedDocs((current)=>({
                        ...current,
                        [item.key]: uploaded
                    }));
            }
            setStep(5);
            if (depositUrl) {
                const target = new URL(depositUrl);
                target.searchParams.set("amount", "1500.00");
                target.searchParams.set("currency", "ZAR");
                target.searchParams.set("reference", depositReference);
                window.location.assign(target.toString());
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not submit your application.");
        } finally{
            setBusy(false);
        }
    }
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$firebase$2f$client$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["firebaseConfigured"]) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "auth-shell",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "auth-card",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    children: "Applications are unavailable"
                }, void 0, false, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 104,
                    columnNumber: 95
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    children: "Firebase must be configured before rider applications can be accepted."
                }, void 0, false, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 104,
                    columnNumber: 132
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/apply/page.tsx",
            lineNumber: 104,
            columnNumber: 64
        }, this)
    }, void 0, false, {
        fileName: "[project]/app/apply/page.tsx",
        lineNumber: 104,
        columnNumber: 35
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "apply-shell",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "apply-card",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                    className: "apply-brand",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            href: `${base}/login/`,
                            className: "brand",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "brand-mark",
                                    children: "U"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 105,
                                    columnNumber: 149
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                            children: [
                                                "updaze",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                    children: "."
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 105,
                                                    columnNumber: 198
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 105,
                                            columnNumber: 189
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                            children: "MOBILITY"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 105,
                                            columnNumber: 216
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 105,
                                    columnNumber: 184
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 105,
                            columnNumber: 104
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            href: `${base}/login/`,
                            children: "Already have an account? Sign in"
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 105,
                            columnNumber: 249
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 105,
                    columnNumber: 72
                }, this),
                step < 5 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "apply-intro",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow",
                                    children: "RIDER APPLICATION"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 106,
                                    columnNumber: 48
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                    children: "Apply to rent a motorcycle"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 106,
                                    columnNumber: 98
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    children: "Complete each section. Your application and supporting documents will be checked by Updaze Mobility before approval."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 106,
                                    columnNumber: 133
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 106,
                            columnNumber: 19
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                            className: "apply-steps",
                            children: steps.map((label, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                    className: index === step ? "current" : index < step ? "done" : "",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: index + 1
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 106,
                                            columnNumber: 403
                                        }, this),
                                        label
                                    ]
                                }, label, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 106,
                                    columnNumber: 319
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 106,
                            columnNumber: 262
                        }, this),
                        step === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "apply-section",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    children: "Requirements before you apply"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 107,
                                    columnNumber: 57
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                    className: "requirements",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: "Certified copy of your South African ID, or passport if you are not a South African citizen."
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 124
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: "Certified copy of a valid motorcycle licence."
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 225
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: "Recent proof of your residential address."
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 279
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: "Next of kin details, certified ID or passport copy, and recent proof of address."
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 329
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                            children: [
                                                "A refundable security deposit of ",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                    children: "R1 500"
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 107,
                                                    columnNumber: 455
                                                }, this),
                                                ", payable through our payment gate after submitting your application."
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 418
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 107,
                                    columnNumber: 95
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    children: "Documents will be reviewed and verified. Submitting an application does not guarantee rental approval."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 107,
                                    columnNumber: 547
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                                    className: "policy-links",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: `${base}/privacy/`,
                                            children: "Privacy policy & POPIA"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 686
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: `${base}/terms/`,
                                            children: "Terms and conditions"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 107,
                                            columnNumber: 741
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 107,
                                    columnNumber: 656
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "primary-button",
                                    onClick: ()=>setStep(1),
                                    children: "Start application"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 107,
                                    columnNumber: 798
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 107,
                            columnNumber: 22
                        }, this),
                        step === 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "apply-section",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    children: "Personal information"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 108,
                                    columnNumber: 57
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-grid",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Full legal name",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    autoComplete: "name",
                                                    value: applicant.fullName,
                                                    onChange: (e)=>set("fullName", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 108,
                                                    columnNumber: 136
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 108,
                                            columnNumber: 114
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Date of birth",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "date",
                                                    value: applicant.dateOfBirth,
                                                    onChange: (e)=>set("dateOfBirth", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 108,
                                                    columnNumber: 277
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 108,
                                            columnNumber: 257
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 108,
                                    columnNumber: 86
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("fieldset", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("legend", {
                                            children: "Are you a South African citizen?"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 108,
                                            columnNumber: 412
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "choice",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "radio",
                                                    name: "citizen",
                                                    checked: applicant.citizen === "yes",
                                                    onChange: ()=>set("citizen", "yes")
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 108,
                                                    columnNumber: 487
                                                }, this),
                                                "Yes"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 108,
                                            columnNumber: 461
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "choice",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "radio",
                                                    name: "citizen",
                                                    checked: applicant.citizen === "no",
                                                    onChange: ()=>set("citizen", "no")
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 108,
                                                    columnNumber: 637
                                                }, this),
                                                "No, I am a non-citizen"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 108,
                                            columnNumber: 611
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 108,
                                    columnNumber: 402
                                }, this),
                                applicant.citizen === "no" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "apply-hint",
                                    children: "You will need to provide a certified passport copy and any relevant permit during document upload."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 108,
                                    columnNumber: 820
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    className: "primary-button",
                                    onClick: next,
                                    children: "Continue"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 108,
                                    columnNumber: 949
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 108,
                            columnNumber: 22
                        }, this),
                        step === 2 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "apply-section",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    children: "Contact details and account"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 109,
                                    columnNumber: 57
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    children: "Create your sign-in with email and password. Your mobile number is collected for contact; phone verification is currently disabled."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 109,
                                    columnNumber: 93
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-grid",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Email address",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "email",
                                                    autoComplete: "email",
                                                    value: applicant.email,
                                                    onChange: (e)=>set("email", e.target.value),
                                                    required: true,
                                                    disabled: accountCreated
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 109,
                                                    columnNumber: 279
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 259
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Password",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "password",
                                                    autoComplete: "new-password",
                                                    minLength: 8,
                                                    value: applicant.password,
                                                    onChange: (e)=>set("password", e.target.value),
                                                    required: true,
                                                    disabled: accountCreated
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 109,
                                                    columnNumber: 448
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 433
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Mobile number",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "tel",
                                                    autoComplete: "tel",
                                                    placeholder: "+27 82 123 4567",
                                                    value: applicant.phone,
                                                    onChange: (e)=>set("phone", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 109,
                                                    columnNumber: 652
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 632
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 109,
                                    columnNumber: 231
                                }, this),
                                accountCreated && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "apply-success",
                                    children: "Email and password account created."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 109,
                                    columnNumber: 832
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-actions",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            className: "secondary-button",
                                            onClick: ()=>setStep(1),
                                            children: "Back"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 932
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            className: "primary-button",
                                            disabled: busy || !applicant.phone || !applicant.email || !applicant.password || !accountCreated,
                                            onClick: next,
                                            children: busy ? "Please wait…" : "Continue"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 1009
                                        }, this),
                                        !accountCreated && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            className: "secondary-button",
                                            disabled: busy || !applicant.phone || !applicant.email || !applicant.password,
                                            onClick: ()=>void accountStep(),
                                            children: busy ? "Creating account…" : "Create account"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 109,
                                            columnNumber: 1222
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 109,
                                    columnNumber: 901
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 109,
                            columnNumber: 22
                        }, this),
                        step === 3 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "apply-section",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    children: "Residential address and next of kin"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 110,
                                    columnNumber: 57
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-grid",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Residential address",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    autoComplete: "street-address",
                                                    value: applicant.address,
                                                    onChange: (e)=>set("address", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 110,
                                                    columnNumber: 155
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 129
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "City / town",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    autoComplete: "address-level2",
                                                    value: applicant.city,
                                                    onChange: (e)=>set("city", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 110,
                                                    columnNumber: 302
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 284
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Next of kin full name",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    value: applicant.nextName,
                                                    onChange: (e)=>set("nextName", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 110,
                                                    columnNumber: 453
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 425
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Relationship",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    value: applicant.nextRelationship,
                                                    onChange: (e)=>set("nextRelationship", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 110,
                                                    columnNumber: 573
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 554
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                "Next of kin mobile number",
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "tel",
                                                    value: applicant.nextPhone,
                                                    onChange: (e)=>set("nextPhone", e.target.value),
                                                    required: true
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 110,
                                                    columnNumber: 722
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 690
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 110,
                                    columnNumber: 101
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-actions",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            className: "secondary-button",
                                            onClick: ()=>setStep(2),
                                            children: "Back"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 873
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            className: "primary-button",
                                            onClick: next,
                                            children: "Continue"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 110,
                                            columnNumber: 950
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 110,
                                    columnNumber: 842
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 110,
                            columnNumber: 22
                        }, this),
                        step === 4 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                            className: "apply-section",
                            onSubmit: finish,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    children: "Documents and deposit"
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 72
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    children: "Upload certified or recent documents as described. PDF, JPG and PNG up to 10 MB each."
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 102
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "upload-list",
                                    children: docs.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            children: [
                                                item.title,
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("small", {
                                                    children: item.help
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 111,
                                                    columnNumber: 275
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                    type: "file",
                                                    accept: "application/pdf,image/jpeg,image/png",
                                                    required: item.required,
                                                    onChange: (e)=>setFiles((current)=>({
                                                                ...current,
                                                                [item.key]: e.target.files?.[0] ?? null
                                                            }))
                                                }, void 0, false, {
                                                    fileName: "[project]/app/apply/page.tsx",
                                                    lineNumber: 111,
                                                    columnNumber: 301
                                                }, this)
                                            ]
                                        }, item.key, true, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 241
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 194
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "consent",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            type: "checkbox",
                                            checked: accepted,
                                            onChange: (e)=>setAccepted(e.target.checked),
                                            required: true
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 530
                                        }, this),
                                        "I confirm the details are accurate and agree to the ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: `${base}/privacy/`,
                                            target: "_blank",
                                            rel: "noreferrer",
                                            children: "privacy policy and POPIA notice"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 680
                                        }, this),
                                        " and ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: `${base}/terms/`,
                                            target: "_blank",
                                            rel: "noreferrer",
                                            children: "terms and conditions"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 782
                                        }, this),
                                        "."
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 503
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "deposit-box",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                            children: "Refundable security deposit: R1 500"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 904
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            children: "After submission, you will continue to the configured payment gate. The deposit is recorded as pending until the payment provider confirms it."
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 946
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 875
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "apply-actions",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            className: "secondary-button",
                                            disabled: busy,
                                            onClick: ()=>setStep(3),
                                            children: "Back"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 1132
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "submit",
                                            className: "primary-button",
                                            disabled: busy || !accepted,
                                            children: busy ? "Submitting application…" : "Submit & continue to payment"
                                        }, void 0, false, {
                                            fileName: "[project]/app/apply/page.tsx",
                                            lineNumber: 111,
                                            columnNumber: 1239
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/apply/page.tsx",
                                    lineNumber: 111,
                                    columnNumber: 1101
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 111,
                            columnNumber: 22
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 106,
                    columnNumber: 17
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                    className: "apply-section",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                            children: "Application submitted"
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 112,
                            columnNumber: 46
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            children: "Your account and application have been created. Your documents are awaiting review. The R1 500 deposit must be confirmed by the payment provider and our team."
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 112,
                            columnNumber: 76
                        }, this),
                        !depositUrl && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "auth-error",
                            children: "Payment checkout has not been configured yet. Contact Updaze Mobility to complete the refundable deposit."
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 112,
                            columnNumber: 257
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            className: "primary-button",
                            href: `${base}/`,
                            children: "Go to rider portal"
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 112,
                            columnNumber: 397
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 112,
                    columnNumber: 11
                }, this),
                error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "auth-error",
                    role: "alert",
                    children: error
                }, void 0, false, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 113,
                    columnNumber: 15
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                    className: "apply-footer",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            href: `${base}/privacy/`,
                            children: "Privacy policy"
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 114,
                            columnNumber: 38
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            href: `${base}/terms/`,
                            children: "Terms and conditions"
                        }, void 0, false, {
                            fileName: "[project]/app/apply/page.tsx",
                            lineNumber: 114,
                            columnNumber: 85
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/apply/page.tsx",
                    lineNumber: 114,
                    columnNumber: 5
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/apply/page.tsx",
            lineNumber: 105,
            columnNumber: 40
        }, this)
    }, void 0, false, {
        fileName: "[project]/app/apply/page.tsx",
        lineNumber: 105,
        columnNumber: 10
    }, this);
}
}),"[project]/lib/drive-upload.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "DRIVE_UPLOAD_ENDPOINT",
    ()=>DRIVE_UPLOAD_ENDPOINT,
    "uploadPrivateDriveFile",
    ()=>uploadPrivateDriveFile
]);
const DRIVE_UPLOAD_ENDPOINT = ("TURBOPACK compile-time value", "https://script.google.com/macros/s/AKfycbyFIMZEZQfL6ZryBZgFZiP9EYdxHEKseDUi5PYF4afTcVHiXcO_Qx7vQOtiY5mArvBLmw/exec") || "https://script.google.com/macros/s/AKfycbyFIMZEZQfL6ZryBZgFZiP9EYdxHEKseDUi5PYF4afTcVHiXcO_Qx7vQOtiY5mArvBLmw/exec";
function encodeBase64(bytes) {
    let binary = "";
    const chunkSize = 0x8000;
    for(let offset = 0; offset < bytes.length; offset += chunkSize){
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
}
async function uploadPrivateDriveFile({ endpoint, token, ownerUid, documentType, file }) {
    const requestId = crypto.randomUUID();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const fileBase64 = encodeBase64(bytes);
    return new Promise((resolve, reject)=>{
        const iframe = document.createElement("iframe");
        const form = document.createElement("form");
        const target = `updaze-drive-${requestId}`;
        const timer = window.setTimeout(()=>finish(new Error("Drive upload timed out. Check the Apps Script deployment and try again.")), 120_000);
        iframe.name = target;
        iframe.hidden = true;
        form.method = "POST";
        form.action = endpoint;
        form.target = target;
        form.hidden = true;
        const values = {
            requestId,
            idToken: token,
            ownerUid,
            documentType,
            mimeType: file.type,
            fileBase64
        };
        Object.entries(values).forEach(([name, value])=>{
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = value;
            form.appendChild(input);
        });
        let complete = false;
        function finish(error, value) {
            if (complete) return;
            complete = true;
            window.clearTimeout(timer);
            window.removeEventListener("message", onMessage);
            form.remove();
            iframe.remove();
            if (error) reject(error);
            else if (value) resolve(value);
            else reject(new Error("Drive upload failed."));
        }
        function onMessage(event) {
            const data = event.data;
            if (!data || data.type !== "updaze-drive-upload" || data.requestId !== requestId) return;
            if (data.ok !== true || typeof data.driveFileId !== "string" || typeof data.driveUrl !== "string" || typeof data.name !== "string" || typeof data.contentType !== "string" || typeof data.size !== "number") {
                finish(new Error(typeof data.error === "string" ? data.error : "Drive upload failed."));
                return;
            }
            finish(undefined, {
                driveFileId: data.driveFileId,
                driveUrl: data.driveUrl,
                name: data.name,
                contentType: data.contentType,
                size: data.size
            });
        }
        window.addEventListener("message", onMessage);
        document.body.append(iframe, form);
        form.submit();
    });
}
})];})()

//# sourceMappingURL=_0yeqam0tbt523._.js.map