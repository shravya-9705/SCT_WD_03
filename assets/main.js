/* Shared JS for the multi-page QuizMaster
  - Auth (localStorage)
  - Topic -> quiz.html?topic=xxx
  - Quiz engine (10 randomized questions)
  - Results saved to localStorage for results.html
  - CSV download, retake, home navigation
*/

(() => {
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

  const USER_KEY = 'qm_user_v4';
  const RESULTS_KEY = 'qm_last_results';
  const QUESTION_COUNT = 10;

  /* Utilities */
  function qs(sel, root=document) { return root.querySelector(sel); }
  function qsa(sel, root=document) { return [...root.querySelectorAll(sel)]; }
  function param(name){ const u = new URL(location.href); return u.searchParams.get(name); }
  function uuid(){ return Math.random().toString(36).slice(2,9); }
  function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a; }
  function equalSets(a,b){ if(!a&&!b) return true; if(!a||!b) return false; if(a.length!==b.length) return false; const A=[...a].sort(), B=[...b].sort(); return A.every((v,i)=>v===B[i]); }

  /* Auth helpers */
  function currentUser(){ return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
  function saveUser(u){ localStorage.setItem(USER_KEY, JSON.stringify(u)); }
  function renderUserInfoElement(){
    const el = qsa('#userInfo, #topUser')[0];
    if(!el) return;
    const u = currentUser();
    if(u && u.name){
      el.innerHTML = `<span class="muted">${escapeHtml(u.name)}${u.email?(' • '+escapeHtml(u.email)):''}</span> <a class="btn muted" href="index.html" id="logout">Logout</a>`;
      const logout = qs('#logout');
      if(logout) logout.addEventListener('click', (e)=>{ e.preventDefault(); localStorage.removeItem(USER_KEY); location.href='index.html'; });
    } else {
      el.innerHTML = '';
    }
  }

  function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

  /* Page-specific behavior */
  const page = document.body.id;

  if(page === 'page-login'){
    // Login form
    renderUserInfoElement();
    const form = qs('#authForm');
    const nameInput = qs('#name');
    const emailInput = qs('#email');
    const guestBtn = qs('#continueGuest');
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const n = (nameInput.value||'').trim();
      const em = (emailInput.value||'').trim();
      if(!n){ alert('Enter your name'); nameInput.focus(); return; }
      saveUser({ name:n, email: em || '' });
      location.href = 'categories.html';
    });
    guestBtn.addEventListener('click', ()=>{ saveUser({ name:'Guest', email:'' }); location.href = 'categories.html'; });
  }

  if(page === 'page-categories'){
    renderUserInfoElement();
    // nothing else; links lead to quiz page with topic param
  }

  if(page === 'page-quiz'){
    renderUserInfoElement();
    const topic = param('topic') || '';
    if(!topic || !BANK[topic]){
      alert('Topic missing or invalid. Returning to categories.');
      location.href = 'categories.html';
      return;
    }

    // build quiz set
    let bank = [...BANK[topic] || []];
    bank = shuffle(bank).slice(0, Math.min(QUESTION_COUNT, bank.length));
    // assign unique id if not
    bank.forEach((q,i)=> q._uid = q.id || uuid());

    let idx = 0;
    const answers = {}; // uid -> [choiceIdxs]

    // DOM
    const counter = qs('#counter');
    const topicName = qs('#topicName');
    const qText = qs('#questionText');
    const choicesEl = qs('#choices');
    const progress = qs('#progress');
    const prev = qs('#prev');
    const next = qs('#next');
    const clear = qs('#clear');
    const submit = qs('#submit');

    function render(){
      const q = bank[idx];
      counter.textContent = `Q ${idx+1} / ${bank.length}`;
      topicName.textContent = topic.toUpperCase();
      qText.textContent = q.q;
      choicesEl.innerHTML = '';
      const sel = answers[q._uid] || [];

      q.choices.forEach((c,i)=>{
        const label = document.createElement('label');
        label.className = 'choice';
        label.tabIndex = 0;

        const input = document.createElement('input');
        input.type = (q.type==='multi') ? 'checkbox' : 'radio';
        input.name = `q-${q._uid}`;
        input.checked = sel.includes(i);
        input.value = i;

        input.addEventListener('change', (e)=>{
          handleSelect(q._uid, i, q.type==='multi', e.target.checked);
          label.classList.toggle('selected', e.target.checked);
        });

        const span = document.createElement('div'); span.className='label'; span.textContent = c;
        label.appendChild(input); label.appendChild(span);

        // clicking label toggles
        label.addEventListener('click', (ev)=>{
          if(ev.target.tagName.toLowerCase() === 'input') return;
          if(q.type==='multi') input.checked = !input.checked;
          else input.checked = true;
          input.dispatchEvent(new Event('change',{ bubbles:true }));
        });

        choicesEl.appendChild(label);
      });

      prev.disabled = idx === 0;
      next.disabled = idx === bank.length - 1;
      progress.style.width = `${Math.round((idx / bank.length) * 100)}%`;
    }

    function handleSelect(uid, choiceIndex, isMulti, checked){
      const cur = answers[uid] ? [...answers[uid]] : [];
      if(isMulti){
        if(checked && !cur.includes(choiceIndex)) cur.push(choiceIndex);
        if(!checked){ const p = cur.indexOf(choiceIndex); if(p>=0) cur.splice(p,1); }
      } else {
        if(checked) { cur.splice(0,cur.length, choiceIndex); }
      }
      answers[uid] = cur;
    }

    prev.addEventListener('click', ()=>{ if(idx>0){ idx--; render(); }});
    next.addEventListener('click', ()=>{ if(idx < bank.length -1){ idx++; render(); }});
    clear.addEventListener('click', ()=>{ delete answers[bank[idx]._uid]; render(); });

    submit.addEventListener('click', ()=>{
      if(!confirm('Submit quiz and view results?')) return;
      // compute results
      const details = [];
      let score = 0;
      bank.forEach(q=>{
        const usr = answers[q._uid] || [];
        const ok = equalSets(usr, q.correct);
        if(ok) score++;
        details.push({ q, usr, ok });
      });
      const resultObj = { topic, score, total: bank.length, details, timestamp: Date.now() };
      localStorage.setItem(RESULTS_KEY, JSON.stringify(resultObj));
      location.href = 'results.html';
    });

    // initial render
    render();
  }

  if(page === 'page-results'){
    renderUserInfoElement();
    const resRaw = localStorage.getItem(RESULTS_KEY);
    if(!resRaw){
      alert('No results found. Returning home.');
      location.href = 'index.html';
      return;
    }
    const res = JSON.parse(resRaw);
    qs('#resTopic').textContent = res.topic ? res.topic.toUpperCase() : '';
    qs('#scoreLarge').textContent = `${res.score}/${res.total}`;
    const pct = res.total? (res.score / res.total * 100) : 0;
    qs('#percent').textContent = `${pct.toFixed(2)}%`;
    const perf = pct >= 80 ? 'Excellent' : (pct >= 50 ? 'Good' : 'Need Improvement');
    qs('#performance').textContent = perf;
    qs('#performance').style.color = pct >= 80 ? '#2fd08a' : 'var(--maroon-2)';

    const detailsEl = qs('#detailed');
    detailsEl.innerHTML = '';
    res.details.forEach((d,i)=>{
      const div = document.createElement('div');
      div.className = 'detail ' + (d.ok ? 'correct' : 'wrong');
      const qh = document.createElement('div'); qh.innerHTML = `<strong>Question ${i+1}:</strong> ${escapeHtml(d.q.q)}`;
      const your = document.createElement('div'); your.innerHTML = `<strong>Your Answer:</strong> ${d.usr.length ? d.usr.map(ix => escapeHtml(d.q.choices[ix])).join(', ') : '<em>None</em>'}`;
      const corr = document.createElement('div'); corr.innerHTML = `<strong>Correct Answer:</strong> ${d.q.correct.map(ix => escapeHtml(d.q.choices[ix])).join(', ')}`;
      div.appendChild(qh); div.appendChild(your); div.appendChild(corr);
      detailsEl.appendChild(div);
    });

    // download CSV
    qs('#downloadResults').addEventListener('click', ()=>{
      const rows = [['Question','Your Answer(s)','Correct Answer(s)','Result']];
      res.details.forEach(d=>{
        const your = d.usr.length ? d.usr.map(ix => d.q.choices[ix]).join('; ') : '(none)';
        const corr = d.q.correct.map(ix => d.q.choices[ix]).join('; ');
        rows.push([d.q.q, your, corr, d.ok ? 'OK' : 'WRONG']);
      });
      const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type:'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `results-${res.topic}.csv`; a.click(); URL.revokeObjectURL(url);
    });

    qs('#retake').addEventListener('click', ()=> {
      // re-run same topic: go to quiz with same topic
      location.href = `quiz.html?topic=${encodeURIComponent(res.topic)}`;
    });

    qs('#homeBtn').addEventListener('click', ()=> location.href = 'index.html');
  }

  // Render user info on pages where element exists
  renderUserInfoElement();

})();
// small click pulse for neon buttons (adds .clicked briefly)
(function neonClickPulse(){
  document.addEventListener('click', (e)=>{
    const b = e.target.closest?.('.btn.neon');
    if(!b) return;
    b.classList.add('clicked');
    clearTimeout(b.__neonTO);
    b.__neonTO = setTimeout(()=> { b.classList.remove('clicked'); }, 420);
  }, { passive:true });
})();

