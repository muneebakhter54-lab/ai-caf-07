'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PREFIX='caf07bia:';
const store={get(k,d){try{const v=localStorage.getItem(PREFIX+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(PREFIX+k,JSON.stringify(v))}catch(e){}}};
const blank=()=>({mcq:{},wr:{},days:{},read:{},goal:20,exam:'',rapid:0,weekly:{},drill:0,daily:null});
let S=Object.assign(blank(),store.get('state',{}));
const save=()=>store.set('state',S);
const D=DATA, CH=D.ch, TOP=Object.fromEntries(D.topics.map(t=>[t.id,t]));
const MCQ=Object.fromEntries(D.mcq.map(m=>[m.id,m]));
const AREA={1:'A',2:'A',3:'A',4:'A',5:'D',6:'B',7:'B',8:'B',9:'C',10:'C',11:'C'}, WT={A:35,B:25,C:27.5,D:12.5};
const loaded={};
const load=src=>loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete loaded[src];no(new Error(src))};document.head.appendChild(s)}));
const past=()=>load('data/past.js');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()), addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const weekId=s=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const rng=seed=>{let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const shuffle=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=n=>Math.round(n*4)/4;
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;$('#toasts').appendChild(e);setTimeout(()=>e.remove(),3200)}
function modal(h){$('#modal>div').innerHTML=h+'<p><button class="btn" data-close>Close (Esc)</button></p>';$('#modal').classList.add('on')}
const closeModal=()=>$('#modal').classList.remove('on');
function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied'),()=>toast('Select the text and copy it manually'))}

/* progress */
function touch(n=1){S.days[today()]=(S.days[today()]||0)+n;save();header()}
function queue(o,ok){const t=today();
  if(!ok){o.box=0;o.due=addDays(t,1)}
  else if(o.due&&o.due<=t){o.box=(o.box||0)+1;if(o.box>=3){delete o.due;delete o.box}else o.due=addDays(t,[1,3,7][o.box])}}
function record(id,ok){const o=S.mcq[id]||(S.mcq[id]={c:0,w:0});ok?o.c++:o.w++;o.ok=ok;queue(o,ok);touch()}
function streak(){let d=today(),n=0,rest={},first=true;if(!S.days[d])d=addDays(d,-1);
  for(;;){if(S.days[d]){n++}else{const w=weekId(d);if(rest[w]||!S.days[addDays(d,-1)])break;rest[w]=1}d=addDays(d,-1)}return n}
const chMcq=c=>D.mcq.filter(m=>m.ch===c);
function mastery(c){const ms=chMcq(c),good=ms.filter(m=>S.mcq[m.id]&&S.mcq[m.id].ok).length;
  const w=Object.values(S.wr).filter(x=>x.ch===c),ws=Math.min(1,w.reduce((a,x)=>a+x.best,0)/3);
  return Math.round(100*(0.6*Math.min(1,good/Math.max(1,ms.length*0.8))+0.25*ws+0.15*(S.read[c]?1:0)))}
function readiness(){const n={};CH.forEach(c=>n[AREA[c.id]]=(n[AREA[c.id]]||0)+1);
  return Math.round(CH.reduce((a,c)=>a+mastery(c.id)*WT[AREA[c.id]]/n[AREA[c.id]],0)/100)}
const nextCh=()=>[...CH].sort((a,b)=>(100-mastery(b.id))*WT[AREA[b.id]]-(100-mastery(a.id))*WT[AREA[a.id]])[0];
const chName=c=>'Ch '+CH[c-1].num+': '+CH[c-1].title;
const dueList=()=>{const t=today();return{m:Object.keys(S.mcq).filter(k=>S.mcq[k].due<=t&&MCQ[k]),w:Object.keys(S.wr).filter(k=>S.wr[k].due<=t)}};
function header(){const e=$('#hstat');if(e)e.textContent=`Streak ${streak()} · Today ${S.days[today()]||0}/${S.goal}`}

/* MCQ card */
const srcPill=m=>m.src==='past'?`<span class="pill g">ICAP ${m.ses} Q1(${m.n})</span>`:'<span class="pill">Tutor-prepared, not ICAP</span>';
function mcqHTML(m,i,mode){const multi=m.a.length>1;
  return `<div class="card mq" data-id="${m.id}"${mode?` data-mode="${mode}"`:''}><div class="row">${i!=null?`<b>${i}.</b>`:''}${srcPill(m)}<span class="pill">${m.marks} mark${m.marks>1?'s':''}</span>${multi?`<span class="pill mid">Select ${m.a.length}</span>`:''}</div><p class="pre">${esc(m.q)}</p>${m.o.map((o,j)=>`<label class="opt"><input type="${multi?'checkbox':'radio'}" name="${m.id}" value="${j}"><span>(${'abcde'[j]}) ${esc(o)}</span></label>`).join('')}<div class="row"><button class="btn pri" data-check>Check answer</button></div><div class="fb"></div></div>`}
function checkMcq(card){if(card.dataset.done)return;const m=MCQ[card.dataset.id],sel=$$('input:checked',card).map(x=>+x.value);
  if(!sel.length){toast('Choose an option first');return}
  const ok=sel.length===m.a.length&&sel.every(x=>m.a.includes(x));card.dataset.done=1;
  $$('.opt',card).forEach((o,j)=>{if(m.a.includes(j))o.classList.add('ok');else if(sel.includes(j))o.classList.add('bad');$('input',o).disabled=true});
  $('[data-check]',card).disabled=true;
  $('.fb',card).innerHTML=`<p><span class="pill ${ok?'ok':'bad'}">${ok?'Correct':'Not correct'}</span> Answer: ${m.a.map(x=>'('+'abcde'[x]+')').join(' ')}</p>${m.why?`<p class="mute"><b>Why (tutor):</b> ${esc(m.why)}</p>`:''}`;
  record(m.id,ok);card.dispatchEvent(new CustomEvent('answered',{bubbles:true,detail:ok}))}
