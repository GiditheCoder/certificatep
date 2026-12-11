# New application form, payment result checks, applicant-only sign in, drawn signatures

## Application form
- The form now asks for the LGA's list, in four sections, in this order:
  - About you: name, place of origin, home address (within the LG), present residence (if different), date and place of birth, telephone number, passport photograph.
  - Parents: father's name, home address and phone number (optional); mother's name, home address (if different) and maiden name.
  - Purpose: what the certificate is for.
  - Community head, last: name, phone number and letter, all optional (the letter is JPG, PNG or PDF, up to 3 MB).
- The applicant's and staff pages show the details in the same sections.
- Fields are sent with the names in the Postman collection (`placeOfOrigin`, `homeAddress`, `residentialAddress`, `placeOfBirth`, `fatherName`, `fatherHomeAddress`, `motherName`, `motherHomeAddress`, `motherMaidenName`, `purpose`, `phone`, `fatherPhone`), plus the community head fields the backend added: `communityHeadName`, `communityHeadContact` and the `communityHeadDocument` file.
- NIN, village, ward and polling unit are removed.
- The database was cleared for this change, so every page reads only the new fields. The applicant's and staff pages also show the community head and link the letter.
- The certificate reads the residence (present residence, else home address) and the place of origin from the new fields; the polling-unit and ward phrase is gone.

## Payment result page (`/successful`)
- Reads Flutterwave's `?status=`: cancelled and failed payments now say so instead of showing success.
- For a successful status, polls `GET /transaction/:id` until the backend gives a final status, because the webhook can arrive after the redirect: every 3 s for 90 s, then every 10 s, like the bank-transfer page. After 90 s it also offers a "Go to dashboard" button.
- Once the payment is confirmed, it shows "Payment successful" for 3 s and then goes to the dashboard by itself.
- The application or certificate being paid for is saved in the browser before leaving for Flutterwave, so the page knows what to check.
- Old links that return to `/application?status=…` are forwarded to `/successful`.

## Certificate QR code
- The QR code now carries only the holder's name and the certificate number: `/cert-validation?name=…&certificateNumber=…`.
- Scanning it opens a public page that says "Congratulations! This certificate belongs to {name}, with certificate number {number}", read from the link with no API call. The full details stay behind the paid verification, which the page links to.
- The old check-by-hash view is kept, commented out, in `CertValidation.tsx`.

## Sign in
- "Sign in" on the landing page goes straight to the applicant login. The applicant/official chooser is gone, and `/role` redirects to `/login`.
- Staff sign in at `/official`, which is shared with them directly.

## Signatures
- Each signature (chairman, secretary) can be drawn on the page or uploaded. Drawing uses `signature_pad`, pinned to 5.1.4.
- Uploads have the paper removed in the browser, which copes with shadows in phone photos and drops stray specks. Officials can keep the original instead.
- What's saved is a tightly cropped PNG with a transparent background, so only the signature shows on the certificate. It's the same image upload the backend already accepts.

## Backend notes
- The pages read the community head details back under the same names (`communityHeadName`, `communityHeadContact`, and `communityHeadDocument` as the letter's URL). Please return them that way.
- The new form doesn't send `lga` or `stateOfOrigin`; it assumes the backend sets them, since they decide which signatures go on the certificate.
- Blank optional fields are left out of the request, so clearing one while editing may leave the old value on the server.
- Flutterwave's redirect URL should point to `/successful`.

## Testing
- Typecheck, lint and build pass.
- Tested in the browser with a stubbed backend:
  - the signatures page: drawing, uploading and saving, including a clean scan, a shadowed photo and a blank sheet;
  - the sign-in link.
- Checked the form validation and the request contents in code.
- Not yet tested against the live backend or with real Flutterwave payments.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
