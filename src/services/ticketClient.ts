const BASE = 'https://api.dzd-marketing.site/api';
export type TicketReply = { id:string; sender:'user'|'support'; text:string; createdAt:string };
export type Ticket = { id:string; subject:string; category:string; subcategory?:string; orderId?:string;
  description:string; priority:string; status:string; createdAt:string; userEmail:string; userName:string;
  userId:string; attachmentName?:string; replies:TicketReply[] };
export function adminToken() { return sessionStorage.getItem('dzd_ticket_admin') || ''; }
export function setAdminToken(token: string) {
  if (token) sessionStorage.setItem('dzd_ticket_admin', token);
  else sessionStorage.removeItem('dzd_ticket_admin');
}
export async function ticketApi(path: string, method = 'GET', body?: object, admin = false, explicitToken?: string) {
  const token = path === '/admin/auth/login' ? '' : explicitToken || (admin ? adminToken() : localStorage.getItem('token') || '');
  if (!token && path !== '/admin/auth/login') throw new Error('Please sign in again.');
  const endpoint = path === '/admin/auth/login' ? BASE + path : BASE + '/support/tickets' + path;
  let response: Response;
  try {
    response = await fetch(endpoint, { method, headers:{ ...(token ? {Authorization:'Bearer '+token} : {}),
      ...(body ? {'Content-Type':'application/json'} : {}) }, ...(body ? {body:JSON.stringify(body)} : {}),
      cache:'no-store', redirect:'error', signal:AbortSignal.timeout(20000) });
  } catch { throw new Error('Ticket service unavailable. Please try again.'); }
  const data = await response.json().catch(()=>null);
  if (!response.ok || !data) throw new Error(data?.error || 'Ticket service unavailable.');
  return data;
}
export async function downloadAttachment(id:string, admin:boolean, filename:string) {
  const token=admin?adminToken():localStorage.getItem('token')||'';
  const response=await fetch(BASE+'/support/tickets/'+(admin?'admin/':'')+encodeURIComponent(id)+'/attachment',
    {headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error'});
  if(!response.ok) throw new Error('Attachment unavailable.');
  const url=URL.createObjectURL(await response.blob()), a=document.createElement('a');
  a.href=url; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function readAttachment(file:File):Promise<{name:string;data:string}> {
  if(file.size>2097152) return Promise.reject(new Error('Attachment must be 2 MB or smaller.'));
  return new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onload=()=>resolve({name:file.name,data:String(r.result).split(',')[1]});
    r.onerror=()=>reject(new Error('Could not read attachment.'));
    r.readAsDataURL(file);
  });
}
