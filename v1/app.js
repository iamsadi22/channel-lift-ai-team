{
const D = window.DEMO;
const KEY = 'cl-ai-team-v1';
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- state (kept in this browser only, so a reload keeps the demo where it was) ---------- */
const fresh = () => ({
  signed: false, name: 'Ada', step: 0, read: 0, setup: [], sells: [],
  team: [...D.core], tasks: D.tasks.map(t => ({ ...t })), appr: {}, perms: {},
  chat: D.chat.map(m => ({ ...m, room: 'team' })), act: D.activity.map(a => ({ ...a })),
  products: D.products.map(p => ({ ...p })), filter: 'all', room: 'team', tab: 'open', ticks: 0
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
if (!S || !S.team) S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: demo still runs */ } };

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => '€' + Number(n).toLocaleString('en-IE');
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const A = id => D.agents[id];
const I = {
  board: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>',
  hire: '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 11-5.7M18 14v6M15 17h6"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7"/>',
  send: '<path d="m4 12 16-8-6 16-2.5-6.5z"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const av = (id, size = '') => id === 'you'
  ? `<span class="av you ${size}" aria-hidden="true">${esc(S.name[0] || 'Y')}</span>`
  : `<span class="av ${A(id).tint} ${size}" aria-hidden="true">${A(id).name[0]}</span>`;
const nameOf = id => id === 'you' ? 'You' : A(id).name;
const openAppr = () => D.approvals.filter(a => !S.appr[a.id] && S.team.includes(a.agent));
const permOf = (ag, p) => (S.perms[ag] || {})[p.id] || p.def;
const permWords = { ask: 'Ask first', tell: 'Act and tell me', quiet: 'Act quietly' };

function toast(text) {
  const t = document.getElementById('toast');
  t.innerHTML = `<div>${esc(text)}</div>`;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.innerHTML = ''; }, 2800);
}
function modal(html) {
  const m = document.getElementById('modal');
  m.innerHTML = html ? `<div class="scrim" data-act="close"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="mt">${html}</div></div>` : '';
  m.querySelector('.dialog button:last-child')?.focus();
}
function say(from, text, room = 'team', to) { S.chat.push({ from, to, text, room, time: now() }); }
function log(agent, text, undo) { S.act.unshift({ agent, text, time: now(), undo }); }

/* ---------- signup ---------- */
function signup() {
  return `<div class="auth"><form class="panel" id="signup" novalidate>
    <img src="assets/channel-lift-logo.svg" alt="Channel Lift" width="149" height="30">
    <h1>Hire your AI commerce team</h1>
    <p class="muted">They run your sales channels. You chat and approve.</p>
    <button type="button" class="btn w100" data-act="signup" style="margin-top:24px">Continue with Google</button>
    <div class="or">or</div>
    <label class="field">Your name<input id="su-name" autocomplete="given-name" value="${esc(S.name)}"></label>
    <label class="field">Work email<input id="su-email" type="email" autocomplete="email" placeholder="you@yourstore.com"></label>
    <button class="btn primary w100" style="margin-top:24px">Create account</button>
    <p class="sample" style="margin-top:16px">Prototype with sample data. Nothing is sent anywhere.</p>
  </form></div>`;
}

