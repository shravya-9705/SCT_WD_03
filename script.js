/* QuizMaster flow:
 - Hero -> Auth modal -> Topics -> Quiz (10 questions) -> Results
 - Local simple auth (localStorage)
 - CSV download for results
 - Neon button animations, subtle transitions
*/

const BANK = {
  java: [
    { id:'j1', type:'single', q:'Which of the following is not a Java feature?', choices:['Object-oriented','Use of pointers','Portable','Dynamic'], correct:[1] },
    { id:'j2', type:'single', q:'Which keyword is used to inherit a class in Java?', choices:['implement','extends','inherits','uses'], correct:[1] },
    { id:'j3', type:'multi',  q:'Which are primitive types in Java?', choices:['int','String','boolean','ArrayList'], correct:[0,2] },
    { id:'j4', type:'single', q:'Which method starts a thread?', choices:['run()','start()','init()','execute()'], correct:[1] },
    { id:'j5', type:'single', q:'JVM stands for?', choices:['Java Virtual Machine','Java Visual Mode','Just VM','Java Variable Manager'], correct:[0] },
    { id:'j6', type:'single', q:'Which collection allows duplicate elements?', choices:['Set','Map','List','Tree'], correct:[2] },
    { id:'j7', type:'single', q:'Final variable cannot be...', choices:['reassigned','accessed','declared','printed'], correct:[0] },
    { id:'j8', type:'multi',  q:'Which are access modifiers?', choices:['public','private','static','protected'], correct:[0,1,3] },
    { id:'j9', type:'single', q:'Which is not an OOP concept?', choices:['Encapsulation','Polymorphism','Compilation','Inheritance'], correct:[2] },
    { id:'j10',type:'single', q:'Which is used to handle exceptions?', choices:['try-catch','if-else','for-loop','switch'], correct:[0] }
  ],
  css: [
    { id:'c1', type:'single', q:'Which property sets font size?', choices:['font-style','font-weight','font-size','text-size'], correct:[2] },
    { id:'c2', type:'multi',  q:'Which are CSS layout models?', choices:['Flexbox','Grid','SOAP','Block'], correct:[0,1,3] },
    { id:'c3', type:'single', q:'How to center horizontally in flex?', choices:['align-items:center','justify-content:center','display:center','center:both'], correct:[1] },
    { id:'c4', type:'single', q:'What does :hover select?', choices:['element hovered by mouse','active element','first child','last child'], correct:[0] },
    { id:'c5', type:'multi',  q:'Which can animate?', choices:['transform','background-color','border','display'], correct:[0,1,2] }
  ],
  dsa: [
    { id:'d1', type:'single', q:'Big-O of binary search (sorted array)?', choices:['O(n)','O(log n)','O(n log n)','O(1)'], correct:[1] },
    { id:'d2', type:'multi',  q:'Which are stable sorting algorithms?', choices:['Merge Sort','Quick Sort','Bubble Sort','Selection Sort'], correct:[0,2] },
    { id:'d3', type:'single', q:'Stack follows which order?', choices:['FIFO','LIFO','Random','Priority'], correct:[1] },
    { id:'d4', type:'single', q:'Which data structure uses nodes and pointers?', choices:['Array','Linked List','String','Tuple'], correct:[1] }
  ],
  python: [
    { id:'p1', type:'single', q:'Which keyword defines a function?', choices:['func','def','function','lambda'], correct:[1] },
    { id:'p2', type:'multi',  q:'Which are Python data structures?', choices:['list','dict','set','tuple'], correct:[0,1,2,3] },
    { id:'p3', type:'single', q:'How to create a virtual env?', choices:['venv','virtual','envcreate','vcreate'], correct:[0] },
    { id:'p4', type:'single', q:'What is PEP8?', choices:['Style guide','Package manager','Library','Interpreter'], correct:[0] }
  ]
};

/* DOM */
const btnGetStarted = document.getElementById('btnGetStarted');
const btnStartFirst = document.getElementById('btnStartFirst');
const authModal = document.getElementById('authModal');
const authForm = document.getElementById('authForm');
const authName = document.getElementById('authName');
const authEmail = document.getElementById('authEmail');
const btnGuest = document.getElementById('btnGuest');
const btnCloseAuth = document.getElementById('btnCloseAuth');

const topicsScreen = document.getElementById('topicsScreen');
const topicButtons = document.querySelectorAll('.start-topic');

const quizScreen = document.getElementById('quizScreen');
const qCountEl = document.getElementById('qCount');
const qTopicEl = document.getElementById('qTopic');
const qTextEl = document.getElementById('qText');
const choicesEl = document.getElementById('choices');
const progressBar = document.getElementById('progressBar');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const clearBtn = document.getElementById('clearBtn');
const submitBtn = document.getElementById('submitBtn');

