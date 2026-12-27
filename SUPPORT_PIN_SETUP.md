# Support PIN integration

The Account Settings card calls the same-origin Vercel route `/api/support-pin`.
The route forwards the signed-in customer's bearer token to the VPS. The VPS
issues a random 12-character alphanumeric PIN valid for five minutes and stores a keyed
verifier. Generating a new PIN invalidates the previous PIN and support session.
The card never generates PINs in the browser.

## VPS API

The following endpoints are deployed at `https://api.dzd-marketing.site/api`.

- `POST /support/pin` requires the customer's bearer token and returns
  `{ "pin": "7K3M9P4RX6T2", "expiresAt": "<ISO timestamp>" }`.
- `DELETE /support/pin` requires the same token and revokes the PIN and session.
- `POST /support/session` accepts JSON `{ "pin": "7K3M9P4RX6T2" }` and consumes the
  PIN on successful redemption. It returns `{ "sessionToken": "...", "expiresIn": 900 }`.
- `GET /support/orders` and `GET /support/orders/:orderId` require
  `Authorization: Bearer <sessionToken>` and return only the verified
  customer's orders.
- `DELETE /support/session` revokes the current support session.

PINs use uppercase letters and digits 2–9, excluding I and O. The verification endpoint accepts lowercase and optional 4-4-4 hyphen grouping. Previously issued eight-digit PINs no longer work.

The VPS rate-limits PIN issuance and redemption. The support session lasts
15 minutes. A stolen unused PIN can be redeemed by whoever uses it first.
For stronger protection, bind issuance to a server-generated chat challenge
and require confirmation in the signed-in dashboard.

## Widget integration still required

Use a dedicated verification form in the official widget. Send the PIN to
`POST /support/session` from the trusted widget backend, then keep the returned
session token in server-side storage associated with that chat. Never put the
PIN, customer bearer token or support session token in model prompts or logs.
Call the protected order endpoints from allowlisted server-side tools using
that session token. Clear the session on logout or chat termination.

Only order reads are available through the support session today. Order
placement needs a separate customer confirmation flow with server-side
validation of service, quantity, price and ownership.

## Vercel

The bridge uses the server-side `CUSTOMER_API_BASE_URL` setting, defaulting to
`https://api.dzd-marketing.site/api`. Set it if your customer API uses a
different HTTPS origin. Deploy this frontend to show the card in the website.
The existing Tawk.to widget is unchanged.