/* ---------- setup: a chat with Lifty ---------- */
const reading = ['Reading 248 products', 'Reading 1,312 orders from the last 12 months', 'Checking Google Shopping readiness', 'Looking for sales blockers and profit leaks'];
function setupMsg(m) {
  if (m.from === 'you') return `<div class="msg you"><div class="bubble">${esc(m.text)}</div></div>`;
  let body = m.html || `<p>${esc(m.text)}</p>`;
  if (m.type === 'reading') body = `<p>Reading your store. This takes a minute in real life.</p><div class="steps">${reading.slice(0, S.read).map(r => `<div>${ic('check')}${r}</div>`).join('')}${S.read < reading.length ? `<div class="muted">${reading[S.read]}…</div>` : ''}</div>`;
  return `<div class="msg">${av('lifty')}<div class="body"><div class="who">Lifty<span>Head of Commerce</span></div>${body}</div></div>`;
}
function setupOptions() {
  const sells = ['Outdoor gear and clothing', 'Fashion', 'Home and living', 'Something else'];
  const where = ['Google Shopping', 'Instagram and Facebook', 'eBay', 'Not sure, suggest'];
  switch (S.step) {
    case 0: return `<div class="chips">${sells.map(s => `<button class="chip" data-act="sell" data-v="${s}">${s}</button>`).join('')}</div>`;
    case 1: return `<div class="chips">${where.map(s => `<button class="chip" data-act="where" data-v="${s}" aria-pressed="${S.sells.includes(s)}">${s}</button>`).join('')}</div>
      <div><button class="btn primary" data-act="where-done" ${S.sells.length ? '' : 'disabled'}>Continue</button></div>`;
    case 2: return `<div class="handoff"><img src="assets/shopify-logo.png" alt=""><div><b>Connect your store</b><p class="muted">The one sign-in Lifty can't do for you. You approve read access on Shopify's own page.</p></div>
      <button class="btn primary" data-act="connect">Sign in with Shopify</button></div><p class="sample">Demo: no real sign-in happens.</p>`;
    case 4: return `<div class="actions"><button class="btn primary" data-act="hire-team">Hire this team</button><button class="btn ghost" data-act="change-team">Change the team</button></div>`;
    case 5: return `<div><button class="btn primary" data-act="go-office">Open your office ${ic('arrow')}</button></div>`;
    default: return '';
  }
}
function setup() {
  if (!S.setup.length) S.setup.push({ from: 'lifty', text: `Hi ${S.name}, I'm Lifty, your Head of Commerce. I'll put together a team that runs your sales channels, so you don't have to. What do you sell?` });
  return `<div class="setup"><header><img src="assets/channel-lift-logo.svg" alt="Channel Lift" width="120" height="24"><span class="muted">Setting up your team · prototype</span></header>
    <div class="thread" id="thread"><div class="col">${S.setup.map(setupMsg).join('')}${setupOptions()}</div></div></div>`;
}
const teamProposal = () => `<p>Here is what I found:</p><ul class="find">
  <li><b>236 of 248 products</b> are ready for Google Shopping. 12 need a fix: 8 miss a GTIN, 4 are discontinued.</li>
  <li><b>3 best sellers are out of stock</b> in sizes that sold 41 times last month.</li>
  <li>Costs are known for 190 products, so I can show profit for 77% of your sales.</li></ul>
  <p>I suggest this team to start. They are included in your plan:</p>
  <div class="team-pick">${['gia', 'theo', 'penny'].map(id => `<div class="pick">${av(id)}<div><b>${A(id).name} · ${A(id).role}</b><p class="muted">${A(id).owns}</p></div></div>`).join('')}</div>
  <p class="muted">They fix what they can on their own. Price changes, spending, first publishes, new channels and removing products always wait for you.</p>`;
function runReading() {
  if (S.read >= reading.length) {
    S.step = 4; S.setup.push({ from: 'lifty', html: teamProposal() }); save(); render(); return;
  }
  setTimeout(() => { S.read++; save(); render(); runReading(); }, reduced ? 0 : 800);
}

/* ---------- app shell ---------- */
function shell(view, body) {
  const n = openAppr().length;
  const nav = [['office', 'board', 'Office'], ['approvals', 'check', 'Approvals', n], ['chat', 'chat', 'Team chat'], ['team', 'team', 'Team'], ['hire', 'hire', 'Hire'], ['products', 'box', 'Products'], ['orders', 'cart', 'Orders']];
  return `<div class="shell"><nav class="side" aria-label="Main">
    <div class="logo"><img src="assets/channel-lift-logo.svg" alt="Channel Lift" width="130" height="26"></div>
    <div class="store"><img src="assets/shopify-logo.png" alt="">${esc(D.store.name)}</div>
    ${nav.map(([h, i, t, c]) => `<a class="nav" href="#${h}" ${view === h || (h === 'team' && view === 'agent') ? 'aria-current="page"' : ''}>${ic(i)}<span class="txt">${t}</span>${c ? `<span class="count" aria-label="${c} waiting">${c}</span>` : ''}</a>`).join('')}
    <div class="sep">Your team</div>
    ${S.team.map(id => `<a class="nav ghostnav" href="#agent-${id}">${av(id, 'sm')}<span class="txt">${A(id).name}</span></a>`).join('')}
    <div class="foot"><button class="nav btn ghost ghostnav" data-act="reset">${ic('reset')}<span class="txt">Restart demo</span></button></div>
  </nav><main id="main">${body}</main></div>`;
}
const head = (title, desc, right = '') => `<div class="head"><div><h1>${title}</h1><p>${desc}</p></div>${right}</div>`;

