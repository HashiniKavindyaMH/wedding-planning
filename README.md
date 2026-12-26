# Vivaha Wedding Planner

A wedding marketplace for Sri Lanka. Couples browse venues and vendors, read reviews, save a shortlist with a budget and message vendors on WhatsApp. Businesses create an account and publish a profile with their packages, how they work, photos of finished work, up to three phone numbers and their social media. An admin approves each new business before couples see it.

There are no third-party packages to install. It needs **Node.js 22.13 or newer** (it uses Node's built-in SQLite).

## Run it on your computer

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=choose-a-long-password node server.js
```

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
- **No payments, bookings or availability calendar.**
- **Vendor verification is manual.** The admin approves businesses by hand. Check phone numbers or social pages before approving.
- Node's SQLite is marked experimental, so Node may print a warning. The Docker image hides it.

## API

All write requests need `X-Requested-With: vivaha` and a JSON body.

| Method and path | Who | What |
| --- | --- | --- |
| `POST /api/auth/register`, `/login`, `/logout`, `GET /api/me` | anyone | Accounts. |
| `GET /api/vendors` | anyone | Approved vendors. |
| `GET /api/vendors/:id` | anyone (owner and admin also see pending) | Full profile, photos and reviews. |
| `POST /api/vendors/:id/reviews` | logged in | Add or update your review. |
| `GET`, `PUT`, `DELETE /api/my/vendor` | business | Read, save or remove your listing. |
| `GET /api/admin/overview` | admin | All business listings and latest reviews. |
| `POST /api/admin/vendors/:id/status`, `DELETE /api/admin/vendors/:id`, `DELETE /api/admin/reviews/:id` | admin | Moderation. |
