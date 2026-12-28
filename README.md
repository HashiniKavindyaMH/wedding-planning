# Vivaha Wedding Planner

A wedding marketplace for Sri Lanka. Couples browse venues and vendors by category, read reviews, save a shortlist with a budget and claim special offers. Businesses create an account, publish a profile with photos and contact details, and pay a yearly membership to stay listed. An admin approves each business.

**Live demo:** https://wedding-planning-production-f0fc83f8.up.railway.app
The first load can take a few seconds because the demo sleeps when nobody is using it. Payments are in **demo mode** (no real money), and the data may reset.

![Front page with category pictures](docs/01-front.png)

## What it does

- **Browse by category.** 15 categories (hotels, planners, decoration, western and traditional wear, ceremony and tradition services, cakes, cards, photo and video, music, catering, bridal beauty, cars, extras, shops), then search and filter by district and price.
- **Reviews.** Logged-in couples post one review per business. Sample listings are clearly marked and cannot be reviewed.
- **Business profiles.** Packages, how they work, up to 8 photos, up to three phone numbers, WhatsApp and social links. Businesses can edit their profile any time.
- **Yearly membership.** A business pays USD 50 for 365 days. When it ends, the profile is hidden (but kept and editable) until renewed. Renewing stacks on the days left.
- **Special offers.** A business adds an offer. Logged-in couples see the details and get a unique code (like `VIV-7K3M9Q`), and the business marks it used once.
- **Admin.** Approve or reject businesses, add or end memberships, see payments, remove reviews.
- **Payments.** PayHere (cards, Sri Lanka) with signature verification, bank transfer confirmed by the admin, or a demo mode for testing.

| Category page | Business profile |
| --- | --- |
| ![Category](docs/02-category.png) | ![Profile](docs/03-profile.png) |

| Yearly membership (business) | Admin |
| --- | --- |
| ![Membership](docs/04-membership.png) | ![Admin](docs/05-admin.png) |

## How to try the demo

1. Sign up as **a business**, fill in the profile, press **Save**, then **Pay** and confirm the demo payment.
2. Sign up as **a couple** in another browser window to browse, save favourites and review.
3. The profile appears to couples once an admin approves it. (The admin login is not published. Run it locally to use the admin tab.)

## Built with

Node.js (no framework or npm packages), SQLite (`node:sqlite`), plain HTML, CSS and JavaScript. Passwords are hashed with scrypt, sessions use HttpOnly cookies, state-changing requests are CSRF-checked, there is a strict Content-Security-Policy and rate limiting, and uploaded photos are validated by content. There are 9 automated tests (`npm test`) covering accounts, approval, expiry and renewal, offers and PayHere signature checks. Deployed on Railway with a Dockerfile.

## Run it on your computer

macOS or Linux:

```bash
COOKIE_SECURE=0 PAYMENT_MODE=demo ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=choose-a-long-password node server.js
```

Windows PowerShell (run each line, then start the server):

```powershell
$env:COOKIE_SECURE="0"
$env:PAYMENT_MODE="demo"
$env:ADMIN_EMAIL="you@example.com"
$env:ADMIN_PASSWORD="choose-a-long-password"
node server.js
```

`PAYMENT_MODE=demo` lets you test paying without real money. Never use it on a live site.

Open http://localhost:3000. Log in with the admin email and password to approve businesses. The database and photos are stored in `./data`.

Run the tests with `npm test`.

## Put it online

You need a host that runs a Node server **and keeps a persistent disk**. The database and the photos are files, so a host that wipes its disk on every deploy will lose your data.

With Docker (works on most hosts, or any VPS):

```bash
docker build -t vivaha .
docker run -d --name vivaha -p 3000:3000 -v vivaha-data:/data \
  -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD=choose-a-long-password vivaha
```