/* ---------- office ---------- */
function taskCard(t) {
  const top = `<div class="top">${av(t.agent, 'sm')}<b>${A(t.agent).name}</b>${t.time ? ` · ${t.time}` : ''}</div>`;
  if (t.status === 'working') return `<div class="task">${top}<p>${esc(t.title)}</p><div class="bar" role="progressbar" aria-label="${esc(t.title)}" aria-valuenow="${t.progress}" aria-valuemin="0" aria-valuemax="100"><i style="width:${t.progress}%"></i></div></div>`;
  if (t.status === 'handoff') return `<div class="task"><div class="top">${av(t.from, 'sm')} → ${av(t.to, 'sm')}<b>${A(t.from).name} to ${A(t.to).name}</b></div><p>${esc(t.title)}</p><span class="muted">${esc(t.note)}</span></div>`;
  return `<div class="task">${top}<p>${esc(t.title)}</p><span class="badge ok">${ic('check').replace('<svg', '<svg width="14" height="14"')}Done</span></div>`;
}
function office() {
  const f = S.filter, by = t => f === 'all' || t.agent === f || t.from === f || t.to === f;
  const lanes = [
    ['Working on', S.tasks.filter(t => t.status === 'working' && by(t)).map(taskCard)],
    ['Waiting for you', openAppr().filter(by).map(a => `<div class="task"><div class="top">${av(a.agent, 'sm')}<b>${A(a.agent).name}</b><span class="badge brand">${a.kind}</span></div><p>${esc(a.title)}</p><a href="#approvals">Review</a></div>`)],
    ['Handed off', S.tasks.filter(t => t.status === 'handoff' && by(t)).map(taskCard)],
    ['Done today', S.tasks.filter(t => t.status === 'done' && by(t)).reverse().map(taskCard)]
  ];
  const working = S.tasks.filter(t => t.status === 'working').length, done = S.tasks.filter(t => t.status === 'done').length, waiting = openAppr().length;
  const sugg = openAppr().filter(a => a.agent === 'lifty');
  return head(`Good morning, ${esc(S.name)}`, 'Your team is at work. You only step in for decisions.', `<a class="btn ai" href="#chat">${ic('spark')}Ask your team</a>`)
    + `<p class="proto">Prototype with sample data: ${esc(D.store.name)} is not a real store.</p>
    <section class="card standup" aria-labelledby="su">${av('lifty', 'lg')}<div><h2 id="su">Daily standup from Lifty</h2>
      <p style="margin-top:6px">Gia fixed the Google price mismatch and paused 3 out-of-stock products. Theo is mapping 31 new products. Penny found why backpack sales dropped and has a price suggestion for you.</p>
      <div class="nums"><a href="#approvals"><b>${waiting}</b>need you</a><span><b>${working}</b>being worked on</span><span><b>${done}</b>done today</span><span><b>3</b>products watched for stock</span></div></div></section>
    ${sugg.length ? `<section aria-labelledby="sg"><h2 id="sg" class="label">Lifty suggests</h2><div class="suggest">${sugg.map(a => `<div class="sug">${av('lifty')}<div class="grow"><b>${esc(a.title)}</b><p class="muted">${esc(a.why)}</p><div class="actions"><button class="btn primary sm" data-act="approve" data-id="${a.id}">Approve</button><a class="btn ghost sm" href="#approvals">See details</a></div></div></div>`).join('')}</div></section>` : ''}
    <section aria-labelledby="bd" style="display:grid;gap:12px"><div class="head"><h2 id="bd">Team board</h2>
      <div class="filters" role="group" aria-label="Show work of">${['all', ...S.team].map(id => `<button class="chip" data-act="filter" data-v="${id}" aria-pressed="${f === id}">${id === 'all' ? 'Everyone' : A(id).name}</button>`).join('')}</div></div>
      <div class="board">${lanes.map(([t, cards]) => `<div class="lane"><h2>${t}<span>${cards.length}</span></h2>${cards.join('') || '<p class="muted">Nothing here</p>'}</div>`).join('')}</div></section>
    <div class="cols"><section class="kpis" aria-label="At a glance">${D.kpis.map(k => `<div class="card kpi"><div class="muted">${k.label}</div><b>${k.value}</b><div class="muted">${k.change}</div></div>`).join('')}</section>
      <section class="card" aria-labelledby="ac"><h2 id="ac">What the team did</h2><div class="feed" style="margin-top:8px">${actList(S.act.slice(0, 6))}</div></section></div>`;
}
function actList(list) {
  return list.map(a => { const i = S.act.indexOf(a); return `<div class="act">${av(a.agent, 'sm')}<div class="grow">${a.undone ? `<s>${esc(a.text)}</s> <span class="muted">Undone by you</span>` : `<b>${A(a.agent).name}</b> ${esc(a.text)}`}<div class="muted">${a.time}</div></div>${a.undo && !a.undone ? `<button class="btn ghost sm" data-act="undo" data-i="${i}" aria-label="Undo: ${esc(a.text)}">${ic('undo')}Undo</button>` : ''}</div>`; }).join('') || '<p class="muted">Nothing yet</p>';
}

