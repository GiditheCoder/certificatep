**Title:** Move the portal to TypeScript and React Query, add validation, fix bank-transfer confirmation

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
  - **Fixed:** the payment check now uses POST `/partner/transaction/:id`, the only method the live API accepts (GET returns 404). Before, a transfer could never be confirmed.
  - **After "Yes, I have":** the page shows "Confirming your payment…". It checks right away, then every 10 s (including while the tab is in the background, e.g. while the applicant is in their banking app), until the payment is confirmed or the account expires. After 3 minutes it offers **Check again**. Nothing is checked before the tap.
  - **Response shapes:** it handles both today's response ("not completed" returned as an error) and the shape requested from the backend (200 with `status: pending | completed | expired`).
  - **Copy icon** next to the account number, with an "Account number copied" toast.
- **Toasts (app-wide):**
  - They slide in from the right and ease out with a fade.
  - No progress bar and no close button; clicking a toast dismisses it.
  - Site colours instead of the bright defaults, and a smaller card (300 px wide, 14 px text). Motion is reduced for users who prefer it.
- **Repository cleanup:**
  - Removed the committed root `node_modules/` (an installed copy of the root packages).
  - Removed `generate_project_presentation.js` and the root `package.json` / `package-lock.json`, which existed only for it.
  - Added a root `.gitignore` so `node_modules` can't be committed again. The repository root is now just `.gitignore` and `certificateproject/`.

## Things a reviewer should know

- **Access change:** `/adminspec` is now super-admin only. LGA officials could open it before. `/officialsignup` is also super-admin only.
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
- **Not yet tested with real accounts:**
  - A real staff or applicant sign-in against the live backend.
  - The auto sign-in after the sign-up OTP.
  - A real bank transfer.

  Please run one real approval and one real transfer before release.

## Backend follow-ups

- **Bank-transfer status:** return 200 with `{ "status": "pending" | "completed" | "expired" }` instead of an error for "not completed". GET or POST both work; the frontend already handles this shape. Use errors only for real failures, with a fixed `code` field. Please also confirm that a partner webhook moves the application to review even if the applicant closes the page.
- Enforce the same password and phone rules on the server.
- Confirm the response shapes still marked UNCONFIRMED in the code: the list endpoints, audit logs, fee settings and LGA logo.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
