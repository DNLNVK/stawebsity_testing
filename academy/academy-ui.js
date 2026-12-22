/* Presentation-only helpers. No study data or learning rules are changed. */
(function(){
 const button=document.getElementById("theme");
 const sync=()=>button.setAttribute("aria-pressed",String(document.documentElement.classList.contains("dark")));
 sync();button.onclick=()=>{const on=document.documentElement.classList.toggle("dark");try{localStorage.setItem("buildiq-testing-theme",on?"dark":"light")}catch{}sync()};
})();
let academyOutlineQuery="";
function academyEnhance(root,restoreOutlineSearch=false){
 const nav=document.querySelector('#nav [aria-current="page"]');
 document.getElementById("academyRoute").textContent=nav?.dataset.route||"Studijní přehled";
 const dashboard=!!root.querySelector(".hero")&&!!root.querySelector(".dashgrid");
 const rail=document.getElementById("studyRail"),route=nav?.dataset.route;
 const show=typeof dataStatus!=="undefined"&&dataStatus==="ready"&&(dashboard||route==="Nauč mě to"||route==="Studijní plán");
 rail.hidden=!show;rail.parentElement.classList.toggle("with-study-rail",show);if(show)academyRefreshProgress();
 root.classList.toggle("academy-dashboard",dashboard);
 const note=root.querySelector(':scope > aside[role="note"]');
 if(note){note.classList.add("academy-content-notice");if(dashboard)root.append(note)}
 if(dashboard){const stats=root.querySelector(":scope > .panel > .statgrid")?.parentElement;if(stats){stats.classList.add("academy-dashboard-stats");stats.hidden=show}}
 const lists=[...root.querySelectorAll(".lessonlist")];if(!lists.length)return;
 if(!restoreOutlineSearch)academyOutlineQuery="";
 const wrap=document.createElement("div");
 wrap.className="academy-search";
 const input=document.createElement("input");
 input.type="search";
 input.placeholder="Hledat název nebo kód kapitoly…";
 input.setAttribute("aria-label","Hledat kapitolu");
 input.value=academyOutlineQuery;
 const status=document.createElement("small");
 status.setAttribute("role","status");
 const clear=document.createElement("button");
 clear.type="button";
 clear.className="subtle";
 clear.textContent="Vymazat hledání";
 wrap.append(input,status,clear);
 root.querySelector(".pagehead")?.after(wrap);

 const normalize=value=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 const rows=lists.flatMap(list=>[...list.querySelectorAll(".lessonrow")]);
 const panels=[...root.querySelectorAll(":scope > .panel")].filter(panel=>panel.querySelector(".lessonlist, .pill"));
 function filter(){
  academyOutlineQuery=input.value;
  const query=normalize(input.value);
  const matchingPanels=new Set();
  let count=0;
  for(const row of rows){
   const panel=row.closest(".panel");
   const text=[chapterCode(Number(row.dataset.lecture)),row.querySelector("strong")?.textContent,row.querySelector("small")?.textContent,row.querySelector(".pill")?.textContent,panel?.querySelector(".row strong")?.textContent].join(" ");
   const found=!query||normalize(text).includes(query);
   row.hidden=!found;
   if(found){count++;matchingPanels.add(panel);}
  }
  for(const panel of panels)panel.hidden=!!query&&!matchingPanels.has(panel);
  for(const heading of root.querySelectorAll(".academy-part")){
   let panel=heading.nextElementSibling;
   let hasMatches=false;
   while(panel&&!panel.classList.contains("academy-part")){
    if(matchingPanels.has(panel))hasMatches=true;
    panel=panel.nextElementSibling;
   }
   heading.hidden=!!query&&!hasMatches;
  }
  clear.hidden=!input.value;
  status.textContent=query&&count===0
   ?"Žádná kapitola neodpovídá hledání. Zkus jiný název nebo kód kapitoly."
   :count+" / "+rows.length+" kapitol";
 }
 input.addEventListener("input",filter);
 clear.addEventListener("click",()=>{
  input.value="";
  filter();
  input.focus();
 });
 filter();
}
