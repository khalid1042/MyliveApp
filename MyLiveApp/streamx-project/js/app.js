/* ======================================================================
   AUTHENTICATION (mock / client-side only — no real backend)
   - Requires a properly formatted email address
   - Requires a password of at least 8 characters
   - "Accounts" are stored in localStorage purely so the demo can
     remember users between visits. This is NOT secure storage and
     should be replaced by real backend auth in production.
   ====================================================================== */
(function () {
  const USERS_KEY = 'streamx_users';
  const SESSION_KEY = 'streamx_session';

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const MIN_PASSWORD_LEN = 8;

  const authScreen = document.getElementById('authScreen');
  const appRoot = document.getElementById('appRoot');

  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const tabLoginBtn = document.getElementById('tabLoginBtn');
  const tabSignupBtn = document.getElementById('tabSignupBtn');

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  function findUser(email) {
    return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  function setError(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg || '';
  }
  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach(el => el.textContent = '');
  }

  function switchAuthTab(tab) {
    const isLogin = tab === 'login';
    tabLoginBtn.classList.toggle('active', isLogin);
    tabSignupBtn.classList.toggle('active', !isLogin);
    loginForm.classList.toggle('active', isLogin);
    signupForm.classList.toggle('active', !isLogin);
    clearErrors(loginForm);
    clearErrors(signupForm);
  }
  tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
  tabSignupBtn.addEventListener('click', () => switchAuthTab('signup'));
  document.querySelectorAll('[data-auth-tab]').forEach(el => {
    el.addEventListener('click', () => switchAuthTab(el.dataset.authTab));
  });

  /* Show / hide password */
  document.querySelectorAll('.toggle-pass').forEach(icon => {
    icon.addEventListener('click', () => {
      const input = document.getElementById(icon.dataset.target);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      icon.classList.toggle('fa-eye', !show);
      icon.classList.toggle('fa-eye-slash', show);
    });
  });

  function unlockApp(user) {
    authScreen.classList.add('hidden');
    appRoot.classList.remove('app-locked');
    const displayName = user.name || user.email.split('@')[0];
    const nameEl = document.getElementById('sidebarUserName');
    const handleEl = document.getElementById('sidebarUserHandle');
    const badge = document.getElementById('sidebarMemberBadge');
    if (nameEl) nameEl.childNodes[0].nodeValue = displayName + ' ';
    if (badge && nameEl && !nameEl.contains(badge)) nameEl.appendChild(badge);
    if (handleEl) handleEl.textContent = '@' + displayName.toLowerCase().replace(/[^a-z0-9]/g, '') || '@' + user.email.split('@')[0];
  }

  function startSession(user, remember) {
    const payload = JSON.stringify({ email: user.email, name: user.name });
    if (remember) {
      localStorage.setItem(SESSION_KEY, payload);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
      localStorage.removeItem(SESSION_KEY);
    }
    unlockApp(user);
  }

  function restoreSession() {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return;
    try {
      const session = JSON.parse(raw);
      const user = findUser(session.email);
      if (user) unlockApp(user);
    } catch (e) { /* ignore corrupt session */ }
  }

  /* ---- Login ---- */
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(loginForm);

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;
    let valid = true;

    if (!email) { setError('loginEmailError', 'Email address is required.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { setError('loginEmailError', 'Enter a valid email address (e.g. you@example.com).'); valid = false; }

    if (!password) { setError('loginPasswordError', 'Password is required.'); valid = false; }
    else if (password.length < MIN_PASSWORD_LEN) { setError('loginPasswordError', `Password must be at least ${MIN_PASSWORD_LEN} characters.`); valid = false; }

    if (!valid) return;

    const user = findUser(email);
    if (!user) { setError('loginFormError', 'No account found with that email. Try signing up instead.'); return; }
    if (user.password !== password) { setError('loginFormError', 'Incorrect password. Please try again.'); return; }

    startSession(user, remember);
    if (typeof showToast === 'function') showToast(`Welcome back, ${user.name || user.email.split('@')[0]}!`, 'success', 'fa-solid fa-circle-check');
  });

  /* ---- Sign up ---- */
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors(signupForm);

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirm = document.getElementById('signupPasswordConfirm').value;
    const agreed = document.getElementById('agreeTerms').checked;
    let valid = true;

    if (!name) { setError('signupNameError', 'Please enter your name.'); valid = false; }

    if (!email) { setError('signupEmailError', 'Email address is required.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { setError('signupEmailError', 'Enter a valid email address (e.g. you@example.com).'); valid = false; }
    else if (findUser(email)) { setError('signupEmailError', 'An account with this email already exists.'); valid = false; }

    if (!password) { setError('signupPasswordError', 'Password is required.'); valid = false; }
    else if (password.length < MIN_PASSWORD_LEN) { setError('signupPasswordError', `Password must be at least ${MIN_PASSWORD_LEN} characters.`); valid = false; }

    if (password && confirm && password !== confirm) { setError('signupPasswordConfirmError', 'Passwords do not match.'); valid = false; }
    else if (!confirm) { setError('signupPasswordConfirmError', 'Please confirm your password.'); valid = false; }

    if (!agreed) { setError('signupTermsError', 'You must agree to the Terms & Privacy Policy to continue.'); valid = false; }

    if (!valid) return;

    const user = { name, email, password };
    const users = getUsers();
    users.push(user);
    saveUsers(users);

    startSession(user, true);
    if (typeof showToast === 'function') showToast(`Account created — welcome, ${name}!`, 'success', 'fa-solid fa-circle-check');
  });

  /* ---- Forgot password (mock) ---- */
  const forgotLink = document.getElementById('forgotPasswordLink');
  if (forgotLink) {
    forgotLink.addEventListener('click', () => {
      const email = document.getElementById('loginEmail').value.trim();
      setError('loginFormError', '');
      if (!email || !EMAIL_RE.test(email)) {
        setError('loginEmailError', 'Enter your email above first, then click "Forgot password?" again.');
        return;
      }
      if (!findUser(email)) {
        setError('loginEmailError', 'No account found with that email.');
        return;
      }
      setError('loginFormError', '');
      if (typeof showToast === 'function') showToast(`Password reset instructions sent to ${email}.`, 'info', 'fa-solid fa-envelope');
      else alert(`Password reset instructions sent to ${email}.`);
    });
  }

  /* ---- Logout ---- */
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      appRoot.classList.add('app-locked');
      authScreen.classList.remove('hidden');
      loginForm.reset();
      signupForm.reset();
      clearErrors(loginForm);
      clearErrors(signupForm);
      switchAuthTab('login');
    });
  }

  restoreSession();
})();

