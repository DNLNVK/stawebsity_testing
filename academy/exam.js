/* Practice simulation of the written ČKAIT exam. */
const EX_KEY='tp00-exam-draft', EX_MS=30*60*1000;
const EX_SOURCE='https://www.ckait.cz/sites/default/files/2025-07/Pokyny%20AR%20k%20pou%C5%BE%C3%ADv%C3%A1n%C3%AD%20test%C5%AF%20revize%206-25.pdf';
const EX_EDITION='2026-11-25', EX_POOL_MODE='topic-practice-2026-11-v1';
// Practice grouping only: the November publication supplies no verified per-ID
// general/special mapping here. Never infer a classification from question numbers.
const EX_COMMON_TOPICS=new Set(['A','C','D','E','F','H','I','K']);
let exActive=null,exPending=false;
function exCommon(c){
 return EX_COMMON_TOPICS.has(c.topic);
}
function exEligible(id){
 const r=reviewedQuestions[id],status=legalReviewNotes[id]?.status;
 return !!r&&Array.isArray(r.options)&&r.options.length>=3&&new Set(r.options).size===r.options.length&&
  r.examExcluded!==true&&status!=='difference'&&status!=='blocked';
}
function exQuestionRevision(c,r){return JSON.stringify([c.q,c.a,c.src||'',r.q||null,r.options])}
function exCurrent(c){const r=reviewedQuestions[c.id],original=bank.find(x=>x.id===c.id);return exEligible(c.id)&&!!original&&Array.isArray(c.choices)&&c.choices.length===3&&new Set(c.choices).size===3&&c.q===(r.q||original.q)&&c.src===(original.src||'')&&c.choices[c.right]===r.options[0]&&c.choices.every(x=>r.options.includes(x))&&(c.contentRevision===undefined||c.contentRevision===exQuestionRevision(original,r))}
function exLegacy(d){return d.version!==2||d.edition!==EX_EDITION||d.poolMode!==EX_POOL_MODE||d.deck.some(c=>!exCurrent(c))}
function exPools(){let p=reviewedPool().filter(c=>exEligible(c.id));return [p.filter(exCommon),p.filter(c=>!exCommon(c))]}
function exSample(pool,n){
 let groups=Object.values(pool.reduce((a,c)=>{(a[c.topic]??=[]).push(c);return a},{})).map(shuffle),out=[];
 while(out.length<n&&groups.some(g=>g.length)){for(let g of shuffle(groups)){if(g.length)out.push(g.pop());if(out.length===n)break}}
 return shuffle(out);
}
function exDeck(){
 let [g,s]=exPools();if(g.length<20||s.length<10)throw Error('Nedostatek otázek pro simulaci.');
 return [...exSample(g,20),...exSample(s,10)].map(c=>{let r=reviewedQuestions[c.id],choices=shuffle([r.options[0],...shuffle(r.options.slice(1)).slice(0,2)]);return {id:c.id,q:r.q||c.q,choices,right:choices.indexOf(r.options[0]),src:c.src||'',contentRevision:exQuestionRevision(c,r)}});
}
function exGrade(g,s){let rank=(x,max)=>x/max>=.8?2:x/max>.5?1:0;let a=rank(g,20),b=rank(s,10),r=Math.min(a,b);return {general:a,special:b,overall:r,label:['Nevyhověl','Doplňující otázky','Vyhověl'][r]}}
function exValid(d){
 // Validate the saved snapshot, not today's bank or grouping. Positions 0–19
 // and 20–29 keep the parts in which the user originally answered them.
 return record(d)&&[1,2].includes(d.version)&&(d.version===1||typeof d.edition==='string'&&typeof d.poolMode==='string')&&typeof d.id==='string'&&d.id.length<100&&Number.isFinite(d.start)&&Number.isFinite(d.deadline)&&d.deadline===d.start+EX_MS&&Array.isArray(d.deck)&&d.deck.length===30&&d.deck.every(record)&&new Set(d.deck.map(c=>c.id)).size===30&&d.deck.every(c=>record(c)&&safeId(c.id)&&typeof c.q==='string'&&typeof c.src==='string'&&(c.contentRevision===undefined||typeof c.contentRevision==='string')&&Array.isArray(c.choices)&&c.choices.length===3&&c.choices.every(x=>typeof x==='string')&&new Set(c.choices).size===3&&nonneg(c.right)&&c.right<3)&&Array.isArray(d.answers)&&d.answers.length===30&&d.answers.every(x=>x===null||nonneg(x)&&x<3)&&Array.isArray(d.flags)&&d.flags.length===30&&d.flags.every(x=>typeof x==='boolean')&&nonneg(d.pos)&&d.pos<30;
}
function exStore(){if(exActive)safeWrite(EX_KEY,JSON.stringify(exActive))}
function exDraft(){let d=parseStored(EX_KEY,null);return exValid(d)?d:null}
function exSetup(){
 if(exActive)return exRender();
 let draft=exDraft();
 if(draft&&!profile.history.some(h=>h.examId===draft.id)){exActive=draft;return exRender()}
 let [g,s]=exPools(),past=profile.history.filter(h=>h.examId&&record(h.exam)&&nonneg(h.exam.g)&&nonneg(h.exam.s)).slice(-8).reverse();
 view('<div class="pagehead"><span class="eyebrow">SIMULACE PÍSEMNÉ AUTORIZAČNÍ ZKOUŠKY</span><h2>Zkouška nanečisto</h2><p>Autorizovaný technik · Pozemní stavby (TP00). Bez nápovědy a bez průběžného hodnocení.</p></div><section><div class="statgrid"><div><div class="metric">30</div><small>otázek</small></div><div><div class="metric">30 min</div><small>časový limit</small></div><div><div class="metric">3</div><small>možnosti odpovědi</small></div></div><p>20 obecných + 10 oborových otázek. Náhodný výběr i pořadí možností; odpovědi lze měnit do odevzdání. Čas běží i po obnově stránky.</p><div class="exam-thresholds"><table><thead><tr><th>Výsledek</th><th>Obecná / 20</th><th>Oborová / 10</th></tr></thead><tbody><tr><td>Vyhověl</td><td>16–20</td><td>8–10</td></tr><tr><td>Doplňující otázky</td><td>11–15</td><td>6–7</td></tr><tr><td>Nevyhověl</td><td>0–10</td><td>0–5</td></tr></tbody></table></div><p><strong>Pozor:</strong> obě části se posuzují odděleně. Nevyhovění v jedné znamená nevyhovění celému testu.</p><p><small>Formát dle <a href="'+EX_SOURCE+'" target="_blank" rel="noopener">pokynů AR ČKAIT účinných od 11. 6. 2025</a>. Podle vydání ČKAIT z listopadu 2026 jsou zpracovány okruhy A, B, E, F, G, H a I. Simulace není ověřená pro rok 2027. Rozdělení obecné/oborové je pouze cvičná tematická heuristika: do obecné části řadíme okruhy A, C, D, E, F, H, I a K, do oborové ostatní okruhy. Toto zařazení není ověřenou klasifikací ČKAIT a neodpovídá zaručeně skutečnému testu. Cvičné alternativy; otázky ano/ne, výslovně vyřazené otázky a evidované právní rozpory jsou vynechány. Neověřený obsah dosud zůstává ve cvičném výběru. Před skutečnou zkouškou ověř aktuální vydání.</small></p><p><small>Dostupný výběr: '+g.length+' obecných a '+s.length+' oborových otázek.</small></p><button id="exStart" class="primary" '+(g.length<20||s.length<10?'disabled':'')+'>Zahájit zkoušku →</button></section><section><h3>Historie simulací</h3>'+(past.length?past.map(h=>'<p>'+esc(h.date.slice(0,10))+' · '+h.exam.g+'/20 + '+h.exam.s+'/10 · <strong>'+exGrade(h.exam.g,h.exam.s).label+'</strong></p>').join(''):'<p class="muted">Zatím žádná dokončená simulace.</p>')+'</section>');
 $('exStart').onclick=()=>{let now=Date.now();exActive={version:2,edition:EX_EDITION,poolMode:EX_POOL_MODE,id:'exam-'+now+'-'+Math.random().toString(36).slice(2),start:now,deadline:now+EX_MS,deck:exDeck(),answers:Array(30).fill(null),flags:Array(30).fill(false),pos:0};exStore();exRender()};
}
function exRender(preserveScroll=false){
 let d=exActive;if(!d)return exSetup();if(Date.now()>=d.deadline)return exFinish('timeout');
 let i=d.pos,c=d.deck[i],count=d.answers.filter(x=>x!==null).length,legacy=exLegacy(d);
 view((legacy?'<aside class="panel"><strong>Rozepsaná zkouška ze starší verze učiva.</strong> Výsledky nelze pokládat za ověření aktuální legislativy.</aside>':'')+'<section><div class="row"><span class="eyebrow">ZKOUŠKA NANEČISTO</span><strong id="exClock" class="exam-clock" role="timer"></strong></div><p><small>Vyplněno '+count+' / 30 · označeno '+d.flags.filter(Boolean).length+'</small></p><div class="bar"><i style="width:'+100*count/30+'%"></i></div><div class="exam-nav" aria-label="Přehled otázek">'+d.deck.map((_,j)=>'<button id="exN'+j+'" class="'+(d.answers[j]!==null?'answered ':'')+(d.flags[j]?'flagged ':'')+(j===i?'current':'')+'" aria-label="Otázka '+(j+1)+(d.answers[j]!==null?', vyplněna':', nevyplněna')+(d.flags[j]?', označena':'')+'" '+(j===i?'aria-current="true"':'')+'>'+(j+1)+'<span aria-hidden="true">'+(d.answers[j]!==null?' ✓':'')+(d.flags[j]?' ⚑':'')+'</span>'+'</button>').join('')+'</div><p class="muted"><small>✓ Vyplněno · ⚑ Ke kontrole</small></p><div class="row"><small>'+(i<20?'Obecná část':'Oborová část')+'</small><small>Otázka '+(i+1)+' / 30</small></div><h2>'+esc(c.q)+(/[?…:.!]$/.test(c.q)?'':'…')+'</h2><div class="answers exam-options">'+c.choices.map((a,j)=>'<button id="exA'+j+'" class="'+(d.answers[i]===j?'selected':'')+'" aria-pressed="'+(d.answers[i]===j)+'"><strong>'+String.fromCharCode(65+j)+'. </strong>'+esc(a)+'</button>').join('')+'</div><div class="row"><button id="exPrev" '+(i===0?'disabled':'')+'>← Předchozí</button><button id="exFlag" class="subtle">'+(d.flags[i]?'Zrušit označení':'⚑ Označit ke kontrole')+'</button><button id="exNext" class="primary" '+(i===29?'disabled':'')+'>Další →</button></div><button id="exClear" class="subtle" '+(d.answers[i]===null?'disabled':'')+'>Zrušit odpověď</button><button id="exSubmit" class="primary">Odevzdat test</button><button id="exAbandon" class="subtle">Ukončit bez hodnocení</button></section>',{preserveScroll});
 let change=fn=>{if(Date.now()>=d.deadline)return exFinish('timeout');fn();exStore();exRender(true)};
 for(let j=0;j<30;j++)$('exN'+j).onclick=()=>change(()=>d.pos=j);
 for(let j=0;j<3;j++)$('exA'+j).onclick=()=>change(()=>d.answers[i]=j);
 $('exPrev').onclick=()=>{if(i>0)change(()=>d.pos--)};
 $('exNext').onclick=()=>{if(i<29)change(()=>d.pos++)};
 $('exFlag').onclick=()=>change(()=>d.flags[i]=!d.flags[i]);
 $('exClear').onclick=()=>change(()=>d.answers[i]=null);
 $('exSubmit').onclick=()=>{if(Date.now()>=d.deadline)return exFinish('timeout');if(confirm('Odevzdat zkoušku? Nezodpovězených: '+(30-count)+'. Po odevzdání již odpovědi nezměníš.'))exFinish('submit')};
 $('exAbandon').onclick=()=>{if(Date.now()>=d.deadline)return exFinish('timeout');if(confirm('Ukončit zkoušku bez uložení výsledku?')){exActive=null;safeWrite(EX_KEY,'null');exSetup()}};
 let tick=()=>{let sec=Math.max(0,Math.ceil((d.deadline-Date.now())/1000));if(!sec)return exFinish('timeout');let e=$('exClock');if(e)e.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
 timer=setInterval(tick,250);tick();
}
function exFinish(reason){
 let d=exActive;if(!d)return;
 exActive=null;clearInterval(timer);
 let correct=d.deck.map((c,i)=>d.answers[i]===c.right),g=correct.slice(0,20).filter(Boolean).length,s=correct.slice(20).filter(Boolean).length,grade=exGrade(g,s),wrong=d.deck.filter((c,i)=>d.answers[i]!==null&&!correct[i]).map(c=>c.id),skipped=d.deck.filter((c,i)=>d.answers[i]===null).map(c=>c.id);
 let h=profile.history.find(h=>h.examId===d.id);
 if(!h){let ad=adState(),now=Date.now();d.deck.forEach((c,i)=>{if(d.answers[i]!==null&&exCurrent(c))adApply(ad,c.id,correct[i],now)});h={score:Math.round((g+s)/30*10000)/100,date:new Date(now).toISOString(),ids:d.deck.map(c=>c.id),wrong,skipped,revision:2,contentRevision:exLegacy(d)?null:profile.currentContentRevision||null,examId:d.id,exam:{g,s,reason,sourceEdition:d.edition||'legacy',poolMode:d.poolMode||'legacy',elapsed:Math.min(EX_MS,Math.max(0,now-d.start))}};profile.history.push(h);save()}
 safeWrite(EX_KEY,'null');
 let label=x=>['Nevyhověl','Doplňující otázky','Vyhověl'][x],miss=d.deck.filter((c,i)=>!correct[i]),review=miss.filter(exCurrent).map(c=>bank.find(x=>x.id===c.id)).filter(Boolean);
 view('<div class="pagehead"><span class="eyebrow">VÝSLEDEK SIMULACE</span><h2 class="exam-result grade-'+grade.overall+'">'+grade.label+'</h2><p>'+(exLegacy(d)?'Tento výsledek vychází ze staršího nebo nyní vyřazeného zadání. Změněné otázky se nezapočítaly do cíleného opakování. ':'')+(reason==='timeout'?'Čas vypršel · automaticky odevzdáno.':'Test odevzdán.')+' Nejde o rozhodnutí skutečné zkušební komise.</p></div><section><div class="statgrid"><div><div class="metric">'+g+' / 20</div><small>Obecná · '+label(grade.general)+'</small></div><div><div class="metric">'+s+' / 10</div><small>Oborová · '+label(grade.special)+'</small></div><div><div class="metric">'+formatAcademyScore(h.score)+' %</div><small>Celkem (informativně)</small></div></div><p>'+wrong.length+' chybných · '+skipped.length+' bez odpovědi</p><p>'+(grade.overall===2?'Písemný test by byl zvládnutý; skutečná odborná ústní část ještě následuje.':grade.overall===1?'Následovaly by doplňující ústní otázky z části, která nedosáhla 80 %. Výsledek závisí na komisi.':'Alespoň jedna část dosáhla nejvýše 50 %.')+'</p><button id="exAgain" class="primary">Nová simulace</button><button id="exTrain" '+(!review.length?'disabled':'')+'>Procvičit chyby a vynechané otázky</button></section><section><h3>Rozbor odpovědí</h3>'+d.deck.map((c,i)=>'<details class="source"><summary><strong>'+(i+1)+'. '+(correct[i]?'✓ Správně':d.answers[i]===null?'— Bez odpovědi':'✗ Chybně')+'</strong> · '+esc(c.q)+'</summary><p>Tvá odpověď: '+(d.answers[i]===null?'Nezodpovězeno':esc(c.choices[d.answers[i]]))+'</p><p><strong>Správně:</strong> '+esc(c.choices[c.right])+'</p><small>'+esc(c.src)+'</small>'+(exCurrent(c)?legalNote(c.id)+(!correct[i]?adExplanation(c.id):''):'<p>Historické zadání: uveden je původní uložený klíč. Aktuální výklad a jiné otázky se k němu nepřiřazují.</p>')+'</details>').join('')+'</section>');
 $('exAgain').onclick=exSetup;$('exTrain').onclick=()=>{if(review.length){setNav('Testy');quiz(shuffle(review),false)}};
}

