# Updaze Mobility

<<<<<<< HEAD
Static Next.js motorcycle rental and fleet portal for South Africa. The frontend can be hosted on GitHub Pages. Firebase Authentication and Firestore provide identity and structured data; a Google Apps Script web app saves protected documents to Drive.

## Local setup
1. Install Node.js 20 or later and run `npm ci`.
2. In Firebase Console, enable Email/Password Authentication and create a Firestore database. New document uploads use Google Drive through Apps Script, not Firebase Storage.
3. Register a Firebase Web app and copy its settings into `.env.local` using `.env.example` as a template.
4. Create a test Auth user. Create `profiles/{auth UID}` in Firestore with `fullName`, `role: "partner_admin"`, and `createdAt`.
5. Deploy rules and indexes: `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore`.
6. Run `npm run dev`. For a static production preview, run `npm run build` then `npm start`.

## GitHub Pages
In repository Settings → Pages, select GitHub Actions. The workflow deploys the static `out/` folder from `main`. Configure the six Firebase web settings as GitHub Actions secrets used by the build. The project-site base path is currently `/Bike-hire`; change `next.config.ts` if the GitHub repository name or hosting target differs. Add the deployed Pages domain to Firebase Authentication's authorized domains.

Firebase Web config values are public client settings. Never place service-account credentials in the frontend. Firestore rules provide data access control; the Apps Script upload endpoint validates Firebase ID tokens and the rider/admin profile before writing to Drive.

## Data and access
Collections: `profiles`, `motorcycles`, `riders`, `rentals`, `transactions`, `fundingAgreements`, `fundingRepayments`, `maintenanceRecords`, `documents`, `businessSettings`, and `auditLogs`. Riders query only documents linked to their Firebase UID. Partner finance has business and transaction access; partner admins manage records and confirm transactions.

Transaction submissions remain pending until an admin confirms or rejects them. Financial calculations include confirmed income and expenses, this month's scheduled funding repayment, configured reserves, and configured partner shares. Partner 1 acquisition reimbursement is purchase price plus approved acquisition costs; the separate excluded personal-cost field is not included in that amount.

Application and document uploads are sent to a private Google Drive folder by a Firebase-authenticated Google Apps Script endpoint. Files are limited to PDF/JPG/PNG up to 10 MB. Rider files are organized by Firebase UID; motorcycle files use `bike-{motorcycle document ID}` folders. Bike documents are linked by motorcycle ID in Firestore. Rental creation snapshots a versioned agreement onto the rental and reserves the selected bike; the rider reviews and accepts in the portal, which atomically activates the rental and marks the bike rented. Declining cancels the rental and releases the bike. Do not store South African identity numbers as plaintext. Review and deploy `firestore.rules` before entering any real records. Existing legacy files in Firebase Storage remain in that bucket and require Storage access to open.

## Checks
- `npm test` runs the pure financial calculation tests.
- `npm run lint` checks source lint rules.
- `npm run build` builds the static export.

## Production readiness
CRUD screens are wired for fleet, riders, rentals, transactions, funding schedules, maintenance records, business settings, reports, and protected document uploads. Production release still requires Firebase Emulator permission tests, end-to-end tests against a staging Firebase project, POPIA/privacy and retention review, deployment of the current rules, and operational services for recurring weekly billing, arrears reminders, document malware scanning, and audit events that cannot be client-forged. The GitHub Pages app is static and has no trusted server process; do not treat the present build as fully production-ready until those items are implemented and verified.

## Rider applications
The public multi-step application is available at `/apply/`. Applicants review requirements first, provide personal and contact details, create an email/password account, give next of kin and address details, then upload documents. Phone SMS verification is currently disabled; the mobile number is collected for contact only. Completed submissions create a rider profile with `application_pending` status. Partners review and approve riders before starting rentals.

Enable Email/Password sign-in in Firebase Authentication. Phone sign-in is not currently used in the application flow. Add the deployed GitHub Pages domain to Firebase Authentication authorized domains. Apply the updated `firestore.rules` before opening applications. New uploads use Google Apps Script and do not use Firebase Storage. The self-registration rules only allow an authenticated account to create its own pending rider profile and rider record; partner approval remains an admin action.

Required uploads are a certified SA identity document (or passport for non-citizens), valid certified motorcycle licence, recent proof of address, certified next of kin ID/passport, and next of kin proof of address. Files are limited to PDF/JPG/PNG up to 10 MB. Identity numbers are not stored in rider fields. Partner review must verify certification and document validity; the app does not perform identity verification automatically.