/* ---------------- NAVIGATION ---------------- */
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item[data-view]');
const bnItems = document.querySelectorAll('.bn-item[data-view]');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

function goTo(name){
  views.forEach(v=>v.classList.toggle('active', v.id === 'view-'+name));
  navItems.forEach(n=>n.classList.toggle('active', n.dataset.view===name));
  bnItems.forEach(n=>n.classList.toggle('active', n.dataset.view===name));
  sidebar.classList.remove('open'); overlay.classList.remove('show');
  document.querySelector('.content').scrollTo?.(0,0);
  window.scrollTo(0,0);
}
/* Delegated so it also works on buttons/cards rendered later (streams, followers, wallet menu, etc.) */
document.addEventListener('click', (e)=>{
  const el = e.target.closest('[data-view]');
  if(!el) return;
  const card = el.closest('.stream-card');
  if(card && card.dataset.streamName && !isLive){
    document.getElementById('liveTitle').textContent = card.dataset.streamName;
    document.getElementById('liveSubtitle').textContent = `${card.dataset.streamName} • ${card.dataset.streamCat} • Streaming now`;
    document.getElementById('streamerChipName').textContent = card.dataset.streamName;
  }
  goTo(el.dataset.view);
});
document.getElementById('hamburger').addEventListener('click', ()=>{
  sidebar.classList.add('open'); overlay.classList.add('show');
});
overlay.addEventListener('click', ()=>{ sidebar.classList.remove('open'); overlay.classList.remove('show'); });

/* ---------------- DATA ---------------- */
/* Every stream tagged with a category (matches the Live Category chips),
   plus optional followed/nearby flags used by the For You / Trending /
   Following / Nearby tabs on the Home screen. */
const allStreams = [
  {n:'Aroob Gamer', c:'PUBG Mobile Live', v:'12.4K', cat:'Gaming', img:'https://picsum.photos/seed/streamx-gaming1/400/250', followed:true},
  {n:'Hamza Squad', c:'Free Fire Battle', v:'9.8K', cat:'Gaming', img:'https://picsum.photos/seed/streamx-gaming2/400/250', nearby:true, dist:'1.8 km'},
  {n:'Music With Ali', c:'Acoustic Vibes', v:'8.6K', cat:'Music', img:'https://picsum.photos/seed/streamx-music1/400/250', followed:true},
  {n:'Areeb Beats', c:'Music Production', v:'5.1K', cat:'Music', img:'https://picsum.photos/seed/streamx-music2/400/250'},
  {n:'PSL Analysis', c:'Cricket Talk Live', v:'11.2K', cat:'Sports', img:'https://picsum.photos/seed/streamx-sports1/400/250', nearby:true, dist:'3.4 km'},
  {n:'Football Now', c:'Match Commentary', v:'7.4K', cat:'Sports', img:'https://picsum.photos/seed/streamx-sports2/400/250'},
  {n:'Noor Learns', c:'Exam Prep Live', v:'3.4K', cat:'Education', img:'https://picsum.photos/seed/streamx-edu1/400/250'},
  {n:'StudyWithSara', c:'IELTS Speaking Practice', v:'2.8K', cat:'Education', img:'https://picsum.photos/seed/streamx-edu2/400/250', followed:true},
  {n:'Bilal Tech', c:'Coding Live', v:'7.7K', cat:'Technology', img:'https://picsum.photos/seed/streamx-tech1/400/250'},
  {n:'AI Talks', c:'Machine Learning Live', v:'5.6K', cat:'Technology', img:'https://picsum.photos/seed/streamx-tech2/400/250', nearby:true, dist:'5.1 km'},
  {n:'Zeeshan Biz', c:'Startup Growth Talk', v:'4.6K', cat:'Business', img:'https://picsum.photos/seed/streamx-biz1/400/250'},
  {n:'Market Watch', c:'Stock Market Live', v:'6.3K', cat:'Business', img:'https://picsum.photos/seed/streamx-biz2/400/250'},
  {n:'Sana Cooks', c:'Live Kitchen', v:'6.1K', cat:'Cooking', img:'https://picsum.photos/seed/streamx-cook1/400/250', followed:true},
  {n:'Chef Bilal', c:'Street Food Special', v:'4.9K', cat:'Cooking', img:'https://picsum.photos/seed/streamx-cook2/400/250', nearby:true, dist:'0.9 km'},
  {n:'Hamza Fit', c:'Home Workout', v:'4.3K', cat:'Fitness', img:'https://picsum.photos/seed/streamx-fit1/400/250'},
  {n:'Sara Yoga', c:'Morning Yoga Flow', v:'3.1K', cat:'Fitness', img:'https://picsum.photos/seed/streamx-fit2/400/250'},
];

function parseViewers(v){
  const n = parseFloat(v);
  return v.toUpperCase().includes('K') ? n*1000 : n;
}
function streamCard(s){
  const sub = s.dist ? `${s.c} • ${s.dist} away` : s.c;
  return `<div class="stream-card" data-view="live" data-stream-name="${s.n}" data-stream-cat="${s.c}">
    <div class="stream-thumb" style="background-image:url('${s.img}')">
      <span class="live-badge">LIVE</span><span class="viewer-badge"><i class="fa-solid fa-eye"></i> ${s.v}</span>
    </div>
    <div class="stream-info"><div class="t">${s.n}</div><div class="s">${sub}</div></div>
  </div>`;
}

/* ---------------- HOME: For You / Trending / Following / Nearby + Categories ---------------- */
const homeState = { tab:'foryou', category:null };
const homeTabMeta = {
  foryou:   { title:'For You',   sub:'Live streams picked for you right now' },
  trending: { title:'Trending',  sub:'The hottest, most-watched streams right now' },
  following:{ title:'Following', sub:'Live streams from creators you follow' },
  nearby:   { title:'Nearby',    sub:'Live streams happening close to you' },
};
function getTabDataset(tab){
  if(tab === 'trending') return [...allStreams].sort((a,b)=>parseViewers(b.v)-parseViewers(a.v));
  if(tab === 'following') return allStreams.filter(s=>s.followed);
  if(tab === 'nearby') return [...allStreams].filter(s=>s.nearby).sort((a,b)=>parseFloat(a.dist)-parseFloat(b.dist));
  return allStreams;
}
function renderHomeGrids(){
  const meta = homeTabMeta[homeState.tab];
  document.getElementById('homeTitle').textContent = meta.title;
  document.getElementById('homeSubtitle').textContent = meta.sub;
  document.getElementById('liveNowLabel').textContent = homeState.tab==='nearby' ? 'Live Near You' : homeState.tab==='following' ? 'Live From People You Follow' : 'Live Now';

  let data = getTabDataset(homeState.tab);
  if(homeState.category) data = data.filter(s=>s.cat === homeState.category);

  const liveGrid = document.getElementById('live-now-grid');
  const recoGrid = document.getElementById('reco-grid');

  if(!data.length){
    liveGrid.innerHTML = `<div class="empty-state"><i class="fa-solid fa-satellite-dish"></i>No live streams found${homeState.category? ' in '+homeState.category:''}. Try another filter.</div>`;
    recoGrid.innerHTML = '';
    return;
  }
  liveGrid.innerHTML = data.slice(0,4).map(streamCard).join('');
  const rest = data.slice(4,8);
  recoGrid.innerHTML = (rest.length ? rest : data.slice(0,4)).map(streamCard).join('');
}
renderHomeGrids();

