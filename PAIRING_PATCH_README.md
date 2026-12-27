# Dashboard-only pairing update

Copy the three files into the corresponding paths in the existing dzd-web
repository and deploy to Vercel. This patch does not install or display a
chat widget on the live website.

The existing Account page must already include SupportPinCard. This patch
updates its PIN card and API bridge to accept the code displayed by the local
test widget. Keep your existing website configuration and other files.

After deployment, open http://127.0.0.1:8788 on the PC, start pairing in the
local widget, enter the displayed code under Dashboard → Account → Support
PIN, then enter the generated PIN in the local widget. Approve only codes
shown in a chat you personally opened.
