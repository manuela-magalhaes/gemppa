// Renders content.js into the page. Edit content.js to change what the site says.
// The Spanish page (es/index.html) uses these same scripts: T picks the wording by the page's language.
const ES=document.documentElement.lang==="es",T=(en,es)=>ES?es:en;
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const who=id=>PEOPLE.find(p=>p.id===id);
const names=a=>a.map(i=>who(i).n).join(" and ");
{
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const opts=(o,first)=>`<option value="">${first}</option>`+o.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join("");
const L=Object.entries(LINES),M=PEOPLE.map(p=>[p.id,p.n]);

// The main researcher has a section of their own, so only the other members are listed here.
const areasOf=id=>Object.keys(LINES).filter(k=>PUBS.some(p=>p.m.includes(id)&&p.k[0]===k)).map(k=>LINES[k]).join("; ");
$("mmAreas").textContent=areasOf("MM")+".";
$("ppl").innerHTML=PEOPLE.filter(p=>!p.lead).map(p=>`<article id="${p.id}"><div><h4>${esc(p.n)}</h4><p class="role">${esc(p.r)}, ${esc(p.d)}</p></div><div><p>${esc(p.f)} ${esc(p.e)}.</p><p><b>${T("Areas","Áreas")}</b> ${esc(areasOf(p.id))}.</p>${COURSES.some(c=>c.who===p.id)?`<p><b>${T("Teaches","Docencia")}</b> ${esc(COURSES.filter(c=>c.who===p.id).map(c=>`${c.c} (${c.l})`).join("; "))}.</p>`:""}<div class="pl"><a href="#publications" data-who="${p.id}">${T("Papers","Artículos")}</a>${[...p.l,["ORCID","https://orcid.org/"+p.o],[T("University profile","Perfil en la UMA"),`https://portaldelainvestigacion.uma.es/investigadores/${p.p}/detalle`]].map(x=>`<a href="${esc(x[1])}">${esc(x[0])}</a>`).join("")}</div></div></article>`).join("");

// One row per research area: name on the left, content on the right.
const AREAS=Object.entries(LINES);
const rows=(items,area,body)=>AREAS.map(([k,n])=>[n,items.filter(x=>area(x)===k)]).filter(([,x])=>x.length).map(([n,x])=>`<div class="ar"><h3>${esc(n)}</h3>${body(x)}</div>`).join("");
for(const p of document.querySelectorAll("[data-n]"))p.textContent=PUBS.filter(x=>x.k.includes(p.dataset.n)).length;
$("finds").innerHTML=AREAS.flatMap(([k])=>FINDINGS.filter(f=>f.k===k)).map(f=>`<article id="${f.id}"><p class="area">${esc(LINES[f.k])}</p><h3>${esc(f.q)}</h3><p class="ans">${esc(f.a)} (<a href="${esc(f.u)}">${esc(f.c)}</a>)</p><p><b>${T("Evidence.","Evidencia.")}</b> ${esc(f.h)}</p><p><b>${T("What it does not show.","Lo que no demuestra.")}</b> ${esc(f.l)}</p><p class="src">${esc(f.j.replace(/, \d+$/,""))}</p></article>`).join("");
const act=t=>`<li><span class="when">${esc(t.d)}</span><span>${t.u?`<a href="${esc(t.u)}">${esc(t.t)}</a>`:`<b>${esc(t.t)}</b>`}<small>${esc(t.k)}, ${esc(t.o)}. ${esc(t.a)}${t.r?`. ${esc(t.r)}`:""}</small>${t.x?`<small>${esc(t.x)}</small>`:""}</span></li>`;
$("trans").innerHTML=[["outreach",T("Articles for the public","Artículos para el público")],["report",T("Reports and policy papers","Informes y documentos de política económica")],["transfer",T("Knowledge transfer","Transferencia de conocimiento")]].map(([g,h])=>{const x=TRANSFER.filter(t=>t.g===g);return x.length?`<div><h4>${h}</h4><ul>${x.map(act).join("")}</ul></div>`:""}).join("");

$("courses").innerHTML=COURSES.map(c=>`<li>${c.u?`<a href="${esc(c.u)}">${esc(c.c)}</a>`:`<b>${esc(c.c)}</b>`}<span>${esc(c.l)}. ${esc(who(c.who).n)}</span></li>`).join("");
$("fl").innerHTML=opts(L,T("All areas","Todas las áreas"));$("fm").innerHTML=opts(M,T("Everyone","Todo el equipo"));

if(PUBS_CHECKED){$("checked").textContent=T("Last checked for new publications on ","Última búsqueda de publicaciones nuevas: ")+new Date(PUBS_CHECKED+"T12:00:00").toLocaleDateString(T("en-GB","es-ES"),{day:"numeric",month:"long",year:"numeric"})+".";$("checked").hidden=false}

let all=false;
function list(){
  const l=$("fl").value,m=$("fm").value,q=norm($("fq").value.trim()),on=l||m||q;
  const hit=PUBS.filter(p=>(!l||p.k.includes(l))&&(!m||p.m.includes(m))&&(!q||norm(p.t+" "+p.a+" "+p.j).includes(q)));
  hit.sort((a,b)=>b.y-a.y||b.m.includes("MM")-a.m.includes("MM"));
  const area=p=>l||p.k[0],seen={},show=on||all?hit:hit.filter(p=>(seen[area(p)]=(seen[area(p)]||0)+1)<=3);
  $("count").textContent=!hit.length?T("No publications match. Try another word or clear a filter.","No hay publicaciones que coincidan. Prueba otra palabra o quita un filtro."):show.length<hit.length?T(`Showing the latest in each area, ${show.length} of ${hit.length}`,`Se muestran las más recientes de cada área, ${show.length} de ${hit.length}`):`${hit.length} ${T("publication","publicaci")}${hit.length>1?T("s","ones"):T("","ón")}`;
  $("pubs").innerHTML=rows(show,area,x=>`<ul>${x.map(p=>`<li><a href="${esc(p.u)}">${esc(p.t)}</a><span>${esc(p.a)}</span><span><i>${esc(p.j)}</i> (${p.y})</span></li>`).join("")}</ul>`);
  $("more").style.display=show.length===hit.length?"none":"";
}
for(const i of["fl","fm","fq"])$(i).addEventListener("input",list);
$("more").addEventListener("click",()=>{all=true;list()});
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-line],[data-who]");if(!a)return;
  $("fl").value=a.dataset.line||"";$("fm").value=a.dataset.who||"";$("fq").value="";list()
});
list();
}