/* ---------- approvals ---------- */
function apCard(a) {
  const st = S.appr[a.id];
  return `<article class="card ap"><div class="hd">${av(a.agent)}<div class="grow"><div class="muted">${A(a.agent).name} · ${A(a.agent).role}</div><h2>${esc(a.title)}</h2></div>
    ${st ? `<span class="badge ${st.v === 'approved' ? 'ok' : ''}">${st.v === 'approved' ? 'Approved' : 'Rejected'} · ${st.time}</span>` : `<span class="badge brand">${a.kind}</span>`}</div>
    <p>${esc(a.why)}</p>
    <div class="tbl scroll"><table><thead><tr><th></th><th>Now</th><th>After</th></tr></thead><tbody>${a.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td><b>${esc(r[2])}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="checks"><div>${ic('lock')}${esc(a.lock)}</div><div>${ic('undo')}${esc(a.undo)}</div></div>
    ${st ? '' : `${a.always ? `<label class="check"><input type="checkbox" id="always-${a.id}"> Let ${A(a.agent).name} do this without asking next time</label>` : ''}
    <div class="actions"><button class="btn primary" data-act="approve" data-id="${a.id}">Approve</button><button class="btn" data-act="reject" data-id="${a.id}">Reject</button><span class="sp"></span><a class="btn ghost" href="#chat" data-act="ask" data-id="${a.id}">Ask ${A(a.agent).name}</a></div>`}
  </article>`;
}
function approvals() {
  const open = openAppr(), done = D.approvals.filter(a => S.appr[a.id]);
  const list = S.tab === 'open' ? open : done;
  return head('Approvals', 'Everything your team needs you to decide, in one place.')
    + `<div class="tabs" role="tablist"><button class="tab" role="tab" data-act="tab" data-v="open" aria-selected="${S.tab === 'open'}">Waiting for you (${open.length})</button><button class="tab" role="tab" data-act="tab" data-v="done" aria-selected="${S.tab === 'done'}">Decided (${done.length})</button></div>
    <div class="appr">${list.map(apCard).join('') || `<div class="card empty">${ic('check').replace('<svg', '<svg width="40" height="40"')}<h2>${S.tab === 'open' ? 'Nothing waits for you' : 'No decisions yet'}</h2><p class="muted">${S.tab === 'open' ? 'Your team is working. New decisions show up here.' : 'What you approve or reject shows up here.'}</p></div>`}</div>`;
}
function hireAgent(id, quiet) {
  if (S.team.includes(id)) return;
  const g = A(id);
  S.team.push(id);
  S.tasks.push({ id: 'h' + id, agent: id, title: g.first.title, status: 'working', progress: g.first.progress, done: `Finished: ${g.first.title.toLowerCase()}.` });
  say(id, `Hi everyone, I'm ${g.name}, the new ${g.role}. I'm starting with: ${g.first.title.toLowerCase()}.`);
  if (/sign-in/.test(g.needs)) say(id, `${S.name}, I need one thing from you: ${g.needs.toLowerCase()}. I'll send you the link in Approvals when you're ready.`);
  say('lifty', `Welcome ${g.name}. Gia, please share the Google feed fixes with ${g.name} so we don't do the work twice.`);
  log('lifty', `Hired ${g.name} (${g.role}) after your approval`);
  D.approvals.filter(a => a.hire === id && !S.appr[a.id]).forEach(a => { S.appr[a.id] = { v: 'approved', time: now() }; });
  if (!quiet) toast(`${g.name} joined your team`);
}
function decide(id, ok) {
  const a = D.approvals.find(x => x.id === id);
  S.appr[id] = { v: ok ? 'approved' : 'rejected', time: now() };
  if (!ok) { say(a.agent, a.agent === 'lifty' ? `Understood. I'll only bring this up again if the numbers change.` : `Understood, I won't do it. I'll keep watching.`); toast('Rejected. The team knows.'); return; }
  const p = name => S.products.find(x => x.name === name);
  if (a.effect === 'publish') { say('gia', 'The Google feed is live with 236 products. Google usually reviews new products within 3 days. I will report anything it rejects.'); log('gia', 'Published the Google feed: 236 products'); }
  if (a.effect === 'price') { p('Alpine 30L backpack').price = 119; say('penny', 'Alpine 30L backpack is now €119 in your store and on Google. I will compare sales in 14 days.'); log('penny', 'Changed Alpine 30L backpack to €119', true); }
  if (a.effect === 'fill') {
    p('Classic hiking cap').google = 'Active'; log('theo', 'Filled the missing color on 18 products', true);
    if (document.getElementById('always-' + id)?.checked) { (S.perms.theo ||= {}).attributes = 'tell'; say('theo', 'Done, colors are filled. From now on I fill missing attributes and tell you afterwards.'); }
    else say('theo', 'Done, colors are filled on 18 products. Gia is re-sending them to Google.', 'team');
  }
  if (a.effect === 'remove') { p('Sleeping bag −5 °C').google = 'Removed'; say('gia', 'Removed the 4 discontinued products from Google.'); log('gia', 'Removed 4 discontinued products from Google'); }
  if (a.effect === 'hire') { hireAgent(a.hire, true); if (a.hire === 'mika') log('lifty', 'Added Meta Shop as a channel'); }
  toast('Approved. The team is on it.');
}

