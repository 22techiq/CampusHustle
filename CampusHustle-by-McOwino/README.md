# CampusHustle by McOwino

A Vercel-deployable student gig and part-time jobs marketplace for Kenya. Stack: vanilla HTML/CSS/JS, Vercel serverless functions, Neon PostgreSQL, IntaSend checkout, optional Resend email.

## Important production note

This is a production-oriented starter implementation, not a certified escrow/payment institution. It supports account creation, email verification, job moderation, applications, contract creation, hosted checkout initiation, payment status verification, ledger entries, and withdrawal-request administration. **It does not automatically disburse funds to students.** Admins must manually pay approved withdrawals and only mark them paid after the actual payout. Do not market the platform as escrow until the payment provider confirms a compliant marketplace/escrow arrangement and you have completed legal/compliance review.

IntaSend API fields, status payloads, callback signature headers, settlement and payout capabilities can change. Test the exact merchant account configuration in sandbox and confirm current API documentation with IntaSend before live use. The webhook endpoint intentionally does not credit earnings; payment verification is performed by the authenticated client verification endpoint. Before production, configure and test provider-authenticated webhook handling as documented for your account.

## 1. Create Neon database

1. Create a Neon project at https://neon.tech.
2. Copy the pooled PostgreSQL connection string.
3. Open Neon SQL Editor.
4. Run the entire `db/schema.sql` file.
5. Keep the connection string private.

## 2. Deploy to Vercel using a ZIP/folder

1. Extract this ZIP on your computer.
2. Open https://vercel.com and create a new project.
3. Use **Deploy** / **Add New Project** and import the extracted folder via the Vercel CLI or connect a Git repository. If your Vercel interface does not offer direct folder upload, use the CLI:
   - Install Node.js 20+
   - In the extracted project directory run `npm install`
   - Run `npx vercel`
   - Follow prompts, choose the project name `campushustle`
   - Run `npx vercel --prod` for production.
4. Framework preset: Other. Root directory: `./`.
5. Add environment variables in Vercel Project → Settings → Environment Variables.

## 3. Environment variables

Required:
- `DATABASE_URL`: Neon pooled connection string
- `JWT_SECRET`: generate with `openssl rand -base64 48`
- `APP_URL`: exact deployed HTTPS URL, e.g. `https://campushustle.vercel.app`
- `NODE_ENV`: `production`

Email:
- `RESEND_API_KEY`
- `EMAIL_FROM`: sender on a verified domain in Resend

IntaSend:
- `INTASEND_API_KEY`
- `INTASEND_PUBLISHABLE_KEY`
- `INTASEND_BASE_URL`: `https://payment.intasend.com/api/v1`
- `INTASEND_WEBHOOK_SECRET`: secret configured in the provider dashboard, but first confirm the provider's current signature mechanism and adapt webhook validation to it.

Do not put secrets in `app.js`, HTML, or any `NEXT_PUBLIC`/browser-exposed variable.

## 4. Create first administrator

1. Set a temporary strong `ADMIN_BOOTSTRAP_KEY` in Vercel.
2. Deploy.
3. Send a POST request to `/api/admin/bootstrap` with header `x-admin-bootstrap-key: YOUR_TEMP_KEY` and JSON body:
   `{ "name":"Platform Admin", "email":"you@example.com", "password":"Use-A-Unique-Password-123" }`
4. The endpoint only creates an admin if no admin exists.
5. Immediately remove `ADMIN_BOOTSTRAP_KEY` from Vercel and redeploy.
6. Sign in using the created email and password.

## 5. Configure IntaSend

1. Create/verify your IntaSend merchant account and enable M-Pesa and card checkout.
2. Start with sandbox credentials and sandbox base URL provided by IntaSend for your account.
3. Confirm required fields, checkout redirect behavior, invoice identifier, payment status endpoint and webhook signature from the current official API docs.
4. Add credentials only in Vercel server environment variables.
5. Run test transactions, including pending, failed, cancelled and successful cases.
6. Do not enable live payments until the provider confirms your account and callback setup.

## 6. Test the application

- `GET /api/health` should return `{ "status":"ok","database":"connected","app":"CampusHustle" }`.
- Register one student and one client with valid email.
- Verify email through Resend.
- Sign in as client, create a job, sign in as admin and publish it.
- Sign in as student, apply.
- Client reviews and accepts; a contract is created.
- Client initiates hosted checkout.
- Verify payment using the invoice ID after successful payment.
- Student submits work; client marks it complete.
- Student requests withdrawal; admin verifies payout manually and marks paid.

## 7. Current implementation scope / limitations to address before broad launch

- Password hashing uses bcrypt cost 12; session is an HttpOnly, SameSite=Lax cookie.
- Add a managed distributed rate limiter (e.g. Upstash Redis) before high-traffic production; the included in-memory limiter is best-effort per serverless instance only.
- Add CSRF tokens/origin validation to state-changing cookie-authenticated requests before public launch.
- Add file storage for CVs and portfolio attachments (e.g. private S3-compatible storage with signed URLs and malware scanning); do not store public CV URLs in a public bucket.
- Add client/student messaging, dispute workflow, ratings, moderation queues and richer admin user management before claiming those features are available.
- Current UI has core student, client and admin workspaces. Some advanced workflows are intentionally not represented as finished features.
- Add pagination, search indexing, backups, database connection pooling/monitoring, privacy policy, terms, data retention and support contact.
- Add a proper transaction-safe ledger/withdrawal reservation and payment webhook idempotency before enabling automated payout.
- The current `ledger` design records net student earnings and commission as ledger entries. Commission is informational; do not calculate student balance by adding both. The balance endpoint counts earning and withdrawal entries only.
- For completed jobs, the client action marks the contract completed; payout request can be made from student wallet.
- Job listings start as `pending` and require administrator approval.

## 8. Security checklist

- Keep Neon, JWT, Resend and IntaSend secrets in Vercel server environment variables.
- Use a unique long JWT secret; rotate if exposed.
- Use HTTPS only.
- Use least-privilege database credentials.
- Configure database backups and test restore.
- Add CSRF/origin protection and distributed rate limiting.
- Validate IntaSend webhook signatures against the exact provider specification.
- Verify payment amount, currency, invoice, contract and payer on server before crediting.
- Make payment processing idempotent and transactional.
- Never trust client-supplied role, amount, balance or payment status.
- Add privacy policy and terms before onboarding users.

## API overview

- `POST /api/auth/register`, `/login`, `/logout`, `/verify`, `/forgot`, `/reset`
- `GET /api/auth/me`
- `GET,POST /api/jobs`; `GET,PATCH /api/jobs/:id`
- `POST /api/jobs/apply`
- `GET /api/applications`; `PATCH /api/applications/:id`
- `GET /api/contracts`; `PATCH /api/contracts/:id`
- `POST /api/payments/checkout`, `/verify`, `/webhook`
- `GET,POST /api/wallet`
- `GET /api/dashboard`
- `PATCH /api/profile`
- `GET /api/admin/overview`
- `PATCH /api/admin/jobs/:id`
- `PATCH /api/admin/withdrawals/:id`
- `POST /api/admin/bootstrap` (one-time, remove bootstrap key after use)
