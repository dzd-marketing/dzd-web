# DzD support rollout

This is a frontend overlay for the root of dzd-web. Merge it into the current
repository after reviewing changes, including package.json, package-lock.json,
App.tsx, account and ticket pages. It has no credentials. It retires the old
Tawk loader, pairing endpoint and three legacy Firestore ticket endpoints.
Check whether any external client still uses those retired ticket endpoints.

## Vercel Hobby function limit

The root .vercelignore excludes four retired API files from deployment.
vercel.json rewrites their old URLs to the support dispatcher, which returns
HTTP 410. Include both files and api/support/[action].ts in your commit.
If your repository already has a .vercelignore, merge these four rules into it.
The repository snapshot has 11 function entry files after exclusion. Check
the deployment's Functions list for any additional routes added since.

## Release order

1. The support gateway and signed client-address patch have been installed on
   the DzD VPS. Backups of the original backend and Nginx configuration are in
   /root/dzd-support-backup-sIj1JYMO. The gateway is exposed at
   https://api.dzd-marketing.site/support-gateway/.
2. Configure the private Hugging Face Space using a fine-grained read token
   with access to that Space. In an interactive root VPS terminal run
   `python3 /opt/dzd-support/deploy/set-hf-token.py`. Enter the token at the
   hidden prompt. The helper checks model access and restarts the gateway.
   Never paste the token into chat or a VITE_ environment variable.
3. Read the generated gateway secret privately from
   /etc/dzd-support/vercel-support.env on the VPS and enter it in Vercel's
   server-side SUPPORT_GATEWAY_SECRET setting. Keep it out of source control.

4. Create a Vercel Preview deployment first. Set these environment variables
   in the Preview scope. Use the exact preview hostname or a stable staging
   hostname in SUPPORT_SITE_ORIGINS.

   - SUPPORT_GATEWAY_URL = https://api.dzd-marketing.site/support-gateway/
   - SUPPORT_GATEWAY_SECRET = the gateway secret
   - SUPPORT_SITE_ORIGINS = https://YOUR_PREVIEW_HOST
   - SUPPORT_ENABLED = true
   - VITE_DZD_SUPPORT_ENABLED = true

   Keep secrets in server-side environment settings. Only the last flag is
   public. Rebuild after changing VITE_ variables. The gateway holds HF_TOKEN
   and HF_SPACE_URL; those credentials never go in VITE_ variables.
5. Test in Preview with two separate customer accounts and browser sessions.
   Verify contact save, direct PIN, private orders and wallet isolation,
   service price filters, ticket confirmation and a single real ticket,
   disconnect, invalid PIN throttling, mobile placement, and stream timeouts.
   The Vite-only local preview cannot exercise Vercel functions.
6. Once verified, set the same server settings in Production with the actual
   allowed origins (for example https://www.dzd-marketing.site and
   https://dzd-marketing.site if both serve the app). Set both enable flags
   true and redeploy. The DzD launcher replaces Tawk in the same bottom-right
   position. Desktop is 20px from the right and bottom. Mobile clears the
   bottom navigation. If disabled, the new build displays neither launcher.
7. Monitor 429/503 rates, latency, gateway capacity and VPS API limits. Roll
   back to the previous Vercel deployment if necessary. Revoke any exposed
   credentials and rotate secrets through the corresponding services.

## Boundaries

The assistant can read verified orders and balances and submit a customer-
confirmed support ticket. It cannot place, cancel, refill or refund orders or
move funds. The public support widget currently accepts text only. Contact
information is self-reported and does not authenticate the customer.

The gateway uses single-process encrypted file state and bounded concurrency.
Run one instance with a persistent private state directory. Tab capabilities
and chat history are stored in browser sessionStorage. Browser tab restoration
or duplication can preserve that storage. Disconnect explicitly revokes a
session when the upstream is reachable. Apply a retention policy to contact
records, gateway state, and logs. IP addresses are forwarded only for signed
rate limiting. Review privacy notices and avoid logging tokens or chat bodies.

The model receives relevant conversation and minimal tool results over the
configured Hugging Face Space connection. Validate the model and its tool
calling in Preview. The local automated tests use synthetic upstreams and do
not establish production readiness on their own.

Vercel function duration and streaming configuration are documented at
https://vercel.com/docs/functions/configuring-functions/duration and
https://vercel.com/docs/functions/streaming-functions . Vercel request
headers are described at https://vercel.com/docs/headers/request-headers .