function pager(box,list,per=10){let p=0;const draw=()=>{const n=Math.max(1,Math.ceil(list.length/per));
    box.innerHTML=list.length?list.slice(p*per,p*per+per).map((m,i)=>mcqHTML(m,p*per+i+1)).join('')+`<div class="row pg"><button class="btn" data-p="-1" ${p?'':'disabled'}>Previous</button><span class="mute">Page ${p+1} of ${n}</span><button class="btn" data-p="1" data-next ${p<n-1?'':'disabled'}>Next</button></div>`:'<p class="mute">No questions here.</p>';
    $$('[data-p]',box).forEach(b=>b.onclick=()=>{p+=+b.dataset.p;draw();box.scrollIntoView()})};draw()}

/* grader */
const STOP=new Set('a an the and or of to in on for is are was were be been being with as by at from that this these those it its their there they them which will would can could may might should also such has have had not no than then into over under more most other any all each some if so but about between through during because company business'.split(' '));
const SYN={enterprise:'firm',organisation:'firm',organization:'firm',entity:'firm',buyers:'customer',consumers:'customer',consumer:'customer',clients:'customer',vendors:'supplier',expenses:'cost',expense:'cost',revenue:'sale',revenues:'sale',loan:'debt',borrowing:'debt',shares:'equity',legislation:'law',laws:'law',regulations:'law',regulatory:'law',competitors:'rival',competitor:'rival',rivalry:'rival',ethical:'ethic',ethics:'ethic',environmental:'environment',technological:'technology',rupees:'pkr',earnings:'profit',profitability:'profit',staff:'employee',workers:'employee'};
const stem=w=>{w=SYN[w]||w;if(w.length>4)w=w.replace(/(ational|ation|ments|ment|ings|ing|ies|ed|ly|es|s)$/,'');return SYN[w]||w.slice(0,7)};
const words=s=>new Set((s.toLowerCase().match(/[a-z]{3,}/g)||[]).filter(w=>!STOP.has(w)).map(stem));
const numbers=s=>(s.match(/\d[\d,]*(\.\d+)?/g)||[]).map(x=>parseFloat(x.replace(/,/g,''))).filter(x=>!isNaN(x));
const near=(a,b)=>Math.abs(a-b)<=Math.max(Math.abs(b)*0.002,b<1?0.001:b<100?0.051:0.51);
const hasFig=(ns,v)=>ns.some(n=>near(n,v)||(v>=1000&&near(n*1000,v))||(v>=1e6&&near(n*1e6,v)));
function splitStudent(text,parts){if(parts.length<2)return[text];
  const at=parts.map(p=>{const m=new RegExp('(^|\\n)\\s*(part\\s*)?\\(?'+p.l+'\\)','i').exec(text);return p.l&&m?m.index:-1});
  if(at.some((v,i)=>v<0||(i&&v<=at[i-1])))return parts.map(()=>text);
  at[0]=0;return at.map((v,i)=>text.slice(v,at[i+1]??text.length))}
function gradeTheory(part,text){
  const sents=text.split(/\n+|(?<=[.!?;])\s+/).map(words).filter(s=>s.size);
  const units=sents.concat(sents.slice(1).map((s,i)=>new Set([...s,...sents[i]])));
  const res=part.pts.map(p=>{const w=words(p);let best=0,hit=0;
    for(const u of units){let h=0;w.forEach(x=>{if(u.has(x))h++});const r=h/Math.max(1,w.size);if(r>best){best=r;hit=h}}
    return{p,v:hit>=2&&best>=0.5?1:hit>=2&&best>=0.3?0.5:0}});
  const n=Math.max(1,part.pts.length);
  /* mark per point: the marking key's rate where stated, never so low that a full answer cannot reach full marks */
  const rate=Math.max(part.r&&part.r<=2?part.r:Math.min(1,part.m/Math.max(1,Math.ceil(n*0.5))),part.m/n);
  return{score:Math.min(part.m,res.reduce((a,x)=>a+x.v*rate,0)),res,rate}}
function gradeNumeric(part,text){
  const ns=numbers(text),finals=[...new Set(part.fin.flatMap(f=>f.f))];
  const total=part.steps.reduce((a,s)=>a+s.f.length,0);
  const steps=part.steps.map(s=>({...s,found:s.f.filter(v=>hasFig(ns,v)),missing:s.f.filter(v=>!hasFig(ns,v))}));
  const sf=total?steps.reduce((a,s)=>a+s.found.length,0)/total:0;
  const ff=finals.length?finals.filter(v=>hasFig(ns,v)).length/finals.length:sf;
  const share=total&&finals.length?0.75*sf+0.25*ff:total?sf:ff;
  return{score:part.m*Math.min(1,share/0.9),steps,finals,finalFound:finals.filter(v=>hasFig(ns,v))}}
/* sentences copied straight from the question earn nothing */
const flat=s=>s.toLowerCase().replace(/[^a-z]/g,'');
function uncopied(text,qhtml){const d=document.createElement('div');d.innerHTML=qhtml;const q=flat(d.textContent);
  return text.split(/\n+|(?<=[.!?;])\s+/).filter(s=>{const f=flat(s);return f.length<30||!q.includes(f)}).join('\n')}
function grade(q,text){const bits=splitStudent(text,q.parts),own=splitStudent(uncopied(text,q.q),q.parts);
  const parts=q.parts.map((p,i)=>{const t=bits[i];
    if(p.steps.length||p.fin.some(f=>f.f.length))return{...gradeNumeric(p,t),l:p.l,m:p.m,num:true};
    return{...gradeTheory(p,own[i]),l:p.l,m:p.m,num:false}});
  const score=Math.min(q.marks,fmt(parts.reduce((a,p)=>a+p.score,0)));
  return{score,max:q.marks,pct:score/q.marks,parts}}

