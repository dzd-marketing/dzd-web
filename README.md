# VPS ticket dashboard patch

Copy Tickets.tsx, src/services/ticketClient.ts and the three api ticket files into the corresponding
paths of dzd-web, then deploy to Vercel. The old Vercel ticket endpoints return 410 after deployment. The VPS ticket API and SQL migration
must be deployed first. Customer tickets, replies, attachments and admin
status changes use the VPS API. Admin access requires the VPS admin login.
No Firebase calls are made by the new ticket screen.

Existing Firestore tickets are not automatically deleted or copied. To migrate
them, use an authorized Firestore export of the tickets collection as a JSON
array with id, userId, category, description, status, createdAt and replies.
The optional scripts/export-legacy-tickets.mjs reads the old collection using
the old frontend's public Firebase configuration if its rules permit reads.
Copy that script into the old frontend's scripts directory and run
node scripts/export-legacy-tickets.mjs there. If access is denied, use an
authorized export. Never weaken Firestore rules for migration.

Sign in to Admin access on the new ticket page and choose Import legacy
tickets. Existing IDs are skipped, and records with unknown user IDs or invalid
fields are skipped. Review the counts. Legacy attachments are not migrated
because the old records contain filenames only. Keep the export private and
remove it securely after verification.
