# DzD Web wallet and checkout update

This project contains the customer website. Wallet requests go through an authenticated Vercel function. Orders use a server-created draft and confirm it with the same ID on retries. The VPS handles charging, provider submission and refunds.

## Upload and deploy

1. Upload the contents of this ZIP to the root of the `dzd-web` repository, replacing the matching files.
2. In the web project's Vercel environment variables, set `BILLING_API_TOKEN` to the same secret used by the billing Worker and VPS. Set `LKR_PER_USD` to the Worker's configured rate. Keep these server-side.
3. Keep the existing Firebase and application variables. Set `VITE_API_URL` to the customer API base ending in `/api`. Set `VITE_PAYPAL_CLIENT_ID` to the public PayPal client ID for the Worker's PayPal environment.
4. Redeploy the web project. The VPS checkout route has already been installed. No database schema migration is required.

Optional server variables are `CUSTOMER_API_BASE_URL` and `BILLING_WORKER_URL`. Their defaults point to the existing DzD endpoints.

## Firebase configuration

The web app includes the existing public Firebase web configuration as a fallback when Vite variables are missing. Valid `VITE_FIREBASE_*` variables override it at build time. Remove incorrect overrides in Vercel and redeploy. Delete the old `txt` file from the repository if present and rotate any provider or exchange API keys it contained.

## Verification

Sign in and check the displayed balance and history. Verify a small order using a controlled account, then verify cancellation and partial refunds against the wallet history. Keep the VPS status and refund schedulers running. Historical cancellations already credited manually must remain excluded from automatic refunds.

Wallet proxy tests can be run with `node tests/wallet-proxy.test.mjs`. Build with `npm install` and `npm run build`.

## Notes

Receipt uploads are limited to 4 MB. PayPal quotes round to cents. WhatsApp Boost remains disabled until a safe server-side fulfillment integration is available. An uncertain provider response is held for review to prevent duplicate submissions. Rotate any credentials previously exposed in repository history.
