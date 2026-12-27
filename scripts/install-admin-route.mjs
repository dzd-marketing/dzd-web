import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(process.argv[2] || '.', 'App.tsx');
let app = readFileSync(file, 'utf8');
const declaration = "const AdminTickets = React.lazy(() => import('./Tickets'));";
const route = '<Route path="/admin/tickets" element={<React.Suspense fallback={<p>Loading…</p>}><AdminTickets adminPage /></React.Suspense>} />';
if (app.includes('path="/admin/tickets"') && app.includes(declaration)) {
  console.log('Admin ticket route already installed.');
} else {
  if (app.includes('path="/admin/tickets"') || app.includes('const AdminTickets ='))
    throw new Error('An admin ticket route or component already exists. Integrate the route manually.');
  const anchor = '<Routes>';
  if (!app.includes(anchor)) throw new Error('Could not find <Routes> in App.tsx.');
  app = app.replace(anchor, anchor + '\n              ' + route);
  const reactImport = /^import React[^\n]*from ['"]react['"];?[^\n]*$/m;
  if (!reactImport.test(app)) throw new Error('Could not find the React import in App.tsx.');
  app = app.replace(reactImport, line => line + '\n' + declaration);
  writeFileSync(file, app);
  console.log('Installed /admin/tickets in ' + file);
}
