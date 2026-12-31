# Updaze Mobility

Static Next.js motorcycle rental and fleet portal for South Africa. The frontend can be hosted on GitHub Pages. Firebase Authentication and Firestore provide identity and structured data; a Google Apps Script web app saves protected documents to Drive.

## Local setup
1. Install Node.js 20 or later and run `npm ci`.
2. In Firebase Console, enable Email/Password Authentication and create a Firestore database. New document uploads use Google Drive through Apps Script, not Firebase Storage.
3. Register a Firebase Web app and copy its settings into `.env.local` using `.env.example` as a template.
4. Create a test Auth user. Create `profiles/{auth UID}` in Firestore with `fullName`, `role: "partner_admin"`, and `createdAt`.
5. Deploy > New deployment > Web app. Choose **Execute as me** and allow **Anyone** to invoke the endpoint. It validates Firebase ID tokens and checks rider or admin permissions before uploads and notifications. It emails applicants and partners on submission, riders when agreements are ready, and partners after acceptance or decline. Copy the deployed `/exec` URL.
6. Run `npm run dev`. For a static production preview, run `npm run build` then `npm start`.

## GitHub Pages
In repository Settings → Pages, select GitHub Actions. The workflow deploys the static `out/` folder from `main`. Configure the six Firebase web settings as GitHub Actions secrets used by the build. The project-site base path is currently `/Bike-hire`; change `next.config.ts` if the GitHub repository name or hosting target differs. Add the deployed Pages domain to Firebase Authentication's authorized domains.

Firebase Web config values are public client settings. Never place service-account credentials in the frontend. Firestore rules provide data access control; the Apps Script upload endpoint validates Firebase ID tokens and the rider/admin profile before writing to Drive.

## Data and access
Collections: `profiles`, `motorcycles`, `riders`, `rentals`, `invoices`, `transactions`, `fundingAgreements`, `fundingRepayments`, `maintenanceRecords`, `dueTasks`, `documents`, `businessSettings`, and `auditLogs`. Riders query only documents linked to their Firebase UID. Partner finance has business and transaction access; partner admins manage records and confirm transactions. Payments and expenses can carry a motorcycle, rider, or user link; general entries remain available. The Due tasks view includes automatic 60-day expiry reminders plus saved tasks.

Transaction submissions remain pending until an admin confirms or rejects them. Financial calculations include confirmed income and expenses, this month's scheduled funding repayment, configured reserves, and configured partner shares. Partner 1 acquisition reimbursement is purchase price plus approved acquisition costs; the separate excluded personal-cost field is not included in that amount.

Application and document uploads are sent to a private Google Drive folder by a Firebase-authenticated Google Apps Script endpoint. Files are limited to PDF/JPG/PNG up to 10 MB. Rider files are organized by Firebase UID; motorcycle files use `bike-{motorcycle document ID}` folders. Bike documents are linked by motorcycle ID in Firestore. Rental creation snapshots a versioned agreement onto the rental and reserves the selected bike; the rider reviews and accepts in the portal, which atomically activates the rental and marks the bike rented. Declining cancels the rental and releases the bike. Do not store South African identity numbers as plaintext. Review and deploy `firestore.rules` before entering any real records. Existing legacy files in Firebase Storage remain in that bucket and require Storage access to open.

## Checks
- `npm test` runs the pure financial calculation tests.
- `npm run lint` checks source lint rules.
- `npm run build` builds the static export.
- Deploy updated Firestore rules with `firebase deploy --only firestore:rules` before using linked transaction fields or saved due tasks.

## Production readiness
CRUD screens are wired for fleet, riders, rentals, invoices, transactions, funding schedules, maintenance records, business settings, reports, and protected document uploads. Accepted rentals create the first weekly invoice; riders can generate later weekly invoices through the agreement end date. Invoices are due Wednesdays at 20:00 South Africa time, with an R50 per started late day fee unless an admin records an arrangement. Admins can create rider charge invoices and confirm payment; confirmed invoice payments are recorded in income. Apps Script generates and stores invoice PDFs in a private Drive `invoices` folder and shares each PDF with its assigned rider. Static GitHub Pages cannot run a trusted recurring scheduler, so future weekly invoices are generated in the rider portal and late fees are calculated when viewed or rendered. Production release still requires Firebase Emulator permission tests, end-to-end tests against a staging Firebase project, POPIA/privacy and retention review, deployment of the current rules, document malware scanning, and audit events that cannot be client-forged.

## Rider applications
The public multi-step application is available at `/apply/`. Applicants review requirements first, provide personal and contact details, create an email/password account, give next of kin and address details, then upload documents. Phone SMS verification is currently disabled; the mobile number is collected for contact only. Completed submissions create a rider profile with `application_pending` status. Partners review and approve riders before starting rentals.

Enable Email/Password sign-in in Firebase Authentication. Phone sign-in is not currently used in the application flow. Add the deployed GitHub Pages domain to Firebase Authentication authorized domains. Apply the updated `firestore.rules` before opening applications. New uploads use Google Apps Script and do not use Firebase Storage. The self-registration rules only allow an authenticated account to create its own pending rider profile and rider record; partner approval remains an admin action.