const resultsScreen = document.getElementById('resultsScreen');
const resTopicEl = document.getElementById('resTopic');
const scoreLarge = document.getElementById('scoreLarge');
const percentEl = document.getElementById('percent');
const perfEl = document.getElementById('performance');
const detailsEl = document.getElementById('details');
const downloadBtn = document.getElementById('downloadBtn');
const retakeBtn = document.getElementById('retakeBtn');
const homeBtn = document.getElementById('homeBtn');

const topUser = document.getElementById('topUser');

/* state */
const KEY_USER = 'qm_user_v3';
const QUESTION_COUNT = 10;
let user = JSON.parse(localStorage.getItem(KEY_USER) || 'null') || null;
let chosenTopic = null;
let quizList = [];
let idx = 0;
let answers = {}; // qid -> [idxs]
let results = null;

/* helpers */
function hideAllScreens(){
  document.getElementById('heroScreen').style.display = 'none';
  topicsScreen.classList.add('hidden');
  quizScreen.classList.add('hidden');
  resultsScreen.classList.add('hidden');
}
function showHero(){ document.getElementById('heroScreen').style.display = 'block'; topicsScreen.classList.add('hidden'); quizScreen.classList.add('hidden'); resultsScreen.classList.add('hidden'); }
function showTopics(){ document.getElementById('heroScreen').style.display = 'none'; topicsScreen.classList.remove('hidden'); quizScreen.classList.add('hidden'); resultsScreen.classList.add('hidden'); }
function showQuiz(){ document.getElementById('heroScreen').style.display = 'none'; topicsScreen.classList.add('hidden'); quizScreen.classList.remove('hidden'); resultsScreen.classList.add('hidden'); }
function showResults(){ document.getElementById('heroScreen').style.display = 'none'; topicsScreen.classList.add('hidden'); quizScreen.classList.add('hidden'); resultsScreen.classList.remove('hidden'); }

function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a; }
function equalSets(a,b){ if(!a&&!b) return true; if(!a||!b) return false; if(a.length!==b.length) return false; const A=[...a].sort(), B=[...b].sort(); return A.every((v,i)=>v===B[i]); }

/* update top user */
function renderTopUser(){
  if(user && user.name){ topUser.innerHTML = `<span class="muted">${user.name}${user.email?(' • '+user.email):''}</span> <button id="logout" class="btn muted">Logout</button>`; document.getElementById('logout').addEventListener('click', ()=>{ localStorage.removeItem(KEY_USER); user=null; renderTopUser(); showHero(); }); }
  else { topUser.innerHTML = ''; }
}

/* initial render */
renderTopUser();
showHero();

/* CTA bindings */
btnGetStarted.addEventListener('click', ()=> {
  // scroll to callout
  document.querySelector('.callout').scrollIntoView({ behavior:'smooth', block:'center' });
});
btnStartFirst.addEventListener('click', ()=> openAuthModal());

function openAuthModal(){ authModal.classList.remove('hidden'); authName.focus(); }
function closeAuthModal(){ authModal.classList.add('hidden'); }

/* auth */
authForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  const name = (authName.value||'').trim();
  const email = (authEmail.value||'').trim();
  if(!name){ alert('Enter your name'); authName.focus(); return; }
  user = { name, email }; localStorage.setItem(KEY_USER, JSON.stringify(user)); renderTopUser(); closeAuthModal(); showTopics(); window.scrollTo({ top:0, behavior:'smooth' });
});
btnGuest.addEventListener('click', ()=> { user = { name:'Guest' }; localStorage.setItem(KEY_USER, JSON.stringify(user)); renderTopUser(); closeAuthModal(); showTopics(); });
btnCloseAuth.addEventListener('click', ()=> closeAuthModal());

/* topics -> start quiz */
document.querySelectorAll('.start-topic').forEach(btn=>{
  btn.addEventListener('click', (e)=>{
    const t = e.currentTarget.dataset.topic;
    startQuiz(t);
  });
});

function startQuiz(topic){
  chosenTopic = topic;
  const bank = BANK[topic] || [];
  quizList = shuffle([...bank]).slice(0, Math.min(QUESTION_COUNT, bank.length));
  idx = 0; answers = {}; results = null;
  renderQuestion();
  showQuiz();
  window.scrollTo({ top:0, behavior:'smooth' });
}

