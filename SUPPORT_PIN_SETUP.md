# Support PIN integration

The Account Settings page now includes a Support PIN card. It calls the
same-origin Vercel route `/api/support-pin`. The card does not generate codes
in the browser. It will show an unavailable message until the VPS API is
implemented and deployed.

## VPS API contract

Use the existing customer authentication middleware. Determine the customer
ID exclusively from the verified bearer token. Never trust a supplied user ID.

- `POST /api/support/pin` authenticates the customer and atomically invalidates
  their previous active PIN before issuing a new one. Return JSON
  `{"pin":"12345678","expiresAt":"2026-12-27T12:05:00.000Z"}`.
  The example timestamp is illustrative. Use a five-minute expiry from the
  server clock. Return 401 for an invalid session and 429 when rate limited.
- `DELETE /api/support/pin` authenticates the customer and revokes their
  active PIN. Return a successful 2xx response.

Use a cryptographically secure random generator. Enforce uniqueness for active
codes with a database constraint, retry collisions, and store a keyed verifier
rather than the plaintext PIN. Rate-limit issuance and verification by account,
IP and globally. Do not log codes or bearer tokens. Return the code only at
creation and send `Cache-Control: no-store` from the VPS.

## Chat verification (still to be implemented)

Create an endpoint for redeeming a PIN into a short-lived, server-side chat
session. Consume the PIN atomically on first successful redemption and bind the
verified customer to that session. A stolen code can still be redeemed first.
For stronger protection, introduce a server-generated chat pairing challenge
and bind issuance to that specific challenge before displaying the PIN.
Require confirmation of the pairing in the signed-in dashboard.

Every protected tool must check the server-side session and ownership on every
request. Never send the PIN or bearer token to the language model. Require
explicit customer confirmation of service, quantity and price before placing
an order. General help can remain available without verification.

The Vercel bridge uses `CUSTOMER_API_BASE_URL` (the same setting as the wallet
bridge), defaulting to `https://api.dzd-marketing.site/api`. Configure this
server-side if the customer API uses another HTTPS origin. No new public
environment variables are required.

## Deployment

Deploy the VPS endpoints first, then deploy this frontend. The existing
Tawk.to widget is unchanged. The separate AI widget must be integrated with the
verification endpoint before it can perform protected operations.
