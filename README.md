# Ticket page security update

Copy Tickets.tsx, src/services/ticketClient.ts and the three api/*-ticket*.ts / api/get-tickets.ts files into the same paths in your dzd-web repository. The API files retire the old ticket endpoints, as in the previous VPS migration patch. Run from the repository root

    node /path/to/this/patch/scripts/install-admin-route.mjs .

The script adds an unlisted /admin/tickets route to App.tsx without replacing your existing file. Alternatively import Tickets with React.lazy and add a route rendering <Tickets adminPage /> under <Routes>. Review the diff before deploying to Vercel.

The customer /dashboard/tickets page no longer offers an admin button or sign-in form. Administrators use /admin/tickets and sign in with the existing VPS admin credentials. The VPS must validate the admin token and role for every admin API request. The route being unlisted is not an access control.

The existing VPS ticket API and tables are required. This patch does not change the VPS or delete any tickets. A customer order ticket must reference an order belonging to the signed-in account. If the server rejects a ticket, check the order number and account, message length and attachment. The customer page now explains the generic order-ticket rejection more clearly.

No changes are made to the old Firestore collection or to live deployments automatically.