const chatMessages = [
  {u:'Hamza', img:12, t:'Nice gameplay! 🔥', tm:'10:20 PM'},
  {u:'Zeeshan', img:15, t:'You are the best!', tm:'10:20 PM'},
  {u:'Sana', img:9, t:'Love your streams ❤️', tm:'10:20 PM'},
  {u:'Areeb', img:22, t:'GG WP!', tm:'10:21 PM'},
  {u:'Ali Khan', img:5, gift:'Rose x10', tm:'10:21 PM'},
  {u:'Bilal', img:31, t:'Insane shot! 🎯', tm:'10:21 PM'},
  {u:'Noor', img:44, t:'You are OP! 🔥', tm:'10:21 PM'},
];
document.getElementById('chat-list').innerHTML = chatMessages.map(m=>`
  <div class="chat-msg">
    <img src="https://i.pravatar.cc/60?img=${m.img}">
    <div>
      <span class="nm">${m.u}</span><span class="tm">${m.tm}</span>
      ${m.t? `<div>${m.t}</div>`:''}
      ${m.gift? `<div class="gift-line">🌹 Sent ${m.gift}</div>`:''}
    </div>
  </div>`).join('');

const txData = [
  {t:'Coins Purchase', icon:'fa-coins', color:'var(--green)', bg:'rgba(16,185,129,.15)', amt:'+1,000', d:'May 7, 2024 · 10:30 PM', s:'completed'},
  {t:'Coins Purchase', icon:'fa-coins', color:'var(--green)', bg:'rgba(16,185,129,.15)', amt:'+500', d:'May 6, 2024 · 09:15 PM', s:'completed'},
  {t:'Gift Sent to Aroob Gamer', icon:'fa-gift', color:'var(--red)', bg:'rgba(239,68,68,.15)', amt:'-100', d:'May 6, 2024 · 08:45 PM', s:'completed'},
  {t:'Gift Sent to Ali Khan', icon:'fa-gift', color:'var(--red)', bg:'rgba(239,68,68,.15)', amt:'-500', d:'May 5, 2024 · 07:30 PM', s:'completed'},
  {t:'Coins Purchase', icon:'fa-coins', color:'var(--green)', bg:'rgba(16,185,129,.15)', amt:'+5,000', d:'May 5, 2024 · 05:20 PM', s:'completed'},
  {t:'Gift Sent to Sana', icon:'fa-gift', color:'var(--red)', bg:'rgba(239,68,68,.15)', amt:'-299', d:'May 4, 2024 · 11:10 PM', s:'completed'},
  {t:'Refund', icon:'fa-rotate-left', color:'var(--blue)', bg:'rgba(59,130,246,.15)', amt:'+299', d:'May 4, 2024 · 10:00 PM', s:'completed'},
  {t:'Coins Purchase', icon:'fa-coins', color:'var(--orange)', bg:'rgba(245,158,11,.15)', amt:'+100', d:'May 3, 2024 · 09:00 PM', s:'pending'},
];
function txRow(t){
  return `<div class="wallet-menu-item">
    <div class="ic tx-icon" style="background:${t.bg}; color:${t.color};"><i class="fa-solid ${t.icon}"></i></div>
    <div class="txt"><b>${t.t}</b><small>${t.d}</small></div>
    <b style="color:${t.amt[0]==='+'?'var(--green)':'var(--red)'}">${t.amt}</b>
  </div>`;
}
function renderWalletTxList(){
  document.getElementById('wallet-tx-list').innerHTML = txData.slice(0,5).map(txRow).join('');
}
function renderTxTable(){
  document.querySelector('#tx-table tbody').innerHTML = txData.map(t=>`
    <tr>
      <td style="display:flex; align-items:center; gap:10px;"><span class="tx-icon" style="background:${t.bg}; color:${t.color};"><i class="fa-solid ${t.icon}"></i></span>${t.t}</td>
      <td>${t.d}</td>
      <td style="color:${t.amt[0]==='+'?'var(--green)':'var(--red)'}; font-weight:700;">${t.amt}</td>
      <td><span class="status-chip ${t.s}">${t.s==='completed'?'Completed':'Pending'}</span></td>
    </tr>`).join('');
}
function addTransaction(tx){
  txData.unshift(tx);
  renderWalletTxList();
  renderTxTable();
}
renderWalletTxList();
renderTxTable();

const followersData = [
  {n:'Ali Khan', h:'@alikhan', img:5, isFollowerOfMe:true, amFollowing:false},
  {n:'Sana Malik', h:'@sanakhan', img:9, isFollowerOfMe:true, amFollowing:false},
  {n:'Hamza King', h:'@hamzaking', img:12, isFollowerOfMe:true, amFollowing:true},
  {n:'Zeeshan Gamer', h:'@zee_gamer', img:15, isFollowerOfMe:true, amFollowing:false},
  {n:'Areeb Ali', h:'@areebplayz', img:22, isFollowerOfMe:false, amFollowing:true},
  {n:'Noor Fatima', h:'@noor_123', img:44, isFollowerOfMe:false, amFollowing:true},
  {n:'Bilal Top', h:'@bilaltop', img:31, isFollowerOfMe:false, amFollowing:false},
  {n:'Sara Live', h:'@sara_live', img:24, isFollowerOfMe:false, amFollowing:false},
];
let followersFilter = 'Followers'; // matches the pill that's active by default in the markup