Then put HTTPS in front of it (Caddy, nginx, or your host's built-in HTTPS). Keep `COOKIE_SECURE=1` and `TRUST_PROXY=1`, which the Docker image sets by default. Without HTTPS, set `COOKIE_SECURE=0`, but do not do this for a real site.

### Settings

| Variable | What it does |
| --- | --- |
| `PORT` | Port to listen on. Default 3000. |
| `DATA_DIR` | Folder for the database and photos. Mount a persistent disk here. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The admin account. The password is reset to this value on every start. Use 8 or more characters. |
| `COOKIE_SECURE` | `1` when served over HTTPS. |
| `TRUST_PROXY` | `1` when behind a proxy, so rate limits use the real visitor address. |
| `SEED` | `0` to skip the made-up sample vendors. |
| `FEE_AMOUNT`, `FEE_CURRENCY` | Yearly fee. Default `50` and `USD`. Change them if "50" should be another currency, for example `LKR`. |
| `MEMBERSHIP_DAYS` | Days of access per payment. Default 365. |
| `PAYMENT_MODE` | `payhere`, `manual` or `demo`. If not set: `payhere` when a merchant id is set, otherwise `manual` in production and `demo` elsewhere. |
| `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET` | Your PayHere merchant keys. |
| `PAYHERE_SANDBOX` | `1` to use PayHere's test site. |
| `PUBLIC_URL` | Your site address, for example `https://vivaha.example.lk`. Needed for PayHere. |
| `BANK_DETAILS` | Text shown to businesses in `manual` mode. |

### Yearly fee and payments

A business can sign up and fill in its profile for free. It is shown to couples only when the admin has approved it **and** its membership is paid and not expired. Each payment adds `MEMBERSHIP_DAYS` days. Renewing early adds a year on top of the days left. When a membership ends, the profile is hidden but all details are kept, the owner can still edit it, and paying again brings it back. The business sees its days left and a warning in the last 30 days.

Three payment modes:

- **`payhere`** (automatic card payments in Sri Lanka). Create a PayHere merchant account, add your domain, then set `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET` and `PUBLIC_URL`. In PayHere, set the notify URL to `PUBLIC_URL/api/payments/payhere/notify`. The server activates a membership only after it verifies PayHere's signature, the amount and the currency. Try `PAYHERE_SANDBOX=1` first. This has been tested only with simulated PayHere messages, not live keys, so make a sandbox payment before you launch. Check that your PayHere account accepts `FEE_CURRENCY`.
- **`manual`** (bank transfer). The business sees `BANK_DETAILS` and a payment reference. After you receive the money, open the Admin tab and press "Add 365 days" for that business.
- **`demo`** (testing only). A button confirms a fake payment. No money moves.

In the Admin tab you can also end a membership and see all payments.

### Special offers

A business can add an offer title, details and an end date in its profile. Everyone sees the title on the card and can filter for offers. Only logged-in couples see the details and can press "Get my code". The code (like `VIV-7K3M9Q`) is saved in My wedding. The business sees claimed codes and enters a code to mark it used, once. Offers stop showing after their end date or when the membership ends.

### Backups

Stop the server and copy the whole `DATA_DIR` folder, or run `sqlite3 vivaha.db ".backup backup.db"` and copy the `uploads` folder with it.

## How it works

- **Accounts.** Couples and businesses sign up with an email and password (stored with scrypt). Sessions last 30 days.
- **Listings.** A business has one listing. A new listing is `pending` until the admin approves it. After approval, the business's edits go live straight away. The admin can reject, un-approve or delete any listing.
- **Photos.** Up to 8 per business. The browser shrinks each photo before upload. The server checks that each one is a real JPEG, PNG or WebP under 600 KB and stores it in `DATA_DIR/uploads`.
- **Reviews.** Only logged-in people can review, once per business (posting again updates the review). Nobody can review their own business or a sample listing. The admin can delete reviews.
- **Samples.** The made-up sample vendors are marked as samples in the site. They cannot be reviewed and have no real contact details. Set `SEED=0` to leave them out.

## Security measures

- Strict Content-Security-Policy, no inline scripts, `nosniff`, no framing.
- State-changing requests need a custom header and a same-origin `Origin`, and cookies are `HttpOnly` and `SameSite=Lax`.
- Rate limits on sign-up, login, reviews and profile saves (kept in memory, per process).
- All text is escaped when shown. Social links must be real web addresses. Photo files are checked by content, not by name.

## Limits to know about

- **One server only.** SQLite and the in-memory rate limits assume a single process. That is plenty for thousands of listings, but you can't run several copies.
- **No password reset or email checking yet.** Anyone can sign up with any email, and a forgotten password needs the admin to fix it in the database. Adding email needs an email provider.
- **No bookings or availability calendar.** The yearly fee is the only payment. The site does not take payments between couples and businesses.
- **No email reminders.** Businesses see their days left when they log in, but nothing is emailed.
- **Vendor verification is manual.** The admin approves businesses by hand. Check phone numbers or social pages before approving.
- Node's SQLite is marked experimental, so Node may print a warning. The Docker image hides it.

## API

All write requests need `X-Requested-With: vivaha` and a JSON body.

| Method and path | Who | What |
| --- | --- | --- |
| `POST /api/auth/register`, `/login`, `/logout`, `GET /api/me` | anyone | Accounts. |
| `GET /api/config` | anyone | Fee, payment mode and bank details. |
| `GET /api/vendors` | anyone | Approved vendors with an active membership. |
| `GET /api/vendors/:id` | anyone (owner and admin also see pending) | Full profile, photos and reviews. |
| `POST /api/vendors/:id/reviews` | logged in | Add or update your review. |
| `GET`, `PUT`, `DELETE /api/my/vendor` | business | Read, save or remove your listing. |
| `POST /api/vendors/:id/offer/claim`, `GET /api/my/claims` | couple | Claim an offer and list your codes. |
| `GET /api/my/subscription`, `POST /api/my/subscription/checkout`, `/demo-pay` | business | Membership status and payment. |
| `POST /api/my/offer/redeem` | business | Mark a couple's code as used. |
| `POST /api/payments/payhere/notify` | PayHere only | Signed payment confirmation. |
| `POST /api/admin/vendors/:id/subscription` | admin | Add days or end a membership. |
| `GET /api/admin/overview` | admin | All business listings and latest reviews. |
| `POST /api/admin/vendors/:id/status`, `DELETE /api/admin/vendors/:id`, `DELETE /api/admin/reviews/:id` | admin | Moderation. |
