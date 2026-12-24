// Tabs: each menu entry opens its section on its own. The address (#people, #publications...) names the open tab,
// so tabs can be shared and the back button works. Without JavaScript the page shows every section in a row.
{
const pages=[...document.querySelectorAll("[data-page]")],links=[...document.querySelectorAll(".tabs a")],site=document.title;
const bar=document.querySelector(".tabs"),next=document.getElementById("next"),lang=document.querySelector(".lang");
function open(first){
  let id="";try{id=decodeURIComponent(location.hash.slice(1))}catch{}
  if(id.startsWith("thesis-"))id="students"; // addresses of a section that no longer exists
  const target=document.getElementById(id),page=target?.closest("[data-page]")||pages[0],i=pages.indexOf(page);
  if(target&&!target.closest("[data-page]"))return; // e.g. the skip link
  for(const p of pages)p.classList.toggle("on",p===page);
  for(const a of links){const on=a.getAttribute("href")==="#"+page.id;if(on){a.setAttribute("aria-current","page");bar.scrollTo({left:a.offsetLeft-bar.offsetLeft-24,behavior:"instant"})}else a.removeAttribute("aria-current")}
  lang.hash=i?page.id:""; // the other language opens on the same tab
  document.title=i?`${page.dataset.page} | ${site}`:site;
  const n=pages[i+1];next.hidden=!n;if(n){next.firstElementChild.href="#"+n.id;next.firstElementChild.textContent=T("Next: ","Siguiente: ")+n.dataset.page}
  if(target&&target!==page)target.scrollIntoView({behavior:"instant"});
  else if(!first||target)scrollTo({top:0,behavior:"instant"});
  if(!first){const h=(target||page).querySelector("h1,h2,h3,h4")||page;h.tabIndex=-1;h.focus({preventScroll:true})}
}
addEventListener("hashchange",()=>open());
// A link to the tab that is already open does not change the address, so go back to its top.
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute("href")===location.hash)setTimeout(open)});
open(true);
// The browser jumps to the named section once the page has loaded; show the tab from its top.
addEventListener("load",()=>requestAnimationFrame(()=>{if(document.getElementById(location.hash.slice(1))?.matches("[data-page]"))scrollTo({top:0,behavior:"instant"})}));
}