function followAction(f){
  if(f.amFollowing) return 'Following';
  if(f.isFollowerOfMe) return 'Follow Back';
  return 'Follow';
}
function renderFollowers(){
  const listEl = document.getElementById('followers-list');
  let list = followersData;
  if(followersFilter === 'Followers') list = followersData.filter(f=>f.isFollowerOfMe);
  else if(followersFilter === 'Following') list = followersData.filter(f=>f.amFollowing);

  if(!list.length){
    listEl.innerHTML = `<div style="text-align:center; color:var(--text-2); padding:30px;">No users to show here yet.</div>`;
    return;
  }
  listEl.innerHTML = list.map(f=>{
    const i = followersData.indexOf(f);
    const action = followAction(f);
    return `<div class="follow-row">
      <img src="https://i.pravatar.cc/100?img=${f.img}">
      <div style="flex:1;"><div class="nm">${f.n}</div><div class="hd">${f.h}</div></div>
      <button class="btn btn-sm ${action==='Following' ? 'btn-outline':'btn-primary'}" data-i="${i}" data-action="toggle-follow">${action}</button>
    </div>`;
  }).join('');
  listEl.querySelectorAll('[data-action="toggle-follow"]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const f = followersData[btn.dataset.i];
      f.amFollowing = !f.amFollowing;
      showToast(f.amFollowing ? `You're now following ${f.n}` : `Unfollowed ${f.n}`, f.amFollowing?'success':'info', f.amFollowing?'fa-solid fa-check':'fa-solid fa-user-minus');
      renderFollowers();
    });
  });
}
renderFollowers();

const reportsData = [
  {icon:'fa-user', bg:'rgba(239,68,68,.15)', color:'var(--red)', t:'User Report', d:'Ali Khan · Harassment', time:'2m ago', status:'pending'},
  {icon:'fa-video', bg:'rgba(245,158,11,.15)', color:'var(--orange)', t:'Stream Report', d:'Aroob Gamer · Inappropriate content', time:'5m ago', status:'pending'},
  {icon:'fa-comment', bg:'rgba(124,58,237,.15)', color:'var(--purple)', t:'Message Report', d:'Zeeshan · Spam', time:'10m ago', status:'pending'},
  {icon:'fa-user', bg:'rgba(239,68,68,.15)', color:'var(--red)', t:'User Report', d:'Hamza · Bullying', time:'30m ago', status:'pending'},
];
let reportsFilter = 'pending'; // matches the pill that's active by default in the markup
const reportsEmptyMsg = { pending:'No pending reports 🎉', reviewed:'No reviewed reports yet', resolved:'No resolved reports yet' };

function renderReports(){
  const list = document.getElementById('reports-list');
  const filtered = reportsData.filter(r=>r.status===reportsFilter);
  if(!filtered.length){
    list.innerHTML = `<div class="card" style="text-align:center; color:var(--text-2); padding:30px;">${reportsEmptyMsg[reportsFilter]}</div>`;
    return;
  }
  list.innerHTML = filtered.map(r=>{
    const i = reportsData.indexOf(r);
    const actions = r.status === 'pending'
      ? `<div class="report-actions">
          <button class="btn btn-sm btn-primary" data-i="${i}" data-action="report-review">Review</button>
          <button class="btn btn-sm btn-ghost" data-i="${i}" data-action="report-ignore">Ignore</button>
        </div>`
      : `<div class="report-actions"><span class="status-chip ${r.status==='reviewed'?'completed':'pending'}" style="text-transform:capitalize;">${r.status}</span></div>`;
    return `<div class="report-card">
      <div class="rtype" style="background:${r.bg}; color:${r.color};"><i class="fa-solid ${r.icon}"></i></div>
      <div class="body">
        <b>${r.t}</b><p>${r.d}</p>
        ${actions}
      </div>
      <div class="time">${r.time}</div>
    </div>`;
  }).join('');
  list.querySelectorAll('[data-action="report-review"]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const r = reportsData[btn.dataset.i];
      r.status = 'reviewed';
      showToast(`Marked "${r.t}" as reviewed`,'success','fa-solid fa-check');
      renderReports();
    });
  });
  list.querySelectorAll('[data-action="report-ignore"]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const r = reportsData[btn.dataset.i];
      r.status = 'resolved';
      showToast(`Resolved "${r.t}"`,'info','fa-solid fa-check-double');
      renderReports();
    });
  });
}
renderReports();

const clips = [12,15,22,31,9,44,5,24];
document.getElementById('profile-grid').innerHTML = clips.map((c,i)=>`
  <div class="vid-tile" style="background-image:url('https://images.unsplash.com/photo-15${10+i}?w=300&q=60'), linear-gradient(135deg,#7C3AED,#EC4899)">
    <span class="live-badge">LIVE</span><span class="views"><i class="fa-solid fa-play"></i> ${(Math.random()*15+2).toFixed(1)}K</span>
  </div>`).join('');

/* Coin packages */
const pkgs = [
  {amt:'100 Coins', price:'PKR 120'},
  {amt:'500 Coins', price:'PKR 550', off:'5% OFF'},
  {amt:'1,000 Coins', price:'PKR 1,050', off:'10% OFF', sel:true},
  {amt:'5,000 Coins', price:'PKR 4,800', off:'20% OFF'},
  {amt:'10,000 Coins', price:'PKR 9,000', off:'20% OFF'},
];
function renderPkgs(){
  document.getElementById('coin-pkgs').innerHTML = pkgs.map((p,i)=>`
    <div class="coin-pkg ${p.sel?'selected':''}" data-i="${i}">
      ${p.off? `<span class="badge-off">${p.off}</span>`:''}
      <div class="left"><div class="coin-ic"><i class="fa-solid fa-coins"></i></div><div><div class="amt">${p.amt}</div></div></div>
      <div class="price">${p.price}</div>
    </div>`).join('');
  document.querySelectorAll('.coin-pkg').forEach(el=>{
    el.addEventListener('click', ()=>{
      pkgs.forEach(p=>p.sel=false);
      pkgs[el.dataset.i].sel = true;
      renderPkgs();
      updateSummary();
    });
  });
}
function updateSummary(){
  const sel = pkgs.find(p=>p.sel) || pkgs[0];
  document.getElementById('sel-pkg-name').textContent = sel.amt;
  document.getElementById('sel-pkg-price').textContent = sel.price;
  document.getElementById('sel-pkg-price2').textContent = sel.price;
}
renderPkgs(); updateSummary();

const methods = [
  {n:'JazzCash', icon:'fa-mobile-screen', color:'var(--red)', sel:true},
  {n:'EasyPaisa', icon:'fa-wallet', color:'var(--green)'},
  {n:'Credit / Debit Card', icon:'fa-credit-card', color:'var(--blue)'},
];
function renderMethods(){
  document.getElementById('pay-methods').innerHTML = methods.map((m,i)=>`
    <div class="pay-method ${m.sel?'selected':''}" data-i="${i}">
      <div class="ic" style="background:rgba(255,255,255,.06); color:${m.color}; width:34px; height:34px; border-radius:9px; display:flex; align-items:center; justify-content:center;"><i class="fa-solid ${m.icon}"></i></div>
      <span style="font-size:13.5px; font-weight:600;">${m.n}</span>
      <span class="radio"></span>
    </div>`).join('');
  document.querySelectorAll('.pay-method').forEach(el=>{
    el.addEventListener('click', ()=>{
      methods.forEach(m=>m.sel=false);
      methods[el.dataset.i].sel = true;
      renderMethods();
    });
  });
}
renderMethods();