/* pages */
const V={};
const tutorCard=()=>`<div class="card tcard"><img src="${PHOTO.round}" alt="Muneeb Akhter" width="84" height="84"><div><span class="pill g">Your tutor</span><h3>Muneeb Akhter</h3><p class="mute">${PROFILE.tagline}</p><a href="#tutor">View profile →</a></div></div>`;
V.home=m=>{const areas=[['A','Managerial Analysis','30–40','40–45'],['B','Risk Management','20–30','45–55'],['C','Financial Analysis','25–30','25–30'],['D','Introduction to Sustainability','10–15','10–15']];
  m.innerHTML=`<div class="hero card"><img src="images/logo.webp" alt="CAF 07 logo" width="150" height="150"><div><h1>CAF 07: Business Insights and Analysis</h1><p>ICAP syllabus, Spring 2027 · Competency: apply business and financial analysis to business problems.</p><div class="row"><a class="btn gold" href="#today">Start today's work</a><a class="btn" href="#learn">Open the handouts</a></div></div></div>${tutorCard()}
  <h2>Weightage</h2><div class="tw"><table><tr><th>Ref</th><th>Area</th><th>Weightage</th><th>Teaching hours</th></tr>${areas.map(a=>`<tr>${a.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}<tr><td></td><td><b>Total</b></td><td><b>100</b></td><td><b>120–145</b></td></tr></table></div>
  <h2>Paper pattern</h2><div class="callout tip"><p>Read from the Spring 2026 and Autumn 2026 papers and marking keys. It is not stated in the syllabus, so confirm it before your exam.</p><p>100 marks, 3 hours plus 15 minutes reading time. Question 1 is MCQs (10 marks); the remaining questions are written and calculation questions.</p></div>
  <h2>Roadmap</h2>${areas.map(a=>`<h3>${a[0]}. ${a[1]} <span class="pill g">${a[2]} marks</span></h3><div class="grid g3">${D.topics.filter(t=>t.id.startsWith(a[0])).map(t=>`<div class="card"><span class="pill">${t.id}</span><h4>${esc(t.name)}</h4><p class="mute">${chName(t.ch)}</p><div class="row"><a class="btn" href="#learn/${t.ch}">Handout</a><a class="btn" href="#bank/${t.ch}">Questions</a></div></div>`).join('')}</div>`).join('')}`};
V.learn=async(m,a)=>{const c=CH[(+a||1)-1]||CH[0];
  m.innerHTML=`<div class="learn"><aside class="side card">${CH.map(x=>`<a class="it${x.id===c.id?' on':''}" href="#learn/${x.id}"><span class="tick">${S.read[x.id]?'✓':''}</span><span>${x.title}<span class="mute">Chapter ${x.num}</span></span></a>`).join('')}</aside><div><div class="card"><div class="ch-title">Chapter ${c.num}: ${c.title}</div><label class="f">Jump to section</label><select id="jump"><option value="">Choose…</option>${c.heads.map(h=>`<option value="${h[0]}">${h[2]>1?'– ':''}${esc(h[1].replace(/&amp;/g,'&'))}</option>`).join('')}</select></div><article id="reader" class="card">Loading…</article><div class="row"><button class="btn pri" id="rd">${S.read[c.id]?'Marked as read ✓':'Mark chapter as read'}</button><a class="btn" href="#revise/${c.id}">Summary and flashcards</a><a class="btn" href="#bank/${c.id}">Questions</a>${c.id<CH.length?`<a class="btn" data-next href="#learn/${c.id+1}">Next chapter</a>`:''}</div></div></div>`;
  $('#jump').onchange=e=>{const t=document.getElementById(e.target.value);if(t)t.scrollIntoView()};
  $('#rd').onclick=()=>{S.read[c.id]=!S.read[c.id];if(S.read[c.id])touch();save();route()};
  try{await load(`data/ch${c.id}.js`);const r=$('#reader');if(r&&location.hash.slice(1).split('/')[0]==='learn')r.innerHTML=HO[c.id]}catch(e){$('#reader').textContent='This chapter could not be loaded. Check your connection and reload.'}};
const chSelect=(cur,all)=>`<select id="chs">${all?'<option value="0">All chapters</option>':''}${CH.map(c=>`<option value="${c.id}"${c.id===cur?' selected':''}>${chName(c.id)}</option>`).join('')}</select>`;
const qLabel=p=>p.kind==='past'?`<span class="pill g">ICAP ${p.ses} Q${p.n}</span>`:`<span class="pill">Tutor-prepared ${p.ses}, not ICAP</span>`;
const qRow=p=>{const w=S.wr[p.id];return `<div class="card qr"><div class="row">${qLabel(p)}<span class="pill">${p.marks} marks</span>${p.pr!=null?`<span class="pill ${p.pr>=60?'ok':p.pr>=35?'mid':'bad'}">${p.pr}% passed</span>`:''}${w?`<span class="pill ok">Your best ${Math.round(w.best*100)}%</span>`:''}</div><h4>${esc(p.title)}</h4><div class="row">${p.kind==='past'?`<a class="btn" href="#past/${p.id}">Read with answer</a>`:''}<a class="btn pri" href="#practice/${p.id}">Attempt</a></div></div>`};
V.bank=async(m,a)=>{const c=+a||1;await past();const ms=chMcq(c),qs=PAST.filter(p=>p.ch===c);
  m.innerHTML=`<h1>Question Bank</h1>${chSelect(c)}<h2>All MCQs of this chapter (${ms.length})</h2><div class="row"><button class="pill on" data-f="">All</button><button class="pill" data-f="past">ICAP past</button><button class="pill" data-f="tutor">Tutor-prepared</button></div><div id="list"></div><h2>Written questions (${qs.length})</h2>${qs.length?`<div class="grid g2">${qs.map(qRow).join('')}</div>`:'<p class="mute">No written question from the past papers falls in this chapter.</p>'}`;
  pager($('#list'),ms);$$('[data-f]').forEach(b=>b.onclick=()=>{$$('[data-f]').forEach(x=>x.classList.toggle('on',x===b));pager($('#list'),ms.filter(q=>!b.dataset.f||q.src===b.dataset.f))});
  $('#chs').onchange=e=>location.hash='bank/'+e.target.value};
const tabs=(box,list)=>{box.innerHTML=`<div class="row">${list.map((t,i)=>`<button class="pill" data-t="${i}">${t[0]}</button>`).join('')}</div><div class="card tabbody"></div>`;
  const show=i=>{$$('[data-t]',box).forEach(b=>b.classList.toggle('on',+b.dataset.t===i));$('.tabbody',box).innerHTML=list[i][1]};$$('[data-t]',box).forEach(b=>b.onclick=()=>show(+b.dataset.t));show(0)};
const note='<p class="mute">Text taken from the compilation PDF. Tables are shown line by line and columns may not align; check figures against the original paper.</p>';
const keyHTML=p=>p.key?`<p class="mute">ICAP summary of marking key.</p><pre class="key">${esc(p.key)}</pre>`:'<p class="mute">No ICAP marking key: this is a tutor-prepared question.</p>';
V.past=async(m,a)=>{await past();
  if(a!==undefined&&a!==''&&PAST[+a]){const p=PAST[+a];
    m.innerHTML=`<p><a href="#past">← All past papers</a></p><div class="row">${qLabel(p)}<span class="pill">${p.marks} marks</span>${p.pr!=null?`<span class="pill">${p.pr}% passed this question · paper ${p.paper}%</span>`:''}</div><h2>${esc(p.title)}</h2><div class="card qt">${note}${p.q}</div><div class="row"><a class="btn pri" href="#practice/${p.id}">Attempt in Practice Studio</a></div><h3>After you have tried it</h3><div id="tb"></div>`;
    const t=[['Hidden','<p class="mute">Choose a tab to reveal it.</p>']];if(p.sol)t.push(['Step-by-step (tutor)','<p class="pill">Tutor-prepared, not ICAP</p>'+p.sol]);
    t.push(['ICAP suggested answer',note+'<div class="qt">'+p.a+'</div>'],['Marking key',keyHTML(p)],['Examiners’ comments',p.ex?'<div class="qt">'+p.ex+'</div>':'<p class="mute">None found for this question.</p>']);tabs($('#tb'),t);return}
  const ses=[...new Set(PAST.filter(p=>p.kind==='past').map(p=>p.ses))].sort((x,y)=>y.slice(4)-x.slice(4)||(x<y?-1:1));
  const cur=ses.includes(decodeURIComponent(a||''))?decodeURIComponent(a):ses[0];
  const qs=PAST.filter(p=>p.ses===cur).sort((x,y)=>x.n-y.n),ms=D.mcq.filter(q=>q.ses===cur);
  const rom=['i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv','xv','xvi'];ms.sort((x,y)=>rom.indexOf(x.n)-rom.indexOf(y.n));
  m.innerHTML=`<h1>Past Papers</h1><p class="mute">Autumn 2022 to Autumn 2026. ${cur.endsWith('2026')?'':'Sessions before 2026 were set for the older paper, Managerial and Financial Analysis. '}Only questions and MCQs that are in the topic-wise compilation appear here, so a session may not be complete.</p><div class="row">${ses.map(s=>`<a class="pill${s===cur?' on':''}" href="#past/${encodeURIComponent(s)}">${s}</a>`).join('')}</div><h2>${cur}: written questions</h2><div class="grid g2">${qs.map(qRow).join('')}</div><h2>${cur}: MCQs (${ms.length})</h2><div id="list"></div>`;pager($('#list'),ms)};
const OCR_PROMPT='Transcribe this scanned handwritten exam answer exactly as written. Do not correct spelling, grammar, figures or calculations. Do not add, remove, improve or summarise anything. Keep the question part letters, line breaks and workings. Write [unclear] where you cannot read a word or figure.';
const guide=()=>`<details class="card"><summary><b>Wrote on paper? Bring it in this way</b></summary><ol><li>Write your answer on paper, as in the exam.</li><li>Scan it with CamScanner and save it as a PDF.</li><li>Give the PDF to an AI assistant with the prompt below.</li><li>Paste the text into the box and press Check.</li></ol><pre class="key">${OCR_PROMPT}</pre><button class="btn" id="cp">Copy prompt</button></details>`;
function resultHTML(q,r){const pct=Math.round(r.pct*100);
  const part=p=>`<div class="card"><h4>${p.l?'Part ('+p.l+')':'Answer'}: ${fmt(p.score)} / ${p.m}</h4>${p.num?`${p.steps.map((s,i)=>`<div class="hl ${!s.missing.length?'hl-g':s.found.length?'hl-p':'hl-c'}"><b>Step ${i+1}. ${esc(s.t)}</b><br><span class="mute">Found: ${s.found.map(x=>x.toLocaleString()).join(', ')||'none'}${s.missing.length?' · Missing: '+s.missing.map(x=>x.toLocaleString()).join(', '):''}</span></div>`).join('')}${p.finals.length?`<p><b>Final figures:</b> ${p.finals.map(v=>`<span class="pill ${p.finalFound.includes(v)?'ok':'bad'}">${v.toLocaleString()}</span>`).join(' ')}</p>`:''}`
    :`${p.res.length?'':'<p class="mute">No marking points could be read for this part; compare with the suggested answer.</p>'}${p.res.map(x=>`<div class="hl ${x.v===1?'hl-g':x.v?'hl-p':'hl-m'}"><b>${x.v===1?'Covered':x.v?'Partly':'Missed'}:</b> ${esc(x.p)}</div>`).join('')}`}</div>`;
  return `<div class="card"><div class="score">${r.score} / ${r.max}</div><div class="prog"><i style="width:${pct}%"></i></div><p class="mute"><b>Automatic estimate, not ICAP marking.</b> Written points are matched by wording and calculations by figures, so a correct answer worded differently can score low and a list of figures can score high.</p></div>${r.parts.map(part).join('')}
  ${q.ex?`<div class="callout warn"><p>Examiner warnings (ICAP comments)</p><div class="qt">${q.ex}</div></div>`:''}
  ${q.kind==='past'?`<details class="card"><summary><b>Marking key</b></summary>${keyHTML(q)}</details><details class="card"><summary><b>ICAP suggested answer</b></summary>${note}<div class="qt">${q.a}</div></details>`:`<details class="card"><summary><b>Tutor's solution (not ICAP)</b></summary>${q.a}</details>`}
  ${q.kind==='past'&&q.sol?`<details class="card"><summary><b>Step-by-step solution (tutor)</b></summary>${q.sol}</details>`:''}`}
V.practice=async(m,a)=>{await past();const p=PAST[+a]&&a!==''&&a!==undefined?PAST[+a]:PAST[0];const w=S.wr[p.id]||{};
  m.innerHTML=`<h1>Practice Studio</h1><label class="f">Question</label><select id="qs">${CH.map(c=>{const l=PAST.filter(q=>q.ch===c.id);return l.length?`<optgroup label="${chName(c.id)}">${l.map(q=>`<option value="${q.id}"${q.id===p.id?' selected':''}>${q.kind==='past'?q.ses+' Q'+q.n:'Tutor '+q.ses} (${q.marks}) ${esc(q.title)}</option>`).join('')}</optgroup>`:''}).join('')}</select>
  <div class="split"><div class="card qt"><div class="row">${qLabel(p)}<span class="pill">${p.marks} marks</span></div>${p.kind==='past'?note:''}${p.q}</div><div>${guide()}<textarea id="ans" class="ans" rows="16" placeholder="Write or paste your answer. Label parts (a), (b) on their own lines.">${esc(w.text||'')}</textarea><div class="row"><button class="btn pri" id="go">Check (Ctrl+Enter)</button><button class="btn" id="clr">Clear</button><a class="btn" data-next href="#practice/${(p.id+1)%PAST.length}">Next question (Alt+→)</a></div></div></div><div id="res"></div>`;
  $('#qs').onchange=e=>location.hash='practice/'+e.target.value;$('#cp').onclick=()=>copy(OCR_PROMPT);
  $('#clr').onclick=()=>{$('#ans').value='';$('#res').innerHTML=''};
  $('#go').onclick=()=>{const t=$('#ans').value.trim();if(!t){$('#res').innerHTML=resultHTML(p,grade(p,''));return}
    const r=grade(p,t),o=S.wr[p.id]||(S.wr[p.id]={best:0});o.best=Math.max(o.best,r.pct);o.last=r.pct;o.ch=p.ch;o.text=t.slice(0,12000);queue(o,r.pct>=0.5);touch(Math.max(1,Math.round(p.marks/3)));
    $('#res').innerHTML=resultHTML(p,r);$('#res').scrollIntoView()}};
const sumHTML=b=>b.t==='tip'?`<div class="callout tip"><p>Exam tip</p>${esc(b.h)}</div>`:`<div class="card sum"><h3>${esc(b.h)}</h3>${b.t==='flow'?`<div class="flow">${b.i.map(x=>`<span>${esc(x)}</span>`).join('<i>↓</i>')}</div>`:b.t==='grid'?`<div class="grid g4">${b.i.map(([h,x])=>`<div class="box"><b>${esc(h)}</b>${esc(x)}</div>`).join('')}</div>`:b.t==='formula'?b.i.map(x=>`<div class="fx">${esc(x)}</div>`).join(''):`<div class="tw"><table><tr>${b.head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${b.i.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`}</div>`;
V.revise=(m,a)=>{const c=CH[(+a||1)-1]||CH[0];let i=0,deck=c.cards;
  m.innerHTML=`<h1>Revision</h1>${chSelect(c.id)}<h2>Flashcards <span class="pill">AI-written from the handout topics</span></h2><div class="flip" id="fl" tabindex="0"></div><div class="row"><button class="btn" id="pv">Previous</button><button class="btn" data-next id="nx">Next (Alt+→)</button><button class="btn" id="sh">Shuffle</button><span class="mute" id="cn"></span></div><h2>Chapter summary</h2>${c.sum.map(sumHTML).join('')}`;
  const draw=()=>{const [f,b]=deck[i];$('#fl').classList.remove('f');$('#fl').innerHTML=`<div><div class="face"><h3>${esc(f)}</h3><p class="mute">Tap to see the answer</p></div><div class="face b"><p>${esc(b)}</p></div></div>`;$('#cn').textContent=`${i+1} of ${deck.length}`};draw();
  $('#fl').onclick=()=>$('#fl').classList.toggle('f');$('#fl').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#fl').click()}};
  $('#nx').onclick=()=>{i=(i+1)%deck.length;draw()};$('#pv').onclick=()=>{i=(i+deck.length-1)%deck.length;draw()};$('#sh').onclick=()=>{deck=shuffle(deck);i=0;draw()};
  $('#chs').onchange=e=>location.hash='revise/'+e.target.value};

/* today */
let timer=null;
function dailySet(){const t=today();if(S.daily&&S.daily.d===t&&S.daily.ids.every(i=>MCQ[i]))return S.daily.ids;
  const wrong=shuffle(Object.keys(S.mcq).filter(k=>MCQ[k]&&(S.mcq[k].due<=t||!S.mcq[k].ok))).slice(0,4);
  const fresh=shuffle(D.mcq.filter(q=>!S.mcq[q.id]),rng(t)).map(q=>q.id);
  const ids=[...new Set([...wrong,...fresh,...shuffle(D.mcq.map(q=>q.id))])].slice(0,10);S.daily={d:t,ids,done:{}};save();return ids}
const weekSet=()=>shuffle(D.mcq,rng('wk'+weekId(today()))).slice(0,15);
function plan(){if(!S.exam)return'<p class="mute">Set your exam date to get a countdown and a weekly plan.</p>';
  const days=Math.round((new Date(S.exam+'T12:00')-new Date(today()+'T12:00'))/864e5);if(days<0)return'<p>That date has passed. Set your next exam date.</p>';
  const weeks=Math.max(1,Math.ceil(days/7)),study=Math.max(1,weeks-Math.min(2,weeks-1));
  const order=[...CH].sort((a,b)=>a.id-b.id),w=order.map(c=>WT[AREA[c.id]]/CH.filter(x=>AREA[x.id]===AREA[c.id]).length),tot=w.reduce((a,b)=>a+b);
  const rows=Array.from({length:study},()=>[]);let acc=0;order.forEach((c,i)=>{rows[Math.min(study-1,Math.floor((acc+w[i]/2)/tot*study))].push(c);acc+=w[i]});
  for(let i=study;i<weeks;i++)rows.push(null);
  return `<div class="score">${days} days</div><p class="mute">${weeks} week${weeks>1?'s':''} left. The plan is rebuilt from today each time.</p><div class="tw"><table><tr><th>Week from</th><th>Study</th></tr>${rows.map((r,i)=>`<tr><td>${addDays(today(),i*7)}</td><td>${r===null?'Full revision: past papers and weak chapters':r.length?r.map(c=>`<a href="#learn/${c.id}">${chName(c.id)}</a>`).join('<br>'):'Continue the previous chapter and practise its questions'}</td></tr>`).join('')}</table></div>`}
function badges(){const n=Object.values(S.days).reduce((a,b)=>a+b,0),ok=Object.values(S.mcq).filter(x=>x.ok).length,w=Object.values(S.wr);
  return [['First step','Answer 1 question',n,1],['Century','100 activity points',n,100],['Sharp','50 MCQs correct',ok,50],['MCQ master','150 MCQs correct',ok,150],['Writer','5 written answers',w.length,5],['Examiner ready','20 written answers',w.length,20],['Week warrior','7-day streak',streak(),7],['Quick fire','15 correct in 60 seconds',S.rapid,15],['Reader','Read all chapters',Object.values(S.read).filter(Boolean).length,11]]}
V.today=m=>{const ids=dailySet(),due=dueList(),r=readiness(),nc=nextCh(),done=S.daily.done,left=ids.filter(i=>!(i in done));
  m.innerHTML=`<h1>Today</h1><div class="hstrip"><div class="hchip"><b>${streak()}</b><span>day streak (1 rest day a week)</span></div><div class="hchip"><b id="gn">${S.days[today()]||0}/${S.goal}</b><span>daily goal</span></div><div class="hchip"><b>${r}%</b><span>readiness score</span></div></div>
  <div class="grid g2"><div class="card"><h3>Next chapter</h3><p>${chName(nc.id)} · mastery ${mastery(nc.id)}%</p><a class="btn pri" href="#learn/${nc.id}">Study it</a></div><div class="card"><h3>Due for revision</h3><p>${due.m.length} MCQs and ${due.w.length} written answers</p><div class="row"><button class="btn pri" id="rv" ${due.m.length?'':'disabled'}>Revise MCQs</button><a class="btn" href="#progress">See queue</a></div></div></div>
  <div class="card"><h3>Daily 10</h3><p class="mute">${10-left.length} of 10 done. New questions mixed with ones you got wrong.</p><div class="row"><button class="btn pri" id="d10">${left.length?'Start':'Done for today ✓'}</button><button class="btn gold" id="rf">60-second rapid fire (best ${S.rapid})</button><button class="btn" id="wk">Weekly challenge</button></div></div><div id="play"></div>
  <div class="card"><h3>Exam countdown and weekly plan</h3><label class="f">Exam date</label><input type="date" id="ex" value="${S.exam}"><label class="f">Daily goal (questions)</label><input type="number" id="gl" min="1" max="200" value="${S.goal}">${plan()}</div>
  <h2>Badges</h2><div class="grid g4 badges">${badges().map(([n,d,v,t])=>`<div class="card badge${v>=t?' on':''}" style="margin:0"><b>${n}</b><span class="mute">${d}</span><div class="prog"><i style="width:${Math.min(100,v/t*100)}%"></i></div></div>`).join('')}</div>`;
  const play=$('#play');
  $('#ex').onchange=e=>{S.exam=e.target.value;save();route()};$('#gl').onchange=e=>{S.goal=Math.max(1,+e.target.value||20);save();header();route()};
  $('#d10').onclick=()=>{if(!left.length)return toast('Come back tomorrow for a new set');play.innerHTML=left.map((i,k)=>mcqHTML(MCQ[i],k+1,'daily')).join('');play.onanswered=null;play.scrollIntoView()};
  play.addEventListener('answered',e=>{const c=e.target;if(c.dataset.mode==='daily'){S.daily.done[c.dataset.id]=e.detail;save()}});
  $('#rv').onclick=()=>{clearInterval(timer);play.innerHTML='<div id="list"></div>';pager($('#list'),due.m.map(i=>MCQ[i]));play.scrollIntoView()};
  $('#rf').onclick=()=>{clearInterval(timer);let sec=60,score=0;const pool=shuffle(D.mcq.filter(q=>q.a.length===1&&q.q.length<260));let k=0;
    play.innerHTML='<div class="card"><div class="row"><span class="score" id="tm">60</span><span id="sc">Score 0</span></div><div id="rq"></div></div>';
    const next=()=>{const q=pool[k++%pool.length];$('#rq').innerHTML=`<p>${esc(q.q)}</p>${q.o.map((o,j)=>`<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}`;
      $$('#rq .opt').forEach(b=>b.onclick=()=>{const ok=q.a[0]===+b.dataset.j;record(q.id,ok);if(ok)score++;$('#sc').textContent='Score '+score;b.classList.add(ok?'ok':'bad');$$('#rq .opt').forEach(x=>{x.disabled=true;if(+x.dataset.j===q.a[0])x.classList.add('ok')});setTimeout(()=>{if(sec>0&&$('#rq'))next()},ok?250:900)})};
    next();play.scrollIntoView();timer=setInterval(()=>{if(!$('#tm'))return clearInterval(timer);$('#tm').textContent=--sec;if(sec<=0){clearInterval(timer);S.rapid=Math.max(S.rapid,score);save();$('#rq').innerHTML=`<h3>Time. You scored ${score}.</h3>`}},1000)};
  $('#wk').onclick=()=>{clearInterval(timer);const set=weekSet(),w=weekId(today());const res={};
    play.innerHTML=`<div class="card"><h3>Weekly challenge: week of ${w}</h3><p class="mute">15 questions, the same for every student this week. Finish, then send your score to your tutor.</p><p id="ws"></p></div>`+set.map((q,i)=>mcqHTML(q,i+1,'week')).join('');
    play.addEventListener('answered',e=>{if(e.target.dataset.mode!=='week')return;res[e.target.dataset.id]=e.detail;const n=Object.keys(res).length,s=Object.values(res).filter(Boolean).length;
      if(n===15){S.weekly[w]=s;save();$('#ws').innerHTML=`<span class="score">${s}/15</span> <a class="btn gold" target="_blank" rel="noopener" href="https://wa.me/923123736336?text=${encodeURIComponent(`CAF 07 weekly challenge (week of ${w}): I scored ${s}/15.`)}">Send on WhatsApp</a>`;$('#ws').scrollIntoView()}else $('#ws').textContent=n+' of 15 answered'});play.scrollIntoView()}};

