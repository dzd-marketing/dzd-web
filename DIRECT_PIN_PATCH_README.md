# Direct Support PIN dashboard patch

Copy api/support-pin.ts, components/SupportPinCard.tsx and
src/services/supportPinClient.ts into the corresponding paths in dzd-web.
This patch assumes the previous Support PIN dashboard integration is already
installed and AccountPage already renders SupportPinCard. It changes the
existing card to issue direct, one-time PINs through the live VPS.

Commit and deploy these files to Vercel. The patch does not install or publish
a chat widget. Sign in, open Account, and generate a PIN. Enter it only in the
secure form of the local preview at http://127.0.0.1:8788/. PINs expire after
five minutes and are consumed on successful verification.