/* ================================================================
   TOASTS
================================================================ */
function showToast(msg, type='info', icon='fa-solid fa-circle-info'){
  const stack = document.getElementById('toastStack');
  const t = document.createElement('div');
  t.className = `toast ${type==='error'?'error':type==='success'?'success':type==='warn'?'warn':''}`;
  t.innerHTML = `<i class="${icon}"></i><span>${msg}</span>`;
  stack.appendChild(t);
  setTimeout(()=>{ t.classList.add('out'); setTimeout(()=>t.remove(),200); }, 3200);
}

/* ================================================================
   GENERIC UI TOGGLES (pill tabs, category chips, chat tabs, profile tabs)
================================================================ */
document.addEventListener('click', (e)=>{
  const pill = e.target.closest('.pill-tab');
  if(pill && pill.parentElement){
    pill.parentElement.querySelectorAll('.pill-tab').forEach(p=>p.classList.remove('active'));
    pill.classList.add('active');
    const label = pill.textContent.trim();

    if(pill.dataset.tab){ // Home: For You / Trending / Following / Nearby
      homeState.tab = pill.dataset.tab;
      homeState.category = null;
      document.querySelectorAll('.cat-chip').forEach(c=>c.classList.remove('active'));
      renderHomeGrids();
      return;
    }
    if(document.getElementById('view-followers')?.contains(pill)){
      followersFilter = label;
      renderFollowers();
      return;
    }
    if(document.getElementById('view-reports')?.contains(pill)){
      reportsFilter = label.toLowerCase();
      renderReports();
      return;
    }
    filterTransactionsIfNeeded(pill);
    return;
  }
  const chip = e.target.closest('.cat-chip');
  if(chip){
    const label = chip.querySelector('span').textContent;
    const alreadyActive = chip.classList.contains('active');
    chip.parentElement.querySelectorAll('.cat-chip').forEach(c=>c.classList.remove('active'));
    if(alreadyActive){
      homeState.category = null;
      showToast('Showing all categories','info','fa-solid fa-filter-circle-xmark');
    } else {
      chip.classList.add('active');
      homeState.category = label;
      showToast(`Showing ${label} streams`,'info','fa-solid fa-filter');
    }
    renderHomeGrids();
    return;
  }
  const ctab = e.target.closest('.chat-tab');
  if(ctab){
    ctab.parentElement.querySelectorAll('.chat-tab').forEach(c=>c.classList.remove('active'));
    ctab.classList.add('active');
    return;
  }
  const tu = e.target.closest('.tab-underline .tu');
  if(tu){
    tu.parentElement.querySelectorAll('.tu').forEach(c=>c.classList.remove('active'));
    tu.classList.add('active');
    return;
  }
  const seeAll = e.target.closest('.see-all');
  if(seeAll){
    showToast('Full list coming soon','info','fa-solid fa-list');
    return;
  }
});

function filterTransactionsIfNeeded(pill){
  const txView = document.getElementById('view-transactions');
  if(!txView.contains(pill)) return;
  const table = document.getElementById('tx-table');
  const label = pill.textContent.trim();
  const rows = table.querySelectorAll('tbody tr');
  rows.forEach((row,i)=>{
    const t = txData[i];
    let show = true;
    if(label==='Coins') show = /Coins/i.test(t.t);
    else if(label==='Gifts') show = /Gift|Refund/i.test(t.t);
    row.style.display = show ? '' : 'none';
  });
}

/* ================================================================
   DATA-ACTION HANDLER (buttons across the app)
================================================================ */
document.addEventListener('click', (e)=>{
  const el = e.target.closest('[data-action]');
  if(!el) return;
  const action = el.dataset.action;

  switch(action){
    case 'watch-now':
      goTo('live');
      showToast('Joining PK Battle stream...','info','fa-solid fa-play');
      break;

    case 'like':
      el.classList.toggle('liked');
      spawnHeart(el);
      showToast(el.classList.contains('liked') ? 'Added to favorites ❤️' : 'Removed from favorites','info','fa-solid fa-heart');
      break;

    case 'share': {
      const shareUrl = window.location.href.split('#')[0] + '#view-live';
      if(navigator.share){
        navigator.share({ title:'StreamX Live', text:'Watch this live stream on StreamX!', url:shareUrl }).catch(()=>{});
      } else if(navigator.clipboard){
        navigator.clipboard.writeText(shareUrl).then(()=> showToast('Stream link copied to clipboard','success','fa-solid fa-link'));
      } else {
        showToast('Stream link: '+shareUrl,'info','fa-solid fa-link');
      }
      break;
    }

    case 'open-gift':
      openGiftModal();
      break;

    case 'close-pinned':
      document.getElementById('pinnedMsg').style.display = 'none';
      break;

    case 'emoji':
      document.getElementById('chatInput').value += '😀';
      document.getElementById('chatInput').focus();
      break;

    case 'send-chat':
      sendChatMessage();
      break;

    case 'open-payout':
      openPayoutModal();
      break;

    case 'submit-payout':
      submitPayout();
      break;

    case 'open-superchat':
      openSuperChatModal();
      break;

    case 'send-superchat':
      sendSuperChat();
      break;

    case 'watch-ad':
      watchAd(el);
      break;

    case 'subscribe':
      subscribeToPlan(el.dataset.id, el);
      break;

    case 'cancel-membership':
      cancelMembership();
      break;

    case 'menu-soon':
      showToast(`${el.dataset.label || 'This section'} — coming soon`,'info','fa-solid fa-hourglass-half');
      break;

    case 'pay':
      processPayment(el);
      break;

    case 'date-range': {
      const lbl = document.getElementById('dateRangeLabel');
      lbl.textContent = lbl.textContent === 'This Week' ? 'This Month' : 'This Week';
      showToast(`Showing stats for ${lbl.textContent}`,'info','fa-regular fa-calendar');
      break;
    }

    case 'notify-toast':
      showToast('You have 3 new platform alerts','info','fa-regular fa-bell');
      break;

    case 'profile-follow':
      el.textContent = el.textContent.trim()==='Follow' ? 'Following' : 'Follow';
      el.classList.toggle('btn-live');
      showToast(el.textContent==='Following' ? "You're now following Aroob Gamer" : 'Unfollowed Aroob Gamer','info','fa-solid fa-user');
      break;

    case 'message-soon':
      showToast('Direct messaging coming soon','info','fa-regular fa-comment-dots');
      break;

    case 'profile-tab':
      showToast(`Showing ${el.textContent.trim()}`,'info','fa-solid fa-table-cells');
      break;
  }
});