Required uploads are a certified SA identity document (or passport for non-citizens), valid certified motorcycle licence, recent proof of address, certified next of kin ID/passport, and next of kin proof of address. Files are limited to PDF/JPG/PNG up to 10 MB. Identity numbers are not stored in rider fields. Partner review must verify certification and document validity; the app does not perform identity verification automatically.

## Tax recordkeeping boundary

The ledger captures transaction date, counterparty, source-document reference, amount, optional VAT amount and an explicitly unverified VAT evidence tag. Category tags are bookkeeping classifications only. Users must retain the original invoices, receipts, bank evidence and other source records and have tax/VAT treatment reviewed by a qualified practitioner. The app does not validate tax invoices, determine deductibility or VAT entitlement, calculate SARS payroll liabilities, or certify compliance.

Payroll screens store internal employee/contractor workpapers and allow internal approval/payment tracking. They do not generate or submit SARS EMP201, EMP501, IRP5 or IT3(a) filings, and their CSV export is not an e@syFile import file. Company income tax, provisional tax and VAT returns are not prepared or filed by this app. SARS record-retention periods vary by case; keep records for the applicable period and preserve relevant records until audits/investigations or disputes are concluded. The app currently has no automatic retention timer, evidence-completeness audit, filing calendar, or SARS integration, so do not treat its stored dataset as proof that all tax-return information has been captured.

The Reports screen links to current SARS references. SARS currently states that the compulsory VAT threshold increased to R2.3 million from 1 April 2026; registration depends on taxable supplies and the facts of the business, so confirm applicability directly with SARS or a tax practitioner. This threshold is informational and is not an app-generated registration decision.

Set `NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT` as a GitHub Actions repository variable to the deployed Apps Script `/exec` URL; use the same value in `.env.local` for local builds. The application states a refundable R1,500 deposit and redirects to `NEXT_PUBLIC_DEPOSIT_PAYMENT_URL` after submission when configured. Add this as a GitHub Actions repository variable with the same name for Pages builds. A static URL is only a checkout destination; it does not create a trusted, per-application payment session or verify payment. Before accepting deposits, integrate a payment provider using a trusted server or provider-hosted checkout/session service and reconcile signed provider webhooks. Until then, deposit confirmation must remain a manual authorised partner action.

After changing `apps-script/Code.gs`, create a new Apps Script deployment version for the existing web app endpoint. Invoice PDFs require the existing `DRIVE_FOLDER_ID` Script Property; the script creates and uses its `invoices` child folder. The rider PDF viewer must have access to the rider email stored in their Firebase profile.

Privacy and application terms are available at `/privacy/` and `/terms/`. These pages are a draft notice and application summary, not legal advice. Add the organisation's Information Officer contact and have the POPIA notice, retention period, refund terms, rental agreement, and payment terms reviewed before launch.

### Configure the Google Drive upload endpoint
1. Open `script.google.com` while signed in to the Google Workspace account that can edit the destination folder `1yi6oF1GrQOP2XoKJUeLelVTJDMLiBNtz` and send mail as `info@updaze.co.za`.
2. Create a standalone Apps Script project. Replace its `Code.gs` with `apps-script/Code.gs`; enable **Show appsscript.json manifest file** in Project Settings and copy `apps-script/appsscript.json` into the manifest.
3. In Project Settings > Script Properties, add `DRIVE_FOLDER_ID` with the folder ID above, `FIREBASE_PROJECT_ID` with the Firebase project ID, and `FIREBASE_API_KEY` with the Firebase Web API key. Also add `NOTIFICATION_EMAIL` (partner inbox for application and rental response alerts) and `SENDER_EMAIL` set to `info@updaze.co.za`. `APP_BASE_URL` is optional and defaults to `https://fleet.updaze.co.za`; set it only if the production portal URL changes. The API key is public client configuration, not a service-account credential.
4. In Gmail settings for the deploying account, configure and verify `info@updaze.co.za` under Accounts > Send mail as. Apps Script checks that the address is a configured alias before sending. The display name is `Updaze Mobility Team`; reply-to is `info@updaze.co.za`. The Google account deploying the script must have read access to the Firebase project Firestore database. If needed, grant that account the minimum `Cloud Datastore Viewer` IAM role. The manifest requests Drive, Gmail send and alias settings read, Firestore datastore read, and external request scopes. After saving the manifest, select `authorizeGmailAliasAccess` in the Apps Script editor, click **Run**, and approve the requested Gmail access as the account that owns the deployment.
5. Deploy > New deployment > Web app. Choose **Execute as me** and allow **Anyone** to invoke the endpoint. It validates Firebase ID tokens and checks rider or admin permissions before uploads and notifications. It emails applicants and partners on submission, riders when agreements are ready, and partners after acceptance or decline. Copy the deployed `/exec` URL.
6. Set repository variable `NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT` in GitHub Settings → Secrets and variables → Actions → Variables. For local runs, put the same `/exec` URL in `.env.local`. Rebuild/redeploy GitHub Pages after setting it.

The Apps Script endpoint stores files privately in rider UID or `bike-{motorcycle document ID}` subfolders under the destination folder. Re-deploy the Apps Script web app whenever `apps-script/Code.gs` or its manifest changes so bike uploads and email notifications are available. Drive access is inherited from the parent folder. Test first with non-sensitive sample files and verify access as an authorised partner before accepting identity documents. The uploaded OAuth client secret is not used by this design; revoke it because it was exposed. Apps Script quotas and Google account sharing policies still apply.
