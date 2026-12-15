// Account-origin adapter. Never accept a caller-supplied account ID, workspace, price or entitlement.
const app = 'https://ccps.adapt2us.com';
const account = 'https://adapt2us.com';
const product = 'case-command-pro-se';
const path = '/api/ccps/v1/';
const rights = ['hearing','bundle','planner'];
const tiers = ['Free','Plus','Premium','Complete'];
const formats = {
  hearing:{title:'Hearing preparation',groups:[
    ['Dates to confirm','hearing','deadline'],['Preparation checklist','task'],['Facts in date order','event'],
    ['Evidence to review','evidence'],['Authorities to recheck','research'],['Working notes','draft']
  ]},
  bundle:{title:'Evidence inventory',columns:['Item','Date','Title','Source','Filename','SHA-256','Saved copy','Notes']},
  planner:{title:'All cases · open dates and tasks',groups:[['Hearings','hearing'],['Deadlines','deadline'],['Tasks','task']]}
};
function reply(status,data) {
  return Response.json(data,{status,headers:{
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Vary':'Origin',
    'Access-Control-Allow-Origin':app,'Access-Control-Allow-Credentials':'true'
  }});
}
export function tierFor(grants, workspace, now) {
  // Administrative grants are provisioned outside the public API after payment verification.
  if(!grants)return 0;
  let records;
  try {records=JSON.parse(grants);}catch{return 0;}
  if(!Array.isArray(records))return 0;
  return records.reduce((best,g)=>{
    if(g?.product!==product || g.workspace!==workspace || g.active!==true ||
        !Number.isSafeInteger(g.starts) || !Number.isSafeInteger(g.expires) ||
        g.starts>now || g.expires<=now || !['paid','bundle','internal'].includes(g.basis))return best;
    return Math.max(best,tiers.indexOf(g.plan));
  },0);
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    const op=url.pathname.slice(path.length);
    if(url.origin!==account || !url.pathname.startsWith(path) || !['access',...rights].includes(op) || url.search)return reply(404,{});
    if(request.method!=='POST')return reply(405,{});
    if(request.headers.get('Origin')!==app)return reply(403,{});
    const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-adapt2us-case=([a-f0-9]{64})(?:;|$)/)?.[1];
    if(!token)return reply(401,{});
    try {
      const session=await env.IDENTITY.fetch(account+'/api/accounts/case/session',{
        method:'POST',redirect:'manual',body:'{}',headers:{
          Origin:account,'Content-Type':'application/json',Cookie:'__Host-adapt2us-case='+token
        }
      });
      if(!session.ok)return reply([401,403].includes(session.status)?401:503,{});
      const {account:person,workspaces}=await session.json();
      const personal=workspaces?.find(w=>w.kind==='personal'&&w.role==='owner');
      if(!person?.id || !personal?.id)return reply(403,{});
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([product,person.id,personal.id])));
      const workspace=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
      const level=tierFor(env.PLAN_GRANTS,workspace,Date.now());
      if(op==='access')return reply(200,{workspace,plan:tiers[level]});
      if(rights.indexOf(op)>=level)return reply(403,{});
      return reply(200,{workspace,format:formats[op]});
    } catch {return reply(503,{});}
  }
};