function spawnHeart(el){
  const player = document.getElementById('playerEl');
  if(!player) return;
  const h = document.createElement('div');
  h.className = 'heart-pop';
  h.textContent = '❤️';
  const rect = el.getBoundingClientRect();
  const pRect = player.getBoundingClientRect();
  h.style.left = (rect.left - pRect.left) + 'px';
  h.style.top = (rect.top - pRect.top) + 'px';
  player.appendChild(h);
  setTimeout(()=>h.remove(), 1000);
}

/* ================================================================
   NOTIFICATIONS BELL (topbar)
================================================================ */
document.getElementById('notifBtn').addEventListener('click', ()=>{
  document.getElementById('notifDot').style.display = 'none';
  showToast('You have 3 new notifications','info','fa-regular fa-bell');
});

/* ================================================================
   LIVE CHAT — sending messages
================================================================ */
function sendChatMessage(){
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if(!text) return;
  const list = document.getElementById('chat-list');
  const div = document.createElement('div');
  div.className = 'chat-msg';
  const now = new Date();
  const tm = now.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  div.innerHTML = `<img src="https://i.pravatar.cc/60?img=47"><div><span class="nm">You</span><span class="tm">${tm}</span><div>${text.replace(/</g,'&lt;')}</div></div>`;
  list.appendChild(div);
  list.scrollTop = list.scrollHeight;
  input.value = '';
}
document.getElementById('chatInput').addEventListener('keydown', (e)=>{
  if(e.key === 'Enter') sendChatMessage();
});

/* ================================================================
   GIFT MODAL
================================================================ */
const giftOptions = [
  {em:'🌹', n:'Rose', cost:10},
  {em:'💎', n:'Diamond', cost:500},
  {em:'🚀', n:'Rocket', cost:1000},
  {em:'👑', n:'Crown', cost:2000},
  {em:'🎁', n:'Gift Box', cost:150},
  {em:'🔥', n:'Fire', cost:50},
];
let coinBalance = 12550;
function openGiftModal(){
  const grid = document.getElementById('giftGrid');
  grid.innerHTML = giftOptions.map((g,i)=>`
    <div class="gift-opt" data-i="${i}">
      <span class="em">${g.em}</span><span class="nm">${g.n}</span><span class="cost"><i class="fa-solid fa-coins" style="color:#FDE68A"></i> ${g.cost}</span>
    </div>`).join('');
  grid.querySelectorAll('.gift-opt').forEach(opt=>{
    opt.addEventListener('click', ()=> sendGift(giftOptions[opt.dataset.i]));
  });
  document.getElementById('giftModalOverlay').style.display = 'flex';
}
function closeGiftModal(){ document.getElementById('giftModalOverlay').style.display = 'none'; }
document.getElementById('giftModalClose').addEventListener('click', closeGiftModal);
document.getElementById('giftModalOverlay').addEventListener('click', (e)=>{
  if(e.target.id === 'giftModalOverlay') closeGiftModal();
});
function sendGift(g){
  if(coinBalance < g.cost){
    showToast("Not enough coins — visit Buy Coins to top up",'error','fa-solid fa-triangle-exclamation');
    return;
  }
  coinBalance -= g.cost;
  updateCoinBalance();
  closeGiftModal();
  showToast(`Sent ${g.n} ${g.em} for ${g.cost} coins!`,'success','fa-solid fa-gift');
  const list = document.getElementById('chat-list');
  if(list){
    const div = document.createElement('div');
    div.className = 'chat-msg';
    div.innerHTML = `<img src="https://i.pravatar.cc/60?img=47"><div><span class="nm">You</span><div class="gift-line">${g.em} Sent ${g.n}</div></div>`;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
  }
}
function updateCoinBalance(){
  document.getElementById('coinBalance').textContent = coinBalance.toLocaleString();
  const walletAmt = document.getElementById('walletBalanceAmt');
  if(walletAmt) walletAmt.textContent = coinBalance.toLocaleString();
  const payoutAvail = document.getElementById('payoutAvailable');
  if(payoutAvail) payoutAvail.textContent = coinBalance.toLocaleString();
}

/* ================================================================
   BUY COINS — Pay button
================================================================ */
function processPayment(btn){
  const sel = pkgs.find(p=>p.sel) || pkgs[0];
  const amount = parseInt(sel.amt.replace(/[^0-9]/g,''), 10) || 0;
  const original = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
  btn.disabled = true;
  setTimeout(()=>{
    coinBalance += amount;
    updateCoinBalance();
    btn.innerHTML = original;
    btn.disabled = false;
    showToast(`Payment successful! ${sel.amt} added to your wallet`,'success','fa-solid fa-circle-check');
    goTo('wallet');
  }, 1400);
}

/* ================================================================
   GO LIVE — real camera access, self view appears on screen (PiP)
================================================================ */
let localStream = null;
let isLive = false;

async function startGoLive(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    showToast('Your browser does not support camera access','error','fa-solid fa-triangle-exclamation');
    return;
  }
  try{
    localStream = await navigator.mediaDevices.getUserMedia({ video:true, audio:true });
  } catch(err){
    if(err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'){
      showToast('Camera access denied. Please allow camera & mic permissions in your browser settings, then try Go Live again.','error','fa-solid fa-camera');
    } else if(err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'){
      showToast('No camera or microphone was found on this device.','error','fa-solid fa-camera');
    } else if(err.name === 'NotReadableError'){
      showToast('Your camera is already in use by another app.','error','fa-solid fa-camera');
    } else {
      showToast('Could not access camera: '+err.message,'error','fa-solid fa-camera');
    }
    return;
  }

  isLive = true;

  // Show the local camera inside the main Live Stream player
  const localVideo = document.getElementById('localVideo');
  localVideo.srcObject = localStream;
  localVideo.style.display = 'block';
  document.getElementById('liveTitle').textContent = 'You are Live';
  document.getElementById('liveSubtitle').textContent = 'Broadcasting from your camera';
  document.getElementById('streamerChipImg').src = 'https://i.pravatar.cc/100?img=47';
  document.getElementById('streamerChipName').textContent = 'You';
  document.getElementById('streamerChipFollowers').textContent = '0 watching';
  document.getElementById('liveFollowChip').style.display = 'none';
  document.getElementById('giftFloat').style.display = 'none';
  document.getElementById('floatingHearts').style.display = 'none';

  // Self-view Picture-in-Picture: keeps YOUR camera visible on screen
  // across every screen of the app — this is how you "appear on screen"
  // the same way other streamers do while you browse elsewhere.
  const pip = document.getElementById('selfPip');
  const pipVideo = document.getElementById('selfPipVideo');
  pipVideo.srcObject = localStream;
  pip.style.display = 'block';

  const goLiveBtn = document.getElementById('goLiveBtn');
  goLiveBtn.innerHTML = '<i class="fa-solid fa-stop"></i> End Live';
  goLiveBtn.style.background = 'var(--bg-3)';

  goTo('live');
  showToast("You're live! Your camera is now visible on screen.",'success','fa-solid fa-video');
}