/* render question */
function renderQuestion(){
  const q = quizList[idx];
  if(!q) return;
  qCountEl = document.getElementById('qCount'); // fallback
  qCountEl.textContent = `Q ${idx+1} / ${quizList.length}`;
  qTopicEl.textContent = chosenTopic ? chosenTopic.toUpperCase() : '';
  qTextEl.textContent = q.q;
  choicesEl.innerHTML = '';
  const selected = answers[q.id] || [];

  q.choices.forEach((ch,i)=>{
    const label = document.createElement('label');
    label.className = 'choice';
    label.tabIndex = 0;

    const input = document.createElement('input');
    input.type = (q.type==='multi') ? 'checkbox' : 'radio';
    input.name = `q-${q.id}`;
    input.checked = selected.includes(i);
    input.value = i;

    input.addEventListener('change', (ev)=>{
      handleSelect(q.id, i, q.type==='multi', ev.target.checked);
      label.classList.toggle('selected', ev.target.checked);
    });

    const span = document.createElement('div'); span.className='label'; span.textContent = ch;

    label.appendChild(input); label.appendChild(span);
    label.addEventListener('click', (ev)=> {
      if(ev.target.tagName === 'INPUT') return;
      if(q.type==='multi') input.checked = !input.checked;
      else input.checked = true;
      input.dispatchEvent(new Event('change',{ bubbles:true }));
    });

    choicesEl.appendChild(label);
  });

  prevBtn.disabled = idx === 0;
  nextBtn.disabled = idx === (quizList.length - 1);
  progressBar.style.width = `${Math.round((idx / quizList.length) * 100)}%`;
}

/* handle choice */
function handleSelect(qid, i, isMulti, checked){
  const cur = answers[qid] ? [...answers[qid]] : [];
  if(isMulti){
    if(checked && !cur.includes(i)) cur.push(i);
    if(!checked){ const p = cur.indexOf(i); if(p>=0) cur.splice(p,1); }
  } else {
    if(checked) { cur.splice(0,cur.length,i); }
  }
  answers[qid] = cur;
}

/* navigation */
prevBtn.addEventListener('click', ()=> { if(idx>0){ idx--; renderQuestion(); }});
nextBtn.addEventListener('click', ()=> { if(idx < quizList.length - 1){ idx++; renderQuestion(); }});
clearBtn.addEventListener('click', ()=> { delete answers[quizList[idx].id]; renderQuestion(); });

/* submit */
submitBtn.addEventListener('click', ()=> {
  if(!confirm('Submit quiz and view results?')) return;
  computeResults();
});

/* compute results */
function computeResults(){
  let score = 0;
  const details = [];
  quizList.forEach(q=>{
    const usr = answers[q.id] || [];
    const ok = equalSets(usr, q.correct);
    if(ok) score++;
    details.push({ q, usr, ok });
  });
  results = { score, total: quizList.length, details };
  showResultsPage();
}

function showResultsPage(){
  if(!results) return;
  resTopicEl.textContent = chosenTopic.toUpperCase();
  scoreLarge.textContent = `${results.score}/${results.total}`;
  const pct = results.total ? (results.score/results.total*100) : 0;
  percentEl.textContent = `${pct.toFixed(2)}%`;
  perfEl.textContent = pct >= 80 ? 'Excellent' : (pct >= 50 ? 'Good' : 'Need Improvement');
  perfEl.style.color = pct >= 80 ? '#2fd08a' : 'var(--maroon-2)';

  detailsEl.innerHTML = '';
  results.details.forEach((d,i)=>{
    const div = document.createElement('div');
    div.className = 'detail ' + (d.ok ? 'correct' : 'wrong');
    const qh = document.createElement('div'); qh.innerHTML = `<strong>Question ${i+1}:</strong> ${d.q.q}`;
    const your = document.createElement('div'); your.innerHTML = `<strong>Your Answer:</strong> ${d.usr.length ? d.usr.map(ix=>d.q.choices[ix]).join(', ') : '<em>None</em>'}`;
    const corr = document.createElement('div'); corr.innerHTML = `<strong>Correct Answer:</strong> ${d.q.correct.map(ix=>d.q.choices[ix]).join(', ')}`;
    div.appendChild(qh); div.appendChild(your); div.appendChild(corr);
    detailsEl.appendChild(div);
  });

  showResults();
  window.scrollTo({ top:0, behavior:'smooth' });
}

/* download CSV */
downloadBtn.addEventListener('click', ()=>{
  if(!results) return;
  const rows = [['Question','Your Answer(s)','Correct Answer(s)','Result']];
  results.details.forEach(d=>{
    const your = d.usr.length ? d.usr.map(ix=>d.q.choices[ix]).join('; ') : '(none)';
    const corr = d.q.correct.map(ix=>d.q.choices[ix]).join('; ');
    rows.push([d.q.q, your, corr, d.ok? 'OK' : 'WRONG']);
  });
  const csv = rows.map(r=> r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type:'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `quiz-${chosenTopic}-results.csv`; a.click(); URL.revokeObjectURL(url);
});

/* retake / home */
retakeBtn.addEventListener('click', ()=> {
  answers = {}; results = null; idx = 0; renderQuestion(); showQuiz();
  window.scrollTo({ top:0, behavior:'smooth' });
});
homeBtn.addEventListener('click', ()=> {
  answers = {}; results = null; idx = 0; quizList = [];
  showTopics(); window.scrollTo({ top:0, behavior:'smooth'} );
});

/* small fix: showTopics on start if logged in */
document.addEventListener('DOMContentLoaded', ()=>{
  if(user) showTopics();
});