/* coach */
V.coach=async(m,a)=>{await past();const list=PAST.filter(p=>p.ex);const p=list.find(x=>x.id===+a&&a!=='')||list[0];
  const all=PAST.flatMap(x=>x.exb.map(c=>({c,x})));
  m.innerHTML=`<h1>Coach</h1><h2>Weak answer beside full-mark answer</h2><select id="cq">${list.map(x=>`<option value="${x.id}"${x===p?' selected':''}>${x.ses} Q${x.n}: ${esc(x.title)}</option>`).join('')}</select><p class="mute">The weak side is the examiners' own account of weak answers, plus your last attempt. The full-mark side is ICAP's suggested answer.</p>
  <details class="card"><summary><b>Show the question</b></summary><div class="qt">${p.q}</div></details><div class="split"><div class="card weak"><h3>What lost marks</h3><div class="qt">${p.ex}</div>${S.wr[p.id]?`<h3>Your last answer (${Math.round(S.wr[p.id].last*100)}%)</h3><pre class="key">${esc(S.wr[p.id].text)}</pre>`:`<p><a href="#practice/${p.id}">Attempt it to see your answer here</a></p>`}</div><div class="card full"><h3>ICAP suggested answer</h3><div class="qt">${p.a}</div></div></div>
  <h2>“Examiner says” drill</h2><p class="mute">Read a real examiner comment, say how you would avoid that mistake, then check. Cleared: ${S.drill}</p><div id="drill"></div>`;
  $('#cq').onchange=e=>location.hash='coach/'+e.target.value;
  const next=()=>{const d=all[Math.floor(Math.random()*all.length)];
    $('#drill').innerHTML=`<div class="card"><div class="row">${qLabel(d.x)}<span class="pill">${esc(d.x.title)}</span></div><p><b>Examiner says:</b> ${esc(d.c)}</p><textarea class="ans" rows="3" placeholder="How would you avoid this?"></textarea><div class="row"><button class="btn pri" id="rev">Show question and answer</button><button class="btn" id="nd" data-next>Next comment</button></div><div id="dr" hidden><h4>Question</h4><div class="qt">${d.x.q}</div><h4>ICAP suggested answer</h4><div class="qt">${d.x.a}</div><button class="btn gold" id="got">I would avoid this now</button></div></div>`;
    $('#rev').onclick=()=>$('#dr').hidden=false;$('#nd').onclick=next;$('#got').onclick=()=>{S.drill++;touch();next()}};next()};

