# Codex instructions — Updaze Mobility

## Architecture
- Static Next.js App Router export hosted on GitHub Pages.
- Firebase Authentication and Cloud Firestore provide identity and application data.
- Google Apps Script is used for protected Google Drive document uploads.
- Do not introduce server routes or depend on a persistent server runtime.
- GitHub Pages project base path is `/Bike-hire`.

## Product and financial rules
- Use the Updaze light interface: navy, white and electric blue.
- Use South African conventions: ZAR, DD/MM/YYYY and Africa/Johannesburg.
- Roles are `partner_admin`, `partner_finance` and `rider`.
- Riders may only access their own records.
- A captured payment or uploaded proof is not confirmed cash received; only an authorised partner action confirms receipt.
- Partner 1 funding is a separate partnership liability.
- Reimbursable acquisition amount is motorcycle purchase price plus approved acquisition costs; exclude learner's licence, motorcycle licence, practical tests and training.
- Monthly funding repayment is the approved reimbursable amount divided by 12.
- Distributable profit is received income minus operating expenses, scheduled funding repayment and reserves, then split using configured partner shares.
- Protect personal information under POPIA; never store South African identity numbers in plaintext.

## Security and quality
- Enforce access in Firestore and Storage Security Rules, not only in the UI.
- Keep secrets out of source control. `.env.local` must remain untracked.
- Add tests for financial calculations and important permission rules.
- Do not claim a module is complete unless persistence, validation, authorisation and tests are implemented.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