/* ---------- chat ---------- */
function line(m) {
  return `<div class="line">${av(m.from)}<div><div class="who">${nameOf(m.from)}<span>${m.time}</span>${m.to ? ` <span class="handto">to ${nameOf(m.to)}</span>` : ''}</div><p class="txt">${esc(m.text)}</p></div></div>`;
}
const roomMsgs = () => S.chat.filter(m => m.room === S.room);
function chat() {
  const r = S.room, title = r === 'team' ? 'Team' : `${A(r).name} · ${A(r).role}`;
  return head('Team chat', 'Talk to the whole team, or to one employee directly.')
    + `<div class="chatwrap"><div class="rooms" role="list">
      <button class="room" role="listitem" data-act="room" data-v="team" aria-current="${r === 'team'}"><span class="hash">#</span>Team</button>
      ${S.team.map(id => `<button class="room" role="listitem" data-act="room" data-v="${id}" aria-current="${r === id}">${av(id, 'sm')}${A(id).name}</button>`).join('')}</div>
      <section class="convo" aria-label="${esc(title)}"><div class="ch">${r === 'team' ? '<b># Team</b><span class="muted">Everyone, including you</span>' : `${av(r, 'sm')}<b>${title}</b>`}</div>
      <div class="msgs" id="msgs" aria-live="polite">${roomMsgs().map(line).join('') || '<p class="muted">Say hello. They answer right away.</p>'}</div>
      <form class="composer" id="composer"><input id="say" aria-label="Message" autocomplete="off" placeholder="${r === 'team' ? 'Message the team, or @Gia, @Theo…' : `Message ${A(r).name}…`}">
      <button class="btn primary" aria-label="Send">${ic('send')}</button></form></section></div>`;
}
function reply(to, text, room) {
  const rules = D.replies[to] || [];
  const hit = rules.find(([re]) => re.test(text));
  if (hit) return say(to, hit[1], room);
  say(to, `On it. I've put "${text.slice(0, 60)}" on my board and will post here when it's done.`, room);
  S.tasks.push({ id: 'u' + Date.now(), agent: to, title: text.slice(0, 80), status: 'working', progress: 5, done: `Done: "${text.slice(0, 60)}". Details are in the activity log.` });
}
function paintMsgs() {
  const m = document.getElementById('msgs');
  if (!m) return;
  m.innerHTML = roomMsgs().map(line).join('');
  m.scrollTop = m.scrollHeight;
}