/* progress */
V.progress=async m=>{await past();const due=Object.entries(S.mcq).filter(([k,v])=>v.due&&MCQ[k]).map(([k,v])=>({t:MCQ[k].q,d:v.due,h:'#bank/'+MCQ[k].ch}))
   .concat(Object.entries(S.wr).filter(([k,v])=>v.due&&PAST[k]).map(([k,v])=>({t:PAST[k].title,d:v.due,h:'#practice/'+k}))).sort((a,b)=>a.d<b.d?-1:1);
  m.innerHTML=`<h1>Progress</h1><div class="card"><h3>Readiness ${readiness()}%</h3><div class="prog"><i style="width:${readiness()}%"></i></div><p class="mute">Weighted by syllabus weightage. Each chapter: MCQs 60%, written answers 25%, reading 15%. It is a study guide, not a predicted mark.</p></div>
  <h2>Chapter mastery</h2><div class="card">${CH.map(c=>`<p><a href="#learn/${c.id}">${chName(c.id)}</a> <b>${mastery(c.id)}%</b></p><div class="prog"><i style="width:${mastery(c.id)}%"></i></div>`).join('')}</div>
  <h2>Revision queue (${due.length})</h2><div class="card">${due.length?due.slice(0,40).map(d=>`<p><span class="pill ${d.d<=today()?'bad':''}">${d.d}</span> <a href="${d.h}">${esc(d.t.slice(0,110))}</a></p>`).join(''):'<p class="mute">Nothing queued. Wrong answers come back after 1, 3 and 7 days.</p>'}</div>
  <h2>Google Sheets sync (optional)</h2><div class="card"><p class="mute">Follow the setup guide, then paste your own web app address. Use a private code that only you know.</p><label class="f">Web app URL</label><input id="su" value="${esc(store.get('syncUrl',''))}" placeholder="https://script.google.com/macros/s/…/exec"><label class="f">Your private code</label><input id="sc" value="${esc(store.get('syncCode',''))}"><div class="row"><button class="btn pri" id="push">Save to Sheet</button><button class="btn" id="pull">Restore from Sheet</button></div></div>
  <div class="row"><button class="btn" id="rs">Reset my progress</button></div>`;
  const cfg=()=>{const u=$('#su').value.trim(),c=$('#sc').value.trim();store.set('syncUrl',u);store.set('syncCode',c);if(!/^https:\/\/script\.google\.com\//.test(u)||c.length<4){toast('Enter the web app URL and a code of 4+ characters');return null}return{u,c}};
  $('#push').onclick=async()=>{const k=cfg();if(!k)return;try{const r=await fetch(k.u,{method:'POST',body:JSON.stringify({code:k.c,state:S,readiness:readiness()})});const j=await r.json();toast(j.ok?'Saved':'Not saved: '+j.error)}catch(e){toast('Could not reach the Sheet')}};
  $('#pull').onclick=async()=>{const k=cfg();if(!k)return;try{const j=await(await fetch(k.u+'?code='+encodeURIComponent(k.c))).json();if(!j.ok||!j.state)return toast('Nothing saved under that code');S=Object.assign(blank(),j.state);save();header();route();toast('Restored')}catch(e){toast('Could not reach the Sheet')}};
  $('#rs').onclick=e=>{const b=e.target;if(b.dataset.sure){S=blank();save();header();route();toast('Progress reset')}else{b.dataset.sure=1;b.textContent='Press again to confirm reset'}}};

/* tutor */
const ICON={audit:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11l2 2 4-4"/>',shield:'<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',star:'<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>',doc:'<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/>',check:'<path d="M9 4h6v3H9zM7 5H5v16h14V5h-2"/><path d="m9 14 2 2 4-4"/>'};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
V.tutor=m=>{const P=PROFILE;m.innerHTML=`<section class="tbanner"><img src="${PHOTO.full}" alt="Muneeb Akhter" width="720" height="697"><div><h1>Muneeb Akhter</h1><p class="ttag">${P.tagline}</p><p>${P.intro}</p><div class="row"><a class="btn gold" href="https://wa.me/923123736336" target="_blank" rel="noopener">WhatsApp 0312-3736336</a><a class="btn ghost" href="mailto:Muneebakhter2411@gmail.com">Email</a></div></div></section>
  <div class="grid g4 tstats">${P.stats.map(([n,t,d])=>`<div class="card stat" style="margin:0"><b>${n}</b><strong>${t}</strong><span class="mute">${d}</span></div>`).join('')}</div>
  <h2>Courses taught</h2><div class="grid g3">${P.courses.map(([c,t,q])=>`<div class="card tcourse${c==='CAF-07'?' cur':''}" style="margin:0"><div class="row"><span class="pill g">${c}</span><span class="pill">${q}</span>${c==='CAF-07'?'<span class="pill ok">This course</span>':''}</div><h4>${t}</h4></div>`).join('')}</div>
  <h2>Areas of practice</h2><div class="grid g3">${P.areas.map(([t,i])=>`<div class="card tarea" style="margin:0">${icon(i)}<b>${esc(t)}</b></div>`).join('')}</div>
  <h2>Client engagements</h2><div class="grid g2">${[['Listed companies',P.listed],['Other organisations',P.others]].map(([h,l])=>`<div class="card tclients" style="margin:0"><h3>${h}</h3><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
  <div class="callout tip tphil"><h3>Teaching philosophy</h3><p>${P.philosophy}</p></div><blockquote class="tquote"><p>“${P.quote}”</p><footer>Muneeb Akhter</footer></blockquote>`};

/* routing */
async function route(){clearInterval(timer);closeModal();const [p,a]=location.hash.slice(1).split('/'),fn=V[p]?p:'home';
  $$('nav a').forEach(x=>x.classList.toggle('on',x.dataset.v===fn));const old=$('#main'),m=old.cloneNode(false);old.replaceWith(m);
  const on=$('nav a.on');if(on)on.parentNode.scrollLeft=on.offsetLeft-20;
  window.scrollTo(0,0);try{await V[fn](m,a)}catch(e){console.error(e);m.innerHTML='<div class="card"><p>This page could not load. Check your connection and reload.</p></div>'}header();document.body.dataset.ready=location.hash}
document.addEventListener('click',e=>{const t=e.target;if(t.closest('[data-check]'))checkMcq(t.closest('.mq'));
  if(t.matches('#reader img'))modal(`<img src="${t.getAttribute('src')}" alt="Figure">`);if(t.matches('[data-close]')||t.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();const b=$('#go');if(b)b.click();else{const c=$$('.mq').find(x=>!x.dataset.done&&$('input:checked',x));if(c)checkMcq(c)}}
  if(e.altKey&&e.key==='ArrowRight'){e.preventDefault();const n=$('[data-next]');if(n&&!n.disabled)n.click()}});
$('#dark').onclick=()=>{const d=document.documentElement.classList.toggle('dark');store.set('dark',d)};
addEventListener('hashchange',route);route();