Set `NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT` as a GitHub Actions repository variable to the deployed Apps Script `/exec` URL; use the same value in `.env.local` for local builds. The application states a refundable R1,500 deposit and redirects to `NEXT_PUBLIC_DEPOSIT_PAYMENT_URL` after submission when configured. Add this as a GitHub Actions repository variable with the same name for Pages builds. A static URL is only a checkout destination; it does not create a trusted, per-application payment session or verify payment. Before accepting deposits, integrate a payment provider using a trusted server or provider-hosted checkout/session service and reconcile signed provider webhooks. Until then, deposit confirmation must remain a manual authorised partner action.

Privacy and application terms are available at `/privacy/` and `/terms/`. These pages are a draft notice and application summary, not legal advice. Add the organisation's Information Officer contact and have the POPIA notice, retention period, refund terms, rental agreement, and payment terms reviewed before launch.

### Configure the Google Drive upload endpoint
1. Open `script.google.com` while signed in to the Google account that can edit the destination folder `1yi6oF1GrQOP2XoKJUeLelVTJDMLiBNtz`.
2. Create a standalone Apps Script project. Replace its `Code.gs` with `apps-script/Code.gs`; enable **Show appsscript.json manifest file** in Project Settings and copy `apps-script/appsscript.json` into the manifest.
3. In Project Settings → Script Properties, add `DRIVE_FOLDER_ID` with the folder ID above, `FIREBASE_PROJECT_ID` with the Firebase project ID, and `FIREBASE_API_KEY` with the Firebase Web API key. The API key is public client configuration, not a service-account credential.
4. The Google account deploying the script must have read access to the Firebase project's Firestore database. If needed, grant that Google account the minimum `Cloud Datastore Viewer` IAM role on the Firebase Google Cloud project. The manifest requests Drive, Firestore datastore read, and external request scopes.
5. Deploy → New deployment → Web app. Choose **Execute as me** and allow **Anyone** to invoke the endpoint. The endpoint validates each Firebase ID token and checks the caller's rider/admin profile before writing. Do not remove those checks. Copy the deployed `/exec` URL.
6. Set repository variable `NEXT_PUBLIC_DRIVE_UPLOAD_ENDPOINT` in GitHub Settings → Secrets and variables → Actions → Variables. For local runs, put the same `/exec` URL in `.env.local`. Rebuild/redeploy GitHub Pages after setting it.

The Apps Script endpoint stores files privately in rider UID or `bike-{motorcycle document ID}` subfolders under the destination folder. Re-deploy the Apps Script web app whenever `apps-script/Code.gs` changes so bike uploads accept `ownerType=motorcycle` requests. Drive access is inherited from the parent folder. Test first with non-sensitive sample files and verify access as an authorised partner before accepting identity documents. The uploaded OAuth client secret is not used by this design; revoke it because it was exposed. Apps Script quotas and Google account sharing policies still apply.
=======
Static motorcycle rental and fleet management portal for Updaze Mobility, South Africa.

## Architecture
- Static React + Vite single-page application hosted on GitHub Pages.
- Firebase Authentication for sign-in.
- Cloud Firestore for application records.
- Firebase Storage for agreements, payment proofs and rider/motorcycle documents (Storage rules still need to be added).
- GitHub Actions builds and deploys the site to GitHub Pages.

## Local development
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add Firebase web app configuration.
4. Run `npm run dev`.

## GitHub Pages setup
1. In repository Settings → Pages, choose **GitHub Actions** as the deployment source.
2. Add the six `VITE_FIREBASE_*` values from `.env.example` as Actions secrets.
3. Push to `main`; the workflow builds and deploys the static site.

Vite embeds `VITE_*` values in the public browser bundle. Firebase web configuration is public client configuration, not a server secret. Never place service-account credentials or private keys in these variables. Protect all data using Firebase Authentication and strict Security Rules.

## Financial rules
- Default weekly rental: R600.
- Partner 1 motorcycle acquisition funding is a separate 12-month partnership liability.
- Reimbursable amount = purchase price + approved acquisition costs.
- Exclude learner's licence, motorcycle licence, practical tests and training.
- Monthly repayment = approved reimbursable amount / 12.
- Distributable profit = rental income actually received - operating expenses - scheduled funding repayment - agreed reserves.
- Partner allocations default to 50% / 50%.

## Status
The static site foundation, Firebase SDK initialisation, initial Firestore rules and GitHub Pages workflow are being established. Authentication UI, complete CRUD, Storage rules/uploads, rental and arrears workflows, audit logging, reports and automated tests must be completed before live use.
>>>>>>> 9f6f7e80adcfc3ac3f1c7e4b6786183fce5eb58c
