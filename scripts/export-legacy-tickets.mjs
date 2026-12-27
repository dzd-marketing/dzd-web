// Optional one-time read of the old Firestore tickets collection.
// Run from the old frontend project with its existing Firebase dependency.
import { readFile, writeFile } from 'node:fs/promises';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, getDocs, terminate } from 'firebase/firestore';
const source=await readFile(new URL('../firebase.ts',import.meta.url),'utf8');
const apiKey=process.env.VITE_FIREBASE_API_KEY || /VITE_FIREBASE_API_KEY\s*\|\|\s*"([^"]+)"/.exec(source)?.[1];
if(!apiKey) throw new Error('Set the old project’s public VITE_FIREBASE_API_KEY.');
const app=initializeApp({apiKey,projectId:'dzd-marketing'},'legacy-ticket-export');
const db=getFirestore(app);
try {
  const snapshot=await getDocs(collection(db,'tickets'));
  const tickets=snapshot.docs.map(d=>({...d.data(),id:d.id}));
  await writeFile('legacy-tickets.json',JSON.stringify(tickets,null,2),{mode:0o600,flag:'wx'});
  console.log('Exported',tickets.length,'legacy tickets to legacy-tickets.json');
} finally { await terminate(db); await deleteApp(app); }
