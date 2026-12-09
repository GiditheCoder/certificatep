**Title:** Move the portal to TypeScript and React Query, redesign the dashboards, add staff management

## What changed

The frontend (`certificateproject/`) moves from untyped `.jsx` screens to strict TypeScript, with one shared API client and React Query hooks. No `.jsx` remains in `src`. This branch also includes `feat/application-review-payment-flow` (the three-step form → review → payment flow), so that branch doesn't need merging separately.

- **Foundation (phases 1–2):**
  - TypeScript in strict mode, plus a typed and validated env config (`VITE_API_BASE_URL`).
  - One axios client that adds the token, unwraps the response envelope, and signs the user out on a 401.
  - A typed hook module for every backend area, and route guards by role.
- **Applicant and public screens (phase 3):**
  - zod validation everywhere: strong passwords, Nigerian mobile numbers, NIN, and names.
  - Emails are masked on OTP pages.
  - Applicants land on the dashboard right after the sign-up OTP instead of going back to login.
  - The certificate PDF is generated on demand.
- **Staff screens (phase 4):**
  - Applicants and staff share one set of password pages.
  - Signatures and Update Signatory are merged into one page.
  - The super-admin panel keeps the open section in the URL.
  - The dashboard totals follow the state/LGA filter.
  - The approval page survives a refresh and shows more of the application.
  - Reject and revoke need a reason.
  - Approving is blocked until the LGA has signatures on file.
- **Cleanup (phase 5):**
  - One global toast container replaces 17 per-page ones.
  - Routes are code-split: the main bundle went from 1.4 MB to 0.46 MB.
  - Unused packages were removed.
- **Bank-transfer page:**
  - **New endpoint:** the payment check uses the backend's new `GET /transaction/:sourceId?source=application|certificate` (the source id is the application or certificate id). It replaces the removed `POST /partner/transaction/:sourceId`.
  - **After "Yes, I have":** the page shows "Confirming your payment…". It checks right away, then every 10 s (including while the tab is in the background, e.g. while the applicant is in their banking app), until the payment is confirmed, fails or the account expires. After 3 minutes it offers **Check again**. Nothing is checked before the tap.
  - **Statuses:** the endpoint returns 200 with `data.status` of `pending`, `successful` or `failed`. A failed payment stops the checks and shows a red "Your payment could not be confirmed" panel.
  - **Copy icon** next to the account number, with an "Account number copied" toast.
- **Dashboard redesign (applicants, officials, super admins):**
  - One shared layout in the app's green and white. It has a fixed sidebar with the sections, plus the signed-in account and **Log out** always in view, and a pinned top bar.
  - Stat cards, pill tabs with counts, status badges, and styled confirm dialogs instead of the browser's.
  - Change password moved to a **Settings** page (`/settings` for applicants, `/staff/settings` for staff). `/change-password` and `/officialchangepassword` redirect there.
  - **Phones:** a floating glass bottom nav, with **More** opening a rounded glass bottom sheet with every section and **Log out**. Admin tables become cards, and filters and stat cards are compact.
- **Applications:**
  - React Query caches refresh after every mutation.
  - Day/Month/Year date-of-birth picker.
  - Rejected applications can be fixed and resubmitted from the form: `PATCH /application/:id` sends them back to review with no new payment. Every field can be changed, and the payment steps are hidden and unreachable. Officials can approve a previously rejected application.
  - The rejection reason shows wherever a rejected application appears: the applicant's dashboard, form and review page, the official's list and review page, and the super admin overview.
  - Approving sends no `rejectionReason`. Rejecting requires one of at least 10 characters.
- **Staff (from the latest backend update):**
  - **First sign-in:** when login returns `PASSWORD_CHANGE_REQUIRED`, the sign-in page asks for a new password, calls `POST /admin/first-login/change-password`, then signs in with it straight away.
  - **Staff page for super admins** (`/adminspec?view=staff`): lists staff (`GET /admin/admins`) with an LGA filter and paging. Edit sends only the changed fields (`PATCH`). Remove (`DELETE`) has a confirm that explains what happens. Staff who haven't signed in yet are marked.
  - **Signatures:** the chairman and secretary name fields are removed, since the backend now makes them optional. A signatory can be created even when none exists yet.
- **Toasts (app-wide):**
  - They slide in from the right and ease out with a fade.
  - No progress bar and no close button; clicking a toast dismisses it.
  - Site colours instead of the bright defaults, and a smaller card (300 px wide, 14 px text). Motion is reduced for users who prefer it.
- **Repository cleanup:**
  - Removed the committed root `node_modules/` (an installed copy of the root packages).
  - Removed `generate_project_presentation.js` and the root `package.json` / `package-lock.json`, which existed only for it.
  - Added a root `.gitignore` so `node_modules` can't be committed again. The repository root is now just `.gitignore` and `certificateproject/`.

## Things a reviewer should know

- **Access change:** `/adminspec` is now super-admin only. LGA officials could open it before. `/officialsignup` now redirects to the super admin's **Register official** view.
- **Payment success → dashboard:** the success page's **Go to Dashboard** goes to `/dashboard` when the browser still has the session. This was checked: the Flutterwave return lands on the success page, then the button opens the dashboard. If it lands on login instead, the backend's Flutterwave redirect URL points to a different domain from the one the applicant paid on, so that domain has no session. The redirect URL must match the frontend domain.
- **Old links:** `/adminscreen` and `/dashboardwithfilter` used to crash. They now redirect to `/adminspec`. `/update-signatory` opens the merged Signatures page.
- **Dependency fix:** `@react-pdf/renderer` and `qrcode` were imported but missing from `certificateproject/package.json`. They only resolved from the committed root `node_modules/`, which this PR removes. They are now declared. Run `npm ci` inside `certificateproject/` after pulling.
- **Removed packages:** `html2canvas`, `html2canvas-oklch`, `jspdf`, `process`.
- **Commit history:** it includes a restore and re-removal of the root `node_modules/` (`c9cb580`, `eeed405`). The final state is "removed". Squash-merging keeps `main` tidy.

## Testing

- `npm run typecheck`, `npm run lint` and `npm run build` pass, including a clean build with nothing at the repository root.
- Every screen was checked in the browser.
- The logged-in staff screens were checked with a stand-in session and stubbed API responses. That covered filters, pagination, field errors, approve and reject, revoke, the missing-signatures block, report email, and role redirects.
- The bank-transfer page was checked with stubbed responses:
  - "Not completed" twice, then completed.
  - The 3-minute cut-off and **Check again**.
  - Background-tab polling.
  - A second transfer starting fresh.
  - Copying the account number.
- The redesign was checked on desktop and phone sizes for all three roles. The staff first sign-in, staff edit/remove, rejected-application resubmit, signatures without names, and the payment-success → dashboard path were checked with stubbed responses.
- **Not yet tested with real accounts:**
  - A real staff or applicant sign-in against the live backend.
  - The auto sign-in after the sign-up OTP.
  - A real bank transfer.

  Please run one real approval and one real transfer before release.

## Backend follow-ups

- **Payment confirmation:** done (`GET /transaction/:sourceId`, and `PATCH /application/:id` for edits before payment). Please confirm that a partner webhook moves the application to review even if the applicant closes the page.
- Enforce the same password and phone rules on the server.
- Confirm the response shapes still marked UNCONFIRMED in the code: the list endpoints, audit logs, fee settings and LGA logo.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