function endGoLive(){
  if(localStream){
    localStream.getTracks().forEach(tr=>tr.stop());
    localStream = null;
  }
  isLive = false;

  const localVideo = document.getElementById('localVideo');
  localVideo.style.display = 'none';
  localVideo.srcObject = null;
  document.getElementById('liveTitle').textContent = 'Live Stream';
  document.getElementById('liveSubtitle').textContent = 'Aroob Gamer • Gaming • Streaming now';
  document.getElementById('streamerChipImg').src = 'https://i.pravatar.cc/100?img=47';
  document.getElementById('streamerChipName').textContent = 'Aroob Gamer';
  document.getElementById('streamerChipFollowers').textContent = '125K Followers';
  document.getElementById('liveFollowChip').style.display = '';
  document.getElementById('giftFloat').style.display = '';
  document.getElementById('floatingHearts').style.display = '';

  document.getElementById('selfPip').style.display = 'none';

  const goLiveBtn = document.getElementById('goLiveBtn');
  goLiveBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Go Live';
  goLiveBtn.style.background = '';

  showToast('Your live stream has ended','info','fa-solid fa-stop');
}

document.getElementById('goLiveBtn').addEventListener('click', ()=>{
  if(isLive) endGoLive(); else startGoLive();
});
document.getElementById('pipEndBtn').addEventListener('click', endGoLive);

document.getElementById('pipMicBtn').addEventListener('click', (e)=>{
  if(!localStream) return;
  const track = localStream.getAudioTracks()[0];
  if(!track) return;
  track.enabled = !track.enabled;
  e.currentTarget.classList.toggle('muted', !track.enabled);
  e.currentTarget.innerHTML = track.enabled ? '<i class="fa-solid fa-microphone"></i>' : '<i class="fa-solid fa-microphone-slash"></i>';
});
document.getElementById('pipCamBtn').addEventListener('click', (e)=>{
  if(!localStream) return;
  const track = localStream.getVideoTracks()[0];
  if(!track) return;
  track.enabled = !track.enabled;
  e.currentTarget.classList.toggle('muted', !track.enabled);
  e.currentTarget.innerHTML = track.enabled ? '<i class="fa-solid fa-video"></i>' : '<i class="fa-solid fa-video-slash"></i>';
});

/* ================================================================
   MONETIZATION — Membership / VIP plans
================================================================ */
const membershipPlans = [
  {
    id:'silver', name:'Silver', emoji:'🥈', color:'var(--blue)', bg:'rgba(59,130,246,.15)',
    price:'PKR 499', period:'/month',
    perks:['5% bonus coins on every purchase','Silver name badge in live chat','Priority customer support'],
  },
  {
    id:'gold', name:'Gold', emoji:'🥇', color:'var(--orange)', bg:'rgba(245,158,11,.15)',
    price:'PKR 999', period:'/month', popular:true, monthlyBonus:1000,
    perks:['12% bonus coins on every purchase','Gold badge + colored name in chat','Exclusive gold entrance effect','1,000 bonus coins credited monthly'],
  },
  {
    id:'diamond', name:'Diamond', emoji:'💎', color:'var(--purple)', bg:'rgba(124,58,237,.15)',
    price:'PKR 2,499', period:'/month', monthlyBonus:3000,
    perks:['20% bonus coins on every purchase','Animated diamond badge + entrance','3,000 bonus coins credited monthly','Access to diamond-only chat room'],
  },
];
let currentMembership = null; // e.g. 'gold'

function renderPlans(){
  const grid = document.getElementById('plans-grid');
  if(!grid) return;
  grid.innerHTML = membershipPlans.map(p=>{
    const isCurrent = currentMembership === p.id;
    return `<div class="plan-card ${p.popular?'popular':''} ${isCurrent?'current':''}">
      ${p.popular && !isCurrent ? `<span class="plan-tag">MOST POPULAR</span>`:''}
      ${isCurrent ? `<span class="plan-tag" style="background:var(--green); color:#04211a;">YOUR CURRENT PLAN</span>`:''}
      <div class="plan-ic" style="background:${p.bg}; color:${p.color};">${p.emoji}</div>
      <div class="plan-name">${p.name}</div>
      <div class="plan-price">${p.price}<span>${p.period}</span></div>
      <ul class="plan-perks">${p.perks.map(perk=>`<li><i class="fa-solid fa-circle-check"></i>${perk}</li>`).join('')}</ul>
      <button class="btn ${isCurrent?'btn-ghost':'btn-primary'}" style="width:100%; justify-content:center;" data-action="${isCurrent?'cancel-membership':'subscribe'}" data-id="${p.id}">
        ${isCurrent? 'Cancel Membership' : 'Subscribe'}
      </button>
    </div>`;
  }).join('');
}
renderPlans();

function updateMembershipBadges(){
  const plan = membershipPlans.find(p=>p.id===currentMembership);
  const badgeHtml = plan ? `<span class="member-badge" title="${plan.name} Member">${plan.emoji}</span>` : '';
  const sidebarBadge = document.getElementById('sidebarMemberBadge');
  const profileBadge = document.getElementById('profileMemberBadge');
  if(sidebarBadge) sidebarBadge.innerHTML = badgeHtml;
  if(profileBadge) profileBadge.innerHTML = badgeHtml;
  const menuSub = document.getElementById('membershipMenuSub');
  if(menuSub) menuSub.textContent = plan ? `${plan.name} member • renews monthly` : 'Unlock badges & bonus coins';
}