/* ---------- team, profile, hire ---------- */
function statusOf(id) {
  if (openAppr().some(a => a.agent === id)) return '<span class="badge brand"><span class="dot"></span>Waiting for you</span>';
  const w = S.tasks.find(t => t.agent === id && t.status === 'working');
  return w ? `<span class="badge ok"><span class="dot"></span>Working</span>` : '<span class="badge">Watching</span>';
}
function team() {
  return head('Your team', 'Each employee owns one job. Open one to see their work and set what they may do on their own.', `<a class="btn primary" href="#hire">${ic('hire')}Hire an employee</a>`)
    + `<div class="grid">${S.team.map(id => { const g = A(id), w = S.tasks.find(t => t.agent === id && t.status === 'working'), d = S.tasks.filter(t => t.agent === id && t.status === 'done').length + S.act.filter(a => a.agent === id).length;
      return `<a class="card emp" href="#agent-${id}"><div class="hd">${av(id, 'lg')}<div><h2>${g.name}</h2><div class="muted">${g.role}</div></div></div>${statusOf(id)}
        <p class="muted">${w ? `Now: ${esc(w.title)}` : esc(g.owns)}</p><div class="stat"><span><b>${d}</b> done this week</span><span>${g.core ? 'Included in plan' : `$${g.price} a month`}</span></div></a>`; }).join('')}</div>`;
}
function agent(id) {
  const g = A(id);
  if (!g) return team();
  const hired = S.team.includes(id);
  const tasks = S.tasks.filter(t => t.agent === id && t.status !== 'done');
  return `<a href="#team" class="muted">← Team</a>
    <div class="card prof">${av(id, 'lg')}<div class="grow"><h1>${g.name}</h1><p class="muted">${g.role} · ${g.core ? 'Included in your plan' : `$${g.price} a month`}</p></div>
      ${hired ? `${statusOf(id)}<button class="btn" data-act="dm" data-v="${id}">${ic('chat')}Message ${g.name}</button>${g.core ? '' : `<button class="btn ghost" data-act="fire" data-v="${id}">Let go</button>`}` : `<button class="btn primary" data-act="hire" data-v="${id}">Hire for $${g.price} a month</button>`}</div>
    <div class="two"><div style="display:grid;gap:24px">
      <section class="card"><h2>Job</h2><p style="margin-top:8px">${g.owns}</p></section>
      <section class="card" aria-labelledby="pm"><h2 id="pm">What ${g.name} may do</h2><p class="muted" style="margin:4px 0 8px">Locked actions always wait for you, whatever you set.</p>
        ${g.perms.map(p => `<div class="perm"><span>${p.label}</span>${p.locked ? `<span class="locked">${ic('lock')}Always asks you</span>` : `<div class="seg" role="radiogroup" aria-label="${esc(p.label)}">${Object.entries(permWords).map(([v, w]) => `<label><input type="radio" name="p-${id}-${p.id}" value="${v}" data-agent="${id}" data-perm="${p.id}" ${permOf(id, p) === v ? 'checked' : ''}><span>${w}</span></label>`).join('')}</div>`}</div>`).join('')}</section>
    </div><div style="display:grid;gap:24px">
      <section class="card"><h2>Working on</h2><div style="display:grid;gap:12px;margin-top:12px">${tasks.map(taskCard).join('') || '<p class="muted">Nothing right now. Watching for changes.</p>'}</div></section>
      <section class="card"><h2>Activity</h2><div class="feed" style="margin-top:8px">${actList(S.act.filter(a => a.agent === id))}</div></section>
    </div></div>`;
}
function hire() {
  return head('Hire an AI employee', 'Add a specialist to your team. Billed monthly, cancel any time.')
    + `<p class="proto">Sample prices. Nothing is charged in this prototype.</p>
    <section><h2 class="label">Included in your plan</h2><div class="filters">${D.core.map(id => `<a class="chip" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none" href="#agent-${id}">${av(id, 'sm')}${A(id).name} · ${A(id).role}</a>`).join('')}</div></section>
    <div class="grid">${D.market.map(id => { const g = A(id), h = S.team.includes(id), rec = D.recommended[id];
      return `<article class="card emp"><div class="hd">${av(id, 'lg')}<div><h2>${g.name}</h2><div class="muted">${g.role}</div></div></div>
        ${rec ? `<span class="badge brand">${ic('spark').replace('<svg', '<svg width="14" height="14"')}Lifty recommends: ${esc(rec)}</span>` : ''}
        <ul>${g.does.map(x => `<li>${x}</li>`).join('')}</ul><p class="muted">Needs: ${g.needs}</p>
        <div class="actions"><span class="price">$${g.price}<span> a month</span></span><span class="sp"></span>${h ? `<span class="badge ok">On your team</span>` : `<button class="btn primary" data-act="hire" data-v="${id}">Hire ${g.name}</button>`}<a class="btn ghost" href="#agent-${id}">Profile</a></div></article>`; }).join('')}</div>`;
}

/* ---------- store data ---------- */
function products() {
  const g = s => s === 'Active' ? 'ok' : /Paused|Removed|Discontinued/.test(s) ? '' : 'warn';
  return head('Products', `Showing 12 of ${D.store.products} products. Your team keeps these in shape.`)
    + `<div class="card scroll" style="padding:0"><table><thead><tr><th>Product</th><th>Stock</th><th>Price</th><th>Profit per sale</th><th>Google</th><th>Team note</th></tr></thead><tbody>
    ${S.products.map(p => `<tr><td><b style="color:var(--navy)">${esc(p.name)}</b><div class="muted">${p.sku}</div></td><td>${p.stock ? p.stock : '<span style="color:var(--bad)">Out of stock</span>'}</td><td>${eur(p.price)}</td><td>${p.cost ? eur(p.price - p.cost) : '<span class="muted">No cost</span>'}</td><td><span class="badge ${g(p.google)}">${p.google}</span></td><td class="muted">${p.note || ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function orders() {
  return head('Orders', 'The latest orders from every channel.')
    + `<div class="card scroll" style="padding:0"><table><thead><tr><th>Order</th><th>When</th><th>Channel</th><th>Items</th><th>Total</th><th>Profit</th></tr></thead><tbody>
    ${D.orders.map(o => `<tr><td><b style="color:var(--navy)">${o.id}</b></td><td>${o.time}</td><td>${o.channel}</td><td>${o.items}</td><td>${eur(o.total)}</td><td>${o.profit == null ? '<span class="muted">No cost</span>' : eur(o.profit)}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- router ---------- */
function currentView() {
  let h = location.hash.slice(1);
  if (!S.signed) return 'signup';
  if (S.step < 6) return 'setup';
  if (h.startsWith('agent-')) return 'agent';
  return ['office', 'approvals', 'chat', 'team', 'hire', 'products', 'orders'].includes(h) ? h : 'office';
}
function render() {
  const v = currentView();
  const views = { office, approvals, chat, team, hire, products, orders, agent: () => agent(location.hash.slice(7)) };
  if (v === 'signup') app.innerHTML = signup();
  else if (v === 'setup') { app.innerHTML = setup(); const t = document.getElementById('thread'); t.scrollTop = t.scrollHeight; }
  else app.innerHTML = shell(v, views[v]());
  if (v === 'chat') paintMsgs();
  document.title = `${{ signup: 'Sign up', setup: 'Set up your team', office: 'Office', approvals: 'Approvals', chat: 'Team chat', team: 'Team', hire: 'Hire', products: 'Products', orders: 'Orders', agent: 'Team' }[v]} · Channel Lift AI team`;
}

/* ---------- events ---------- */
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'signup') { S.name = document.getElementById('su-name').value.trim() || 'Ada'; S.signed = true; save(); location.hash = 'setup'; render(); }
  if (e.target.id === 'composer') {
    const inp = document.getElementById('say'), text = inp.value.trim();
    if (!text) return;
    const room = S.room;
    const mention = S.team.find(id => text.toLowerCase().includes('@' + A(id).name.toLowerCase()));
    const to = room === 'team' ? (mention || 'lifty') : room;
    say('you', text, room, room === 'team' && mention ? mention : undefined);
    inp.value = ''; save(); paintMsgs();
    setTimeout(() => { reply(to, text, room); save(); paintMsgs(); }, reduced ? 100 : 900);
  }
});
app.addEventListener('change', e => {
  const r = e.target;
  if (r.dataset.perm) { (S.perms[r.dataset.agent] ||= {})[r.dataset.perm] = r.value; save(); toast(`${A(r.dataset.agent).name}: ${permWords[r.value].toLowerCase()}`); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, v, id } = b.dataset;
  if (act === 'close' && e.target !== b) return;
  const go = () => { save(); render(); };
  switch (act) {
    case 'signup': S.signed = true; go(); break;
    case 'sell': S.setup.push({ from: 'you', text: v }, { from: 'lifty', text: 'Good. Where do you want to sell more? Pick as many as you like.' }); S.step = 1; go(); break;
    case 'where': S.sells = S.sells.includes(v) ? S.sells.filter(x => x !== v) : [...S.sells, v]; go(); break;
    case 'where-done': S.setup.push({ from: 'you', text: S.sells.join(', ') }, { from: 'lifty', text: 'Got it. First I need to read your store. Connect it once and the team takes it from there.' }); S.step = 2; go(); break;
    case 'connect': S.setup.push({ from: 'you', text: `Connected ${D.store.name}` }, { from: 'lifty', type: 'reading' }); S.step = 3; go(); runReading(); break;
    case 'change-team': modal(`<h2 id="mt">Change the team</h2><p>In the full product you can swap or add employees here. The demo keeps Gia, Theo and Penny so you can see them work.</p><div class="actions"><button class="btn primary" data-act="close">OK</button></div>`); break;
    case 'hire-team': S.setup.push({ from: 'you', text: 'Hire this team' }, { from: 'lifty', text: `Done. Gia, Theo and Penny have started and already found work. You'll hear from me each morning, and from them only when they need a decision.` }); S.step = 5; go(); break;
    case 'go-office': S.step = 6; location.hash = 'office'; go(); break;
    case 'filter': S.filter = v; go(); break;
    case 'approve': decide(id, true); go(); break;
    case 'reject': decide(id, false); go(); break;
    case 'ask': { const a = D.approvals.find(x => x.id === id); S.room = a.agent; save(); break; }
    case 'tab': S.tab = v; go(); break;
    case 'room': S.room = v; go(); document.getElementById('say')?.focus(); break;
    case 'dm': S.room = v; save(); location.hash = 'chat'; break;
    case 'undo': { const a = S.act[+b.dataset.i]; a.undone = true; say(a.agent, `Undone as you asked: ${a.text.toLowerCase()}.`); toast('Undone'); go(); break; }
    case 'hire': { const g = A(v); modal(`<h2 id="mt">Hire ${g.name} for $${g.price} a month?</h2><p>${g.owns}</p><p class="muted">Billed monthly with your plan. Cancel any time. Prototype: nothing is charged.</p><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="hire-ok" data-v="${v}">Hire ${g.name}</button></div>`); break; }
    case 'hire-ok': modal(''); hireAgent(v); go(); break;
    case 'fire': { const g = A(v); modal(`<h2 id="mt">Let ${g.name} go?</h2><p>${g.name} stops working today and the monthly charge ends with this month. Their past work stays.</p><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="fire-ok" data-v="${v}">Let ${g.name} go</button></div>`); break; }
    case 'fire-ok': modal(''); S.team = S.team.filter(x => x !== v); S.tasks = S.tasks.filter(t => t.agent !== v); say('lifty', `${A(v).name} has left the team. I moved their open work back to the board.`); location.hash = 'team'; go(); break;
    case 'close': modal(''); break;
    case 'reset': modal(`<h2 id="mt">Restart the demo?</h2><p>This clears what you did in this prototype and starts again from sign-up.</p><div class="actions"><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="reset-ok">Restart</button></div>`); break;
    case 'reset-ok': modal(''); S = fresh(); location.hash = ''; go(); break;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') modal(''); });
addEventListener('hashchange', render);

/* ---------- the team keeps working while you watch ---------- */
setInterval(() => {
  if (currentView() === 'signup' || currentView() === 'setup') return;
  S.ticks++;
  let changed = false;
  S.tasks.filter(t => t.status === 'working').forEach(t => {
    t.progress = Math.min(100, t.progress + 6 + Math.round(Math.random() * 10));
    changed = true;
    if (t.progress >= 100) { t.status = 'done'; t.time = now(); say(t.agent, t.done); log(t.agent, t.title); }
  });
  const h = S.tasks.find(t => t.id === 't4' && t.status === 'handoff');
  if (h && S.ticks > 5) {
    say('theo', '@Gia GTINs are filled for 8 products from the supplier sheet. Back to you.', 'team', 'gia');
    Object.assign(h, { status: 'working', agent: 'gia', title: 'Send 8 products with new GTINs to Google', progress: 20, done: 'Sent 8 products with GTINs. 244 of 248 products are ready now.' });
    changed = true;
  }
  if (!changed) return;
  save();
  const v = currentView();
  if (['office', 'team'].includes(v)) render();
  if (v === 'chat') paintMsgs();
}, 4000);

render();
if (S.step === 3) runReading();
}
