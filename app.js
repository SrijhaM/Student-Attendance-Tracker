const app = document.getElementById('app');

// Lightweight canvas particles (non-blocking)
let particlesCanvas = null;
let pCtx = null;
let particles = [];
let particleAnim = null;
let mousePos = { x: -9999, y: -9999 };

function startParticles(){
  if(particlesCanvas) return; // already running
  particlesCanvas = document.createElement('canvas');
  particlesCanvas.id = 'particles-canvas';
  particlesCanvas.style.position = 'fixed';
  particlesCanvas.style.top = '0';
  particlesCanvas.style.left = '0';
  particlesCanvas.style.width = '100%';
  particlesCanvas.style.height = '100%';
  particlesCanvas.style.zIndex = '0';
  particlesCanvas.style.pointerEvents = 'none';
  document.body.appendChild(particlesCanvas);
  pCtx = particlesCanvas.getContext('2d');

  const resize = ()=>{
    particlesCanvas.width = window.innerWidth;
    particlesCanvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  // create subtle particles
  const count = Math.max(36, Math.round((window.innerWidth * window.innerHeight) / 75000));
  particles = [];
  const palette = ['#b91c1c','#d97706','#f59e0b','#16a34a','#0ea5e9','#4c1d95','#be185d','#b45309','#a16207'];
  const hexToRgba = (h,a)=>{
    const hex = h.replace('#','');
    const bigint = parseInt(hex,16);
    const r = (bigint>>16)&255;
    const g = (bigint>>8)&255;
    const b = bigint&255;
    return `rgba(${r},${g},${b},${a})`;
  };
  for(let i=0;i<count;i++){
    const hex = palette[Math.floor(Math.random()*palette.length)];
    particles.push({
      x: Math.random()*particlesCanvas.width,
      y: Math.random()*particlesCanvas.height,
      vx: (Math.random()-0.5)*0.45,
      vy: (Math.random()-0.5)*0.45,
      r: Math.random()*2.6 + 1.0,
      color: hexToRgba(hex, 0.28)
    });
  }

  const onMove = (e)=>{
    mousePos.x = e.clientX;
    mousePos.y = e.clientY;
  };
  const onTouch = (e)=>{
    if(!e.touches || e.touches.length===0) return;
    mousePos.x = e.touches[0].clientX;
    mousePos.y = e.touches[0].clientY;
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('touchmove', onTouch, {passive:true});

  function step(){
    if(!pCtx) return;
    pCtx.clearRect(0,0,particlesCanvas.width,particlesCanvas.height);
    // draw with normal composite for richer (darker) colors
    pCtx.globalCompositeOperation = 'source-over';
    for(const p of particles){
      // repulse when mouse is close
      const dx = p.x - mousePos.x;
      const dy = p.y - mousePos.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      const repulseRadius = 90;
      if(dist < repulseRadius){
        const force = (repulseRadius - dist) / repulseRadius * 0.6;
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        p.vx += nx * force;
        p.vy += ny * force;
      }

      // gentle motion
      p.x += p.vx;
      p.y += p.vy;
      // slow damping
      p.vx *= 0.98; p.vy *= 0.98;

      // wrap edges
      if(p.x < -10) p.x = particlesCanvas.width + 10;
      if(p.x > particlesCanvas.width + 10) p.x = -10;
      if(p.y < -10) p.y = particlesCanvas.height + 10;
      if(p.y > particlesCanvas.height + 10) p.y = -10;

      // draw
      pCtx.beginPath();
      pCtx.fillStyle = p.color || 'rgba(37,99,235,0.12)';
      pCtx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      pCtx.fill();
    }

    // optional faint links between nearby particles (very subtle)
    for(let i=0;i<particles.length;i++){
      for(let j=i+1;j<particles.length;j++){
        const a = particles[i], b = particles[j];
        const dx = a.x-b.x, dy = a.y-b.y;
        const d = Math.sqrt(dx*dx+dy*dy);
        if(d<110){
          pCtx.beginPath();
          pCtx.strokeStyle = `rgba(99,102,241,${(110-d)/110*0.12})`;
          pCtx.lineWidth = 1;
          pCtx.moveTo(a.x,a.y); pCtx.lineTo(b.x,b.y); pCtx.stroke();
        }
      }
    }

    particleAnim = requestAnimationFrame(step);
  }
  particleAnim = requestAnimationFrame(step);

  // store cleanup on element for stop
  particlesCanvas._cleanup = ()=>{
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('touchmove', onTouch);
    window.removeEventListener('resize', resize);
    if(particleAnim) cancelAnimationFrame(particleAnim);
    particleAnim = null;
  };
}

function stopParticles(){
  if(!particlesCanvas) return;
  if(particlesCanvas._cleanup) particlesCanvas._cleanup();
  particlesCanvas.remove();
  particlesCanvas = null;
  pCtx = null;
  particles = [];
  mousePos = { x:-9999, y:-9999 };
}

// Simple client-side router
function router(){
  const hash = location.hash || '#/login';
  if(hash.startsWith('#/dashboard')){
    // stop particles when on dashboard
    stopParticles();
    renderDashboard();
  } else {
    renderLogin();
    // start particles for login (non-blocking)
    startParticles();
  }
}

// --- Login view ---
function renderLogin(){
  app.innerHTML = `
    <header class="site-header">
      <div class="logo">Student Attendance Tracker</div>
      <div class="links"></div>
    </header>

    <section class="site-hero">
      <div class="hero-card">
        <h2 style="margin:0 0 8px 0">Welcome</h2>
        <div class="small">A clean, beginner-friendly attendance tracker. Start by signing in.</div>
      </div>
    </section>

    <div class="centered">
      <div class="login-card">
        <div class="login-content">
          <div class="brand">Sign in</div>
          <div class="muted">Enter your name and password to access the dashboard.</div>
          <form id="loginForm">
            <label for="user">Username</label>
            <input id="user" name="user" type="text" placeholder="teacher@example.com" required />
            <label for="pass">Password</label>
            <input id="pass" name="pass" type="password" placeholder="password" required />
            <button class="btn" type="submit">Sign In</button>
          </form>
          <div class="small" style="margin-top:10px">Demo login — any credentials will work.</div>
        </div>
      </div>
    </div>
  `;

  // login form behavior
  document.getElementById('loginForm').addEventListener('submit', e=>{
    e.preventDefault();
    location.hash = '#/dashboard';
  });
}

// --- Dashboard view ---
let students = loadStudents() || [
  {id:1,name:'Aisha Patel',status:'present'},
  {id:2,name:'Ben Johnson',status:'absent'},
  {id:3,name:'Carla Ruiz',status:'present'},
  {id:4,name:'Daniel Kim',status:'absent'},
  {id:5,name:'Elena Petrova',status:'present'}
];

function loadStudents(){
  try{const raw = localStorage.getItem('students'); return raw?JSON.parse(raw):null}catch(e){return null}
}

function saveStudents(){
  try{localStorage.setItem('students', JSON.stringify(students));}catch(e){}
}

function renderDashboard(){
  app.innerHTML = `
    <div class="dashboard">
      <div class="topbar">
        <div>
          <div class="brand">Attendance Dashboard</div>
          <div class="small">Mark students present or absent — simple and clear</div>
        </div>
        <div class="controls">
          <input id="search" class="search" placeholder="Search students" />
          <button id="logout" class="btn">Logout</button>
        </div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;align-items:center">
        <div class="card" style="flex:1;min-width:220px">
          <div class="small">Date</div>
          <input id="attDate" type="date" style="width:100%;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.04);background:transparent;color:inherit" />
        </div>
        <div class="card" style="min-width:260px">
          <div class="small">Add student</div>
          <div style="display:flex;gap:8px;margin-top:8px"><input id="newName" placeholder="Full name" class="search" /><button id="addStudent" class="btn">Add</button></div>
        </div>
        <div class="card" style="min-width:220px">
          <div class="small">Summary</div>
          <div id="summary" style="margin-top:8px;font-weight:600"></div>
          <div style="margin-top:8px;display:flex;gap:8px"><button id="markAllPresent" class="btn">All Present</button><button id="markAllAbsent" class="btn">All Absent</button></div>
          <div style="margin-top:10px">
            <div class="small">Attendance progress</div>
            <div id="progressBar" style="height:10px;background:rgba(255,255,255,0.04);border-radius:8px;margin-top:6px"><div id="progressFill" style="height:100%;width:0%;background:linear-gradient(90deg,#34d399,#60a5fa);border-radius:8px"></div></div>
          </div>
        </div>
        <div style="flex-basis:100%"></div>
      </div>

      <div class="card">
          <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap">
            <button id="saveSnapshot" class="btn">Save Attendance</button>
            <label for="savedDates" class="small" style="margin-left:6px">Saved snapshots</label>
            <select id="savedDates" style="padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.04);background:transparent;color:inherit"></select>
            <button id="loadSnapshot" class="btn">Load Snapshot</button>
            <button id="deleteSnapshot" class="btn">Delete Snapshot</button>
          </div>
        <table id="studentsTable"><thead><tr><th>Name</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody></tbody></table>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
          <button id="exportCsv" class="btn">Export CSV</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('logout').addEventListener('click', ()=>{ location.hash = '#/login'; });
  document.getElementById('search').addEventListener('input', e=>{ renderTable(e.target.value); });
  document.getElementById('addStudent').addEventListener('click', ()=>{
    const name = document.getElementById('newName').value.trim();
    if(!name) return alert('Enter a student name');
    const id = (students.length?Math.max(...students.map(s=>s.id)):0)+1;
    students.push({id,name,status:'absent'});
    saveStudents();
    document.getElementById('newName').value='';
    renderTable(document.getElementById('search').value);
    updateSummary();
  });
  document.getElementById('markAllPresent').addEventListener('click', ()=>{ students.forEach(s=>s.status='present'); saveStudents(); renderTable(''); updateSummary(); });
  document.getElementById('markAllAbsent').addEventListener('click', ()=>{ students.forEach(s=>s.status='absent'); saveStudents(); renderTable(''); updateSummary(); });
  document.getElementById('exportCsv').addEventListener('click', ()=>{ exportCSV(); });
  document.getElementById('saveSnapshot').addEventListener('click', ()=>{ saveSnapshot(); });
  document.getElementById('loadSnapshot').addEventListener('click', ()=>{ const d = document.getElementById('savedDates').value; if(d) loadSnapshot(d); });
  document.getElementById('deleteSnapshot').addEventListener('click', ()=>{ const d = document.getElementById('savedDates').value; if(d && confirm('Delete saved attendance for '+d+'?')){ deleteSnapshot(d); listSnapshots(); } });
  document.getElementById('attDate').value = new Date().toISOString().slice(0,10);
  renderTable('');
  updateSummary();
  listSnapshots();
}

function renderTable(filter){
  const tbody = document.querySelector('#studentsTable tbody');
  tbody.innerHTML = '';
  const q = (filter||'').toLowerCase();
  const currentDate = document.getElementById('attDate')?.value || new Date().toISOString().slice(0,10);
  students.filter(s=>s.name.toLowerCase().includes(q)).forEach(s=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${s.name}</td>
      <td>${currentDate}</td>
      <td><span class="${s.status==='present'?'present':(s.status==='late'?'late':'absent')}">${s.status.toUpperCase()}</span></td>
      <td style="display:flex;gap:8px;align-items:center">
        <select data-id="${s.id}" class="status-select" style="padding:6px;border-radius:8px;background:transparent;color:inherit;border:1px solid rgba(255,255,255,0.04)">
          <option value="present" ${s.status==='present'?'selected':''}>Present</option>
          <option value="late" ${s.status==='late'?'selected':''}>Late</option>
          <option value="absent" ${s.status==='absent'?'selected':''}>Absent</option>
        </select>
        <button data-id="${s.id}" class="btn del">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.querySelectorAll('.toggle').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const id = Number(e.currentTarget.dataset.id);
      const st = students.find(x=>x.id===id);
      st.status = st.status==='present'?'absent':'present';
      saveStudents();
      renderTable(document.getElementById('search').value);
      updateSummary();
    });
  });
  document.querySelectorAll('.del').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const id = Number(e.currentTarget.dataset.id);
      if(!confirm('Delete this student?')) return;
      students = students.filter(s=>s.id!==id);
      saveStudents();
      renderTable(document.getElementById('search').value);
      updateSummary();
    });
  });

  // status select handlers
  document.querySelectorAll('.status-select').forEach(sel=>{
    sel.addEventListener('change', e=>{
      const id = Number(e.currentTarget.dataset.id);
      const st = students.find(x=>x.id===id);
      if(!st) return;
      st.status = e.currentTarget.value;
      saveStudents();
      updateSummary();
      renderTable(document.getElementById('search').value);
    });
  });
}

// Snapshots saved per date
function snapshotKey(date){ return `attendance_snapshot_${date}`; }
function saveSnapshot(){
  const date = document.getElementById('attDate').value || new Date().toISOString().slice(0,10);
  const data = {date,students:students.map(s=>({id:s.id,name:s.name,status:s.status}))};
  try{ localStorage.setItem(snapshotKey(date), JSON.stringify(data)); alert('Saved attendance for '+date); listSnapshots(); }catch(e){alert('Unable to save');}
}
function loadSnapshot(date){
  try{ const raw = localStorage.getItem(snapshotKey(date)); if(!raw){alert('No snapshot for '+date); return;} const data=JSON.parse(raw); students = data.students; saveStudents(); renderTable(''); updateSummary(); document.getElementById('attDate').value = date; alert('Loaded attendance for '+date); }catch(e){alert('Unable to load');}
}
function deleteSnapshot(date){ try{ localStorage.removeItem(snapshotKey(date)); alert('Deleted snapshot '+date); }catch(e){alert('Unable to delete');} }
function listSnapshots(){ const sel = document.getElementById('savedDates'); sel.innerHTML=''; const keys = Object.keys(localStorage).filter(k=>k.startsWith('attendance_snapshot_')).sort().reverse(); keys.forEach(k=>{ const d=k.replace('attendance_snapshot_',''); const opt = document.createElement('option'); opt.value=d; opt.textContent=d; sel.appendChild(opt); }); if(keys.length===0){ const opt=document.createElement('option'); opt.value=''; opt.textContent='(none)'; sel.appendChild(opt); }}

function updateSummary(){
  const present = students.filter(s=>s.status==='present').length;
  const late = students.filter(s=>s.status==='late').length;
  const absent = students.filter(s=>s.status==='absent').length;
  const el = document.getElementById('summary');
  if(el) el.innerHTML = `<span class="present">${present} Present</span> <span class="late">${late} Late</span> <span class="absent">${absent} Absent</span>`;
  const pct = students.length?Math.round((present+0.5*late)/students.length*100):0; // late counts half for progress
  const pf = document.getElementById('progressFill'); if(pf) pf.style.width = pct+'%';
}

function exportCSV(){
  const rows = [['id','name','status','date']];
  const date = document.getElementById('attDate')?.value || '';
  students.forEach(s=>rows.push([s.id,s.name,s.status,date]));
  const csv = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `attendance_${date||'export'}.csv`; a.click();
  URL.revokeObjectURL(url);
}

window.addEventListener('hashchange', router);
window.addEventListener('load', router);
