{
const num=x=>ES?x.replace(".",","):x,pct=T("%"," %");
// Model of Guilló and Magalhães (2023): green Solow model with manufactured capital k and land capital z.
//   k'/k = sK f/k - (dK+gB+gL),  z'/z = i f/z - (dZ+gB+gL),  f = k^a z^b   (per unit of effective labour)
//   emissions E = Omega F,  Omega'/Omega = -gA + zeta (F'/F - Z'/Z)
// sK and i (land investment net of damage) are set to give the paper's ratios.
const a=.32,b=.068,dK=.1,dZ=.1,gB=.02,gL=.01,zeta=.055,sK=.30,iz=.29*(dZ+gB+gL),YEARS=100,DT=.1;
const K0=sK/(dK+gB+gL),Z0=iz/(dZ+gB+gL); // k*/f*, z*/f*
const fs=Math.pow(Math.pow(K0,a)*Math.pow(Z0,b),1/(1-a-b)),ks=K0*fs,zs=Z0*fs;
// log emissions relative to the balanced path at t=0, without the -gA t term
function base(q){
  let lk=Math.log(ks*q),lz=Math.log(zs*q);const out=[];
  const lf=(x,y)=>a*x+b*y,d=(x,y)=>{const F=lf(x,y);return[sK*Math.exp(F-x)-(dK+gB+gL),iz*Math.exp(F-y)-(dZ+gB+gL)]};
  const f0=Math.log(fs),z0=Math.log(zs);
  for(let i=0;i<=YEARS/DT;i++){
    if(i%10===0)out.push((1+zeta)*(lf(lk,lz)-f0)-zeta*(lz-z0)+(gB+gL)*i*DT);
    const u=d(lk,lz),v=d(lk+DT/2*u[0],lz+DT/2*u[1]);lk+=DT*v[0];lz+=DT*v[1];
  }
  return out;
}
const n=30,fan=Array.from({length:n},(_,i)=>base(Math.pow(10,-2.4+i*2.85/(n-1))));
function draw(){
  const s=$("fan"),W=s.clientWidth,H=s.clientHeight;if(!W)return;
  const ga=$("ga").value/100,G=gB+gL-ga,q=$("k0").value/100,me=base(q);
  $("gaO").textContent=num((ga*100).toFixed(1))+pct+T(" a year"," al año");$("k0O").textContent=Math.round(q*100)+pct;
  s.setAttribute("viewBox",`0 0 ${W} ${H}`);
  const top=52,bot=H-34,E=p=>p.map((v,t)=>Math.exp(v-ga*t)),F=fan.map(E),M=E(me),mx=Math.max(...F.map(p=>Math.max(...p)),...M);
  const X=t=>t/YEARS*W,Y=v=>bot-v/mx*(bot-top),path=p=>"M"+p.map((v,t)=>X(t).toFixed(1)+" "+Y(v).toFixed(1)).join("L");
  let o="";
  for(let i=n-1;i>=0;i--){const c=i/(n-1),p=path(F[i]);o+=`<path d="${p}L${W} ${bot}L0 ${bot}Z" fill="rgb(${Math.round(30+c*95)},${Math.round(130+c*75)},${Math.round(142+c*66)})" fill-opacity=".04"/><path d="${p}" fill="none" stroke="#07606e" stroke-opacity="${.55-.3*c}"/>`}
  o+=`<path d="${path(M)}" fill="none" stroke="#07525e" stroke-width="4" stroke-linejoin="round"/>`;
  const pk=M.indexOf(Math.max(...M));
  if(pk>0&&pk<YEARS){const x=X(pk),y=Y(M[pk]);o+=`<path d="M${x} ${y}V${bot}" stroke="#07525e" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="7" fill="#07525e" stroke="#fff" stroke-width="2"/>`}
  o+=`<path d="M0 ${bot}H${W}" stroke="#46616a"/>`;
  for(const t of[0,25,50,75,100])o+=`<text x="${X(t)}" y="${H-12}" text-anchor="${t===0?"start":t===YEARS?"end":"middle"}">${t===0?T("Today","Hoy"):t===YEARS?T("100 years","100 años"):t}</text>`;
  const tx=(y,t,c)=>`<text x="${G<0?W:0}" y="${y}" text-anchor="${G<0?"end":"start"}"${c||""}>${t}</text>`;
  o+=tx(18,(ga*100).toFixed(1)==="2.6"?T("US estimate from the paper","Estimación del artículo para EE. UU."):T("Illustrative scenario","Escenario ilustrativo"),' style="fill:#07525e;font-weight:600;font-size:16px"')+tx(38,T("Total emissions, one line per starting level of capital","Emisiones totales, una línea por nivel inicial de capital"));
  s.innerHTML=o;
  const pc=(ga*100).toFixed(1),up=(G*100).toFixed(1);
  $("read").textContent=G>1e-9?T(`With abatement technology advancing ${pc}% a year, emissions do not fall in the long run. They end up growing ${up}% a year.`,`Si la tecnología de reducción de emisiones avanza un ${num(pc)} % al año, las emisiones no bajan a largo plazo. Acaban creciendo un ${num(up)} % al año.`):G>-1e-9?T("Abatement technology advances as fast as output, so emissions level off in the long run and never settle into decline.","La tecnología de reducción avanza al mismo ritmo que la producción, así que las emisiones se estabilizan a largo plazo y no llegan a bajar de forma sostenida."):pk===0?T("This economy starts close to its balanced path, so emissions fall from the first year.","Esta economía parte cerca de su senda equilibrada, así que las emisiones bajan desde el primer año."):T(`Emissions in the highlighted economy rise for ${pk} years, then fall.`,`Las emisiones de la economía destacada suben durante ${pk} años y después bajan.`);
  $("cal").textContent=pc==="2.6"?T("Back to the illustrative scenario, 4.5%","Volver al escenario ilustrativo, 4,5 %"):T("Show the paper's US estimate, 2.6%","Ver la estimación del artículo para EE. UU., 2,6 %");
}
$("ga").addEventListener("input",draw);$("k0").addEventListener("input",draw);
$("cal").addEventListener("click",()=>{$("ga").value=$("ga").value==="2.6"?4.5:2.6;$("ga").dispatchEvent(new Event("input"))});
const ro=new ResizeObserver(draw);ro.observe($("fan"));draw();
}
