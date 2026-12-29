# Codex instructions — Updaze Mobility

Build this project as a **static React + Vite single-page application** hosted on **GitHub Pages**, using **Firebase Authentication, Cloud Firestore and Firebase Storage**. Do not introduce Next.js, Supabase, server routes or a server-side runtime.

## Platform constraints
- GitHub Pages serves static assets only. Protect data using Firebase Security Rules.
- Firebase web config is public client configuration. Use Vite `VITE_FIREBASE_*` environment variables.
- Deploy with GitHub Actions Pages workflow.
- Keep Vite base path at `/Bike-hire/`.

## Product and financial rules
- Updaze brand: professional light interface, navy/white/electric-blue palette.
- South African conventions: ZAR, DD/MM/YYYY, Africa/Johannesburg.
- Roles: partner_admin, partner_finance, rider. Riders only access their own records.
- Captured payments and uploaded proofs are not confirmed receipts. Only authorised partner confirmation can confirm receipt.
- Partner 1 funding is a separate partnership liability, not profit or ownership adjustment.
- Reimbursable amount = motorcycle purchase price + approved acquisition costs. Exclude learner's licence, motorcycle licence, practical tests and training.
- Monthly repayment = approved reimbursable amount / 12.
- Distributable profit = income actually received - operating expenses - scheduled funding repayment - reserves. Default partner split 50/50.
- Protect personal information under POPIA. Never store SA identity numbers in plaintext.

## Security
- Enforce access in Firestore and Storage Security Rules, not only in UI.
- Riders must not read other riders' records.
- Validate financial status transitions; use trusted Cloud Functions for sensitive approvals when Security Rules alone are insufficient.
- Keep audit history for important partner actions.
- Do not claim a module is complete until persistence, validation, authorization and tests are implemented.

## Current state
<<<<<<< HEAD
The first implementation commit provides a dashboard shell, demo-only local transaction state, financial helpers, and an initial Supabase schema. It is not production-ready. Authentication, server-side data access, full CRUD workflows, storage policies, audit logging, exports, automated tests, and deployment still need implementation.

## Suggested implementation order
1. Configure Supabase SSR clients, auth flows, session refresh, and protected route handling.
2. Implement partner-admin, partner-finance and rider authorization on server actions/route handlers and RLS.
3. Replace demo dashboard values with database-backed queries and accurate confirmed-receipt calculations.
4. Build motorcycle and rider CRUD, secure document storage, and expiry reminders.
5. Build rental lifecycle, weekly billing, payment capture/confirmation, arrears and returns.
6. Build funding agreement setup and a 12-month repayment schedule with excluded-cost controls.
7. Build expense capture, reserves, profit calculation and 50/50 partner distributions.
8. Add maintenance/incident workflows, reports, exports and audit history.
9. Add automated tests, accessibility checks, security review and deployment documentation.

Do not claim a module is complete unless its persistence, validation, authorization and tests are implemented.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
=======
The initial dashboard shell, Firebase initialisation, Firestore rules and GitHub Pages workflow are present. Auth screens, full CRUD, Storage rules/uploads, operational workflows, reports and automated tests remain.
>>>>>>> 9f6f7e80adcfc3ac3f1c7e4b6786183fce5eb58c