function subscribeToPlan(planId, btn){
  const plan = membershipPlans.find(p=>p.id===planId);
  if(!plan) return;
  const original = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
  btn.disabled = true;
  setTimeout(()=>{
    currentMembership = plan.id;
    if(plan.monthlyBonus){
      coinBalance += plan.monthlyBonus;
      updateCoinBalance();
      addTransaction({t:`${plan.name} Membership Bonus`, icon:'fa-crown', color:'var(--green)', bg:'rgba(16,185,129,.15)', amt:`+${plan.monthlyBonus}`, d:new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',', ' ·'), s:'completed'});
    }
    addTransaction({t:`${plan.name} Membership Subscription`, icon:'fa-crown', color:'var(--red)', bg:'rgba(239,68,68,.15)', amt:`-${plan.price.replace(/[^0-9]/g,'')}`, d:new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',', ' ·'), s:'completed'});
    updateMembershipBadges();
    renderPlans();
    showToast(`Welcome to ${plan.name} Membership! ${plan.emoji}`,'success','fa-solid fa-crown');
  }, 1200);
}
function cancelMembership(){
  const plan = membershipPlans.find(p=>p.id===currentMembership);
  currentMembership = null;
  updateMembershipBadges();
  renderPlans();
  showToast(plan ? `${plan.name} Membership cancelled` : 'Membership cancelled','info','fa-solid fa-crown');
}

/* ================================================================
   MONETIZATION — Watch Ad, Earn Coins (rewarded ads)
================================================================ */
let adCooldown = false;
function watchAd(btn){
  if(adCooldown) return;
  const reward = 20;
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Playing Ad...';
  setTimeout(()=>{
    coinBalance += reward;
    updateCoinBalance();
    addTransaction({t:'Rewarded Ad — Coins Earned', icon:'fa-clapperboard', color:'var(--green)', bg:'rgba(16,185,129,.15)', amt:`+${reward}`, d:new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',', ' ·'), s:'completed'});
    showToast(`You earned ${reward} free coins for watching an ad!`,'success','fa-solid fa-clapperboard');
    btn.innerHTML = original;
    adCooldown = true;
    let secondsLeft = 30;
    btn.disabled = true;
    const timer = setInterval(()=>{
      secondsLeft--;
      btn.innerHTML = `<i class="fa-regular fa-clock"></i> Next ad in ${secondsLeft}s`;
      if(secondsLeft <= 0){
        clearInterval(timer);
        adCooldown = false;
        btn.disabled = false;
        btn.innerHTML = original;
      }
    }, 1000);
  }, 1800);
}

/* ================================================================
   MONETIZATION — Super Chat (paid pinned highlighted messages)
================================================================ */
const superChatTiers = [
  {amt:100, label:'Blue', bg:'#1565C0'},
  {amt:500, label:'Teal', bg:'#00897B'},
  {amt:1000, label:'Gold', bg:'#F9A825'},
  {amt:5000, label:'Red', bg:'#D32F2F'},
];
let selectedSuperChatTier = 0;
function openSuperChatModal(){
  const wrap = document.getElementById('sc-tiers');
  wrap.innerHTML = superChatTiers.map((t,i)=>`
    <div class="sc-tier ${i===selectedSuperChatTier?'selected':''}" style="background:${t.bg};" data-i="${i}">
      <i class="fa-solid fa-coins"></i> ${t.amt.toLocaleString()}
      <small>${t.label} Super Chat</small>
    </div>`).join('');
  wrap.querySelectorAll('.sc-tier').forEach(el=>{
    el.addEventListener('click', ()=>{ selectedSuperChatTier = parseInt(el.dataset.i,10); openSuperChatModal(); });
  });
  document.getElementById('superChatModalOverlay').style.display = 'flex';
}
function closeSuperChatModal(){ document.getElementById('superChatModalOverlay').style.display = 'none'; }
document.getElementById('superChatModalClose').addEventListener('click', closeSuperChatModal);
document.getElementById('superChatModalOverlay').addEventListener('click', (e)=>{
  if(e.target.id === 'superChatModalOverlay') closeSuperChatModal();
});
function sendSuperChat(){
  const tier = superChatTiers[selectedSuperChatTier];
  if(coinBalance < tier.amt){
    showToast('Not enough coins — visit Buy Coins to top up','error','fa-solid fa-triangle-exclamation');
    return;
  }
  const msgInput = document.getElementById('scMessage');
  const text = msgInput.value.trim();
  coinBalance -= tier.amt;
  updateCoinBalance();
  closeSuperChatModal();
  addTransaction({t:'Super Chat Sent', icon:'fa-comment-dollar', color:'var(--red)', bg:'rgba(239,68,68,.15)', amt:`-${tier.amt}`, d:new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',', ' ·'), s:'completed'});
  showToast(`Super Chat sent for ${tier.amt.toLocaleString()} coins!`,'success','fa-solid fa-comment-dollar');
  const list = document.getElementById('chat-list');
  if(list){
    const div = document.createElement('div');
    div.className = 'sc-msg';
    div.style.background = tier.bg;
    div.innerHTML = `<span class="sc-head"><i class="fa-solid fa-coins"></i> You — ${tier.amt.toLocaleString()} coins</span>${text? `<span>${text.replace(/</g,'&lt;')}</span>`:''}`;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
  }
  msgInput.value = '';
}

/* ================================================================
   MONETIZATION — Creator Payout / Withdraw
================================================================ */
const MIN_PAYOUT = 1000;
function openPayoutModal(){
  document.getElementById('payoutAvailable').textContent = coinBalance.toLocaleString();
  document.getElementById('payoutAmount').value = '';
  document.getElementById('payoutModalOverlay').style.display = 'flex';
}
function closePayoutModal(){ document.getElementById('payoutModalOverlay').style.display = 'none'; }
document.getElementById('payoutModalClose').addEventListener('click', closePayoutModal);
document.getElementById('payoutModalOverlay').addEventListener('click', (e)=>{
  if(e.target.id === 'payoutModalOverlay') closePayoutModal();
});
function submitPayout(){
  const amount = parseInt(document.getElementById('payoutAmount').value, 10) || 0;
  const method = document.getElementById('payoutMethod').value;
  if(amount < MIN_PAYOUT){
    showToast(`Minimum payout is ${MIN_PAYOUT.toLocaleString()} coins`,'error','fa-solid fa-triangle-exclamation');
    return;
  }
  if(amount > coinBalance){
    showToast('Payout amount exceeds your available balance','error','fa-solid fa-triangle-exclamation');
    return;
  }
  coinBalance -= amount;
  updateCoinBalance();
  addTransaction({t:`Payout via ${method}`, icon:'fa-money-bill-transfer', color:'var(--orange)', bg:'rgba(245,158,11,.15)', amt:`-${amount}`, d:new Date().toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',', ' ·'), s:'pending'});
  closePayoutModal();
  showToast(`Payout of ${amount.toLocaleString()} coins requested via ${method} — arrives in 2–3 business days`,'success','fa-solid fa-money-bill-transfer');
}
