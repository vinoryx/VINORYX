import { withIphoneAppHead } from './iphone-app.mjs';

const labels = {
  all: 'All',
  pending: 'Pending',
  approved: 'Approved',
  denied: 'Denied',
  revoked: 'Revoked',
};

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function localPath(value) {
  return typeof value === 'string' && /^\/(?!\/)/.test(value) && !/[\\\u0000-\u001f]/.test(value)
    ? value : '/members';
}

const styles = `
:root{color-scheme:dark;--bg:#0c1119;--panel:#172130;--muted:#b7c5d8;--line:#455a74;--ice:#8dd9ff;--strong:#f1f6fd;--red:#ed1539;--mono:ui-monospace,SFMono-Regular,Consolas,monospace;--carbon:repeating-linear-gradient(132deg,#ffffff03 0 1px,transparent 1px 5px),repeating-linear-gradient(42deg,#00000024 0 2px,transparent 2px 6px)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--strong);font:16px/1.55 Inter,Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit} button,a{touch-action:manipulation} a:focus-visible,button:focus-visible{outline:3px solid var(--ice);outline-offset:4px}
.skip{position:absolute;left:8px;top:-100px;background:var(--ice);color:#091110;padding:.5rem 1rem;z-index:2}.skip:focus{top:8px}
nav,main,footer{max-width:1120px;margin:auto;padding-inline:clamp(18px,5vw,65px)}
header{border-bottom:1px solid var(--line)}nav{min-height:77px;display:flex;align-items:center;justify-content:space-between;gap:15px}
.brand{display:inline-flex;align-items:center;gap:.68rem;text-decoration:none;font-size:1rem;font-weight:800;letter-spacing:.22em}
.mark{display:inline-block;position:relative;width:27px;height:24px}.mark:before,.mark:after{content:"";position:absolute;top:2px;width:8px;height:20px;background:var(--ice);transform:skew(27deg)}.mark:before{left:5px}.mark:after{right:5px;transform:skew(-27deg)}
.navlinks{display:flex;align-items:center;gap:clamp(.65rem,3vw,1.7rem)}.navlinks a,footer a{font-size:.85rem;text-decoration:none;color:var(--muted)}.navlinks a:hover,footer a:hover{color:var(--ice)}
main{min-height:calc(100svh - 155px);padding-top:clamp(3rem,9vh,6rem);padding-bottom:5rem}
.kicker{display:flex;gap:10px;align-items:center;font:600 .7rem/1.5 var(--mono);text-transform:uppercase;letter-spacing:.13em;color:var(--ice);margin:0 0 16px}
.kicker:before{content:"";width:25px;height:2px;background:var(--ice)}
h1,h2,p{margin-top:0}h1{font-size:clamp(2.3rem,6.2vw,4.75rem);line-height:1.02;letter-spacing:-.061em;margin-bottom:16px;text-wrap:balance}h2{font-size:clamp(1.25rem,2.4vw,1.7rem);line-height:1.2;letter-spacing:-.04em;margin:0 0 .6rem}
.lead,.muted,.copy{color:var(--muted)}.lead{max-width:46rem;font-size:1.06rem;line-height:1.6}
.panel{margin-top:2.1rem;background:linear-gradient(115deg,#182125,var(--panel) 72%);border:1px solid var(--line);border-radius:14px}
.memberpanel{max-width:760px;padding:clamp(22px,4vw,38px)}
.panelHead{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.2rem}.panelHead h2{margin:0}
.status{display:inline-flex;align-items:center;gap:.45rem;font:500 .72rem/1.4 var(--mono);padding:.37rem .65rem;border:1px solid #414b4e;border-radius:999px;white-space:nowrap;color:#cbd4d4}
.status:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.status.approved,.status.owner{color:var(--ice);border-color:#3e6764}.status.pending{color:#f1d59e;border-color:#66583e}.status.denied,.status.revoked{color:#f1b5ab;border-color:#6a4844}
.copy{max-width:39rem}.account{margin-top:1.6rem;padding-top:1rem;border-top:1px solid var(--line);font-size:.85rem;color:var(--muted);overflow-wrap:anywhere}.account span{color:var(--strong)}
.actions,.rowActions,.pager{display:flex;align-items:center;flex-wrap:wrap;gap:.65rem}.actions{margin:1.5rem 0 0}
form{margin:0}.btn{display:inline-flex;justify-content:center;align-items:center;gap:.6rem;min-height:43px;padding:.65rem 1.05rem;border:1px solid var(--line);border-radius:7px;background:transparent;color:var(--strong);font:600 .9rem/1.25 Inter,Arial,sans-serif;text-decoration:none;cursor:pointer}.btn:hover{border-color:var(--ice)}.btn.primary{background:var(--ice);color:#0e2120;border-color:transparent}.btn.primary:hover{background:#c2fff8}.arrow{font-size:1.08em}
.tabs{display:flex;gap:.45rem;flex-wrap:wrap;margin:2rem 0 1rem}.tab{display:inline-flex;align-items:center;gap:.48rem;border-radius:7px;border:1px solid var(--line);padding:.55rem .78rem;font-size:.86rem;text-decoration:none;color:var(--muted)}.tab:hover{border-color:#657776}.tab[aria-current=page]{color:var(--ice);border-color:#54817e;background:#172523}.tab span{font:.71rem var(--mono);color:inherit}
.managepanel{margin:0;overflow:hidden}.row{display:grid;grid-template-columns:minmax(165px,1.5fr) minmax(96px,.6fr) auto;align-items:center;gap:1rem;padding:1.08rem 1.2rem}.row+.row{border-top:1px solid var(--line)}.row a{text-decoration:none}.email{font-weight:600;overflow-wrap:anywhere}.date{font-size:.77rem;color:var(--muted);margin:.18rem 0 0}.rowActions{justify-content:flex-end}.rowActions button{min-height:36px;font-size:.79rem;padding:.45rem .7rem}
.empty{padding:2.2rem 1.5rem}.empty p,.empty h2{margin-bottom:.35rem}.notice{margin:1rem 0;color:var(--ice)}.pager{margin-top:1.2rem}.pager span{font-size:.83rem;color:var(--muted)}
.invitebox{max-width:760px;padding:clamp(20px,3.5vw,34px)}.invitebox h2{margin-bottom:.8rem}.field{display:block;font-weight:650;font-size:.88rem;margin-bottom:.45rem}.fieldrow{display:flex;align-items:stretch;flex-wrap:wrap;gap:.6rem}.fieldrow input{flex:1 1 17rem;min-width:0;border:1px solid #465558;border-radius:7px;background:#0a1012;color:var(--strong);font:inherit;padding:.65rem .8rem}.fieldrow input:focus-visible{outline:2px solid var(--ice);outline-offset:2px}.fieldrow input[readonly]{font:.8rem/1.5 var(--mono)}.fineprint{margin:.75rem 0 0;color:var(--muted);font-size:.83rem}.section-title{margin:2.2rem 0 .8rem}.actions [hidden],.invitebox [hidden]{display:none}.invite-steps{padding-left:1.2rem;color:var(--muted);margin:0 0 1.15rem}.invite-steps li+li{margin:.35rem 0}.invite-row{grid-template-columns:minmax(0,1fr) auto}.invite-row form{justify-self:end}.invite-row .btn{font-size:.82rem;padding-inline:.8rem}
.tool-heading{display:flex;gap:14px;align-items:center}.tool-symbol{display:grid;place-items:center;flex-shrink:0;width:42px;height:42px;border:1px solid #467875;border-radius:11px;color:var(--ice);font:700 24px var(--mono)}.tool-heading h2{margin:0}.tools-note{border-top:1px solid var(--line);padding-top:14px;margin-top:20px;font-size:.83rem;color:var(--muted)}
.workspace-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;align-items:start}.workspace-grid>.memberpanel{max-width:none;padding:26px}.workspace-grid .btn{font-size:.83rem}.workspace-grid .actions{gap:8px}@media(max-width:900px){.workspace-grid{display:block}}
footer{min-height:72px;display:flex;align-items:center;justify-content:space-between;gap:1rem;border-top:1px solid var(--line);font:.72rem var(--mono);color:var(--muted)}
@media(max-width:600px){nav{min-height:64px}.navlinks a{font-size:.78rem}.brand{font-size:.89rem;gap:.4rem}.row{grid-template-columns:minmax(0,1fr) auto;gap:.65rem}.rowActions{grid-column:1/-1;justify-content:flex-start}.memberpanel{border-radius:10px}.tabs{gap:.35rem}.tab{padding:.42rem .58rem}.panelHead{align-items:flex-start}.row{padding:1rem}.btn{min-height:44px}.rowActions button{min-height:40px}}
/* R5.10.24: member and account pages share the program's automotive finish. */
body{background:linear-gradient(150deg,#1b2636 0,#0c1119 42%,#121c2a 100%)}
header{position:relative;background-color:#090d14;background-image:var(--carbon);border-top:4px solid var(--red);border-bottom:1px solid #96a7be;box-shadow:0 3px 0 #26364b,0 12px 28px #0003}
header::after{content:"";position:absolute;right:8%;bottom:-1px;width:160px;height:2px;background:linear-gradient(90deg,transparent,#38c2ff,#e5f6ff);pointer-events:none}
.brand{color:#f6f9fe}.mark:before,.mark:after{background:linear-gradient(#d8efff,#69b9ee)}
.navlinks a,footer a{font-size:.875rem}.kicker{font-size:.875rem;color:#afdfff;letter-spacing:.1em}.kicker:before{height:3px;background:var(--red)}
h1{font-weight:750;letter-spacing:-.05em}h2{letter-spacing:-.025em}
.panel{background:linear-gradient(125deg,#223147,#141f2f);border:1px solid #5a718f;box-shadow:inset 0 1px #f0f6ff1f,0 18px 50px #0003;border-radius:12px}
.panelHead{padding-bottom:18px;border-bottom:1px solid #526781}
.memberpanel .copy{font-size:1rem;line-height:1.65}
.status{font-size:.875rem;border-color:#637990}.status.owner{background:#1b3853;color:#b6e8ff;border-color:#6695b9}.status.approved{color:#b4edda;background:#1d3e38;border-color:#4b8b76}
.btn{border-radius:6px;background:linear-gradient(145deg,#2b3b51,#19283c);border-color:#617c9b;box-shadow:inset 0 1px #ffffff1a;color:#f2f7ff}
.btn:hover{background:#294a68;border-color:#8dd9ff}.btn.primary{color:#fff;background:linear-gradient(145deg,#1878c9,#075a9f);border-color:#78cfff;box-shadow:inset 0 1px #d2efff44,0 4px 12px #0002}.btn.primary:hover{background:linear-gradient(145deg,#0f72bf,#075eaa)}
.btn .arrow{display:none}.tab{background:#152234}.tab[aria-current=page]{background:#153a5b;border-color:#64bce9;color:#c4ebff;box-shadow:inset 0 -2px #4ac4ff}
.tool-symbol{background:linear-gradient(140deg,#304b69,#14283f);border-color:#739abc;color:#b1e4ff;border-radius:8px}
.fieldrow input{background:#0c1624;border-color:#58718f;color:#f1f7ff}.fineprint,.account,.tools-note,.date{font-size:.875rem}.rowActions button{font-size:.875rem}
.invite-steps{line-height:1.7}.invitebox .field{font-size:.95rem}.row+.row{border-color:#455a74}
footer{font-size:.8rem;border-color:#4c637f}
@media(max-width:600px){.navlinks a{font-size:.875rem}.memberpanel{padding:23px}.panelHead{gap:12px}.status{font-size:.8rem}.workspace-grid>.memberpanel{padding:23px}}
/* Atelier appearance. All account, invitation and access behavior is unchanged. */
:root{--bg:#090b0e;--panel:#18232f;--muted:#b6c7d6;--line:#475b6b;--ice:#a5daec;--strong:#f5f6f8;--carbon:none}
body{background:#090b0e;font-family:"Helvetica Neue",Arial,sans-serif}
header{background:#0d1116;border-top-color:transparent;border-bottom-color:#39434e;box-shadow:none}
header::after{background:transparent}
.brand{color:#f5f6f8;font-weight:700}.mark:before,.mark:after{background:#d5eaf3}
.kicker{color:#b8cbd8;font-family:"Helvetica Neue",Arial,sans-serif;font-weight:500}
.kicker:before{background:#a5daec}
h1{font-weight:500}h2{font-weight:600}
.panel{background:#18232f;border-color:#475b6b;box-shadow:none}
.panelHead{border-bottom-color:#475b6b}
.status{border-color:#637b8b}.status.owner{background:#1e3445;color:#c0e1ed;border-color:#64899f}
.btn{background:#23313e;border-color:#617b8e;color:#eef4f9;box-shadow:none;font-family:"Helvetica Neue",Arial,sans-serif;font-weight:600}
.btn:hover{background:#2b4153;border-color:#a5daec}
.btn.primary{background:#f5f6f8;border-color:#f5f6f8;color:#101317;box-shadow:none}
.btn.primary:hover{background:#cfeaf3;border-color:#cfeaf3;color:#101317}
.tab{background:#172736}.tab[aria-current=page]{background:#213d51;border-color:#8fb8cb;color:#d9eef7;box-shadow:inset 0 -2px #a5daec}
.tool-symbol{background:#213748;border-color:#7295aa;color:#b8dbe9;box-shadow:none}
.fieldrow input{background:#0e1720;border-color:#5a7183;color:#f1f6fa}
.row+.row{border-color:#475b6b}footer{border-color:#39434e}
.studio-entry{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);align-items:stretch;overflow:hidden;border:1px solid #52636c;border-radius:14px;background:#141e25}
.entry-intro{position:relative;isolation:isolate;min-height:29rem;padding:clamp(1.4rem,3.3vw,3.5rem);background:#101921;color:#f4f7f9}
.entry-intro::before{position:absolute;inset:0;z-index:-1;content:"";background:linear-gradient(180deg,#0b141dcc 7%,#101a2360 45%,transparent 70%),url('/vx-studio.webp') center 72%/cover no-repeat}
.entry-intro h1{margin:0 0 .9rem;font-size:clamp(2.7rem,5vw,5rem)}
.entry-intro>p:not(.kicker){max-width:26rem;color:#e1e9ed;font-size:1.08rem}
.entry-access{align-self:center;padding:clamp(1.4rem,3.3vw,3rem)}
.entry-access .btn{margin:.5rem 0 1.35rem}
.entry-request{display:inline-block;margin-left:.65rem;text-underline-offset:4px}.entry-access details{border-top:1px solid #52616b;padding-top:1rem;color:#c0cdd4}
.entry-access summary{cursor:pointer;font-size:.95rem;color:#e5eff2}.entry-access details p{margin:.6rem 0 0}
@media(max-width:720px){.studio-entry{grid-template-columns:1fr}.entry-intro{min-height:18rem}.entry-intro::before{background-position:center 66%}}


`;

function shell(title, body, signedIn = false, invitesPage = false) {
  return withIphoneAppHead(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${escape(title)} · VINORYX</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><style>${styles}</style>${invitesPage ? '<script defer src="/invitations.js?v=20261118-admin"></script>' : ''}</head><body><a class="skip" href="#main">Skip to content</a><header><nav aria-label="Main"><a class="brand" href="/" aria-label="VINORYX home"><span class="mark" aria-hidden="true"></span>VINORYX</a><div class="navlinks"><a href="/showcase">Showcase</a><a href="/install">Install app</a>${signedIn ? '<a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>' : ''}</div></nav></header><main id="main">${body}</main><footer><span>VINORYX</span><div class="navlinks"><a href="/THIRD-PARTY-NOTICES.txt">Software notices</a><a href="/showcase">Back to showcase</a></div></footer></body></html>`);
}

function badge(status, label) {
  return `<span class="status ${escape(status)}">${escape(label)}</span>`;
}

function link(href, label, primary = false, top = false) {
  return `<a class="btn${primary ? ' primary' : ''}" href="${escape(localPath(href))}"${top ? ' target="_top"' : ''}>${escape(label)}<span class="arrow" aria-hidden="true">↗</span></a>`;
}

export function membersView({user, status, owner, programAvailable = true, invitationActivated = false, invitationReceipt = '', installRequested = false}) {
  const key = owner ? 'owner' : !user ? 'guest' : Object.hasOwn(labels, status) && status !== 'all' ? status : 'none';
  const content = {
    guest: ['Open your workspace','Sign in with the ChatGPT email the owner added to VINORYX. Once your email is approved, the program opens from the same link every time.','Sign-in required'],
    none: ['Check your sign-in email','This account does not have active VINORYX access. Use the exact email the owner added, or ask the owner to update your entry in People & access.','Access needed'],
    pending: ['Your request is in review','The owner has received your membership request. Return here to see the decision.','Pending'],
    approved: ['Your workspace', programAvailable ? 'Open VINORYX to prepare a deal and launch your presentation.' : 'Your membership is active. The member edition is being prepared and will appear here when available.','Approved'],
    denied: ['Request declined','The owner declined membership for this account.','Denied'],
    revoked: ['Access revoked','The owner has removed workspace access for this account.','Revoked'],
    owner: ['Owner workspace', programAvailable ? 'Open the program or manage access to the member workspace.' : 'Manage membership requests while the hosted program is being prepared.','Owner'],
  }[key];
  if (key === 'guest') {
    const signIn = installRequested ? '/signin-with-chatgpt?return_to=%2Finstall' : '/signin-with-chatgpt?return_to=%2Fapp';
    const heading = installRequested ? 'Sign in to add VINORYX' : 'Member sign in';
    const guide = installRequested ? 'After sign-in, the guide opens with steps for your device. ' : '';
    return shell(heading, `<section class="studio-entry"><div class="entry-intro"><p class="kicker">Virtual finance &amp; insurance</p><h1>The F&amp;I studio.</h1><p>Prepare a deal, present its coverage and compare protection packages from one manager workspace.</p></div><div class="entry-access"><h2>${heading}</h2><p class="copy">${guide}Use the ChatGPT email the owner approved. If you received a personal invitation, open that link to activate access.</p>${link(signIn,'Sign in with ChatGPT',true,true)} <a class="entry-request" href="/showcase#access">Request access</a><details><summary>How does private beta access work?</summary><p>Membership is by owner approval. Ask the person who invited you to confirm your email. Beta access has no subscription charge.</p></details></div></section>`);
  }

  let actions = '';
  if (key === 'approved' || key === 'owner') {
    if (programAvailable) actions = link('/app','Open VINORYX',true);
    if (key === 'owner') actions += link('/admin','People & access', !programAvailable) + link('/admin/desktop','Current HTML',false,true) + link('/admin/desktop.zip','Current ZIP',false,true) + link('/admin/desktop/legacy','Download R5.10.9 archive',false,true);
  }
  if (key === 'pending') actions = link('/members', 'Check status');
  if (user && !owner && !['approved'].includes(key)) actions += link('/signout-with-chatgpt?return_to=%2Fapp', 'Switch ChatGPT account', key === 'none', true);
  const queue = owner ? `<section class="panel memberpanel" id="queue-alert" aria-labelledby="queue-title"><div class="tool-heading"><span class="tool-symbol" aria-hidden="true">↗</span><div><p class="kicker" style="margin-bottom:5px">Your work tools</p><h2 id="queue-title">Queue Alert</h2></div></div><p class="copy" style="margin-top:18px">Pop your existing Zoom watcher into a separate window beside VINORYX. Your phone pairing stays with the same browser profile.</p><div class="actions"><button class="btn primary" id="popout-queue" type="button" hidden>Pop out Queue Alert ↗</button><a class="btn" href="/app/queue" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open in a tab ↗</a></div><p class="fineprint" id="queue-launch-status" role="status" aria-live="polite">Keep the alert window visible and the computer awake while watching.</p><p class="tools-note">Use <strong>Choose Zoom screen</strong>, learn the empty participant area, and start watching in Queue Alert. Opening it here does not start capture. The alert has its own private access.</p></section><script defer src="/workspace-tools.js"></script>` : '';
  const coach = owner || key === 'approved' ? `<div class="actions"><a class="btn" href="https://fi-deal-coach.lucidkey2.chatgpt.site/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open F&amp;I Deal Coach ↗</a></div><p class="fineprint">The coach opens separately. This action sends no deal details.</p>` : '';
  const activated = !owner && key === 'approved' && invitationActivated;
  const acknowledgement = activated ? `<span id="invitation-activated" data-invitation-receipt="${escape(invitationReceipt)}" hidden></span>` : '';
  return shell('Members', `${acknowledgement}<p class="kicker">Workspace access · Private beta</p><h1>Member portal</h1>${owner ? '<div class="workspace-grid">' : ''}<section class="panel memberpanel"><div class="panelHead"><h2>${escape(content[0])}</h2>${badge(key, content[2])}</div><p class="copy">${escape(content[1])}</p>${actions ? `<div class="actions">${actions}</div>` : ''}${coach}${user ? `<div class="account">Signed in as <span>${escape(user.email)}</span></div>` : ''}<p class="fineprint">Beta access has no subscription charge. Billing is off.</p></section>${queue}${owner ? '</div>' : ''}`, Boolean(user), activated);
}

function dateLabel(date) {
  if (date === null || date === undefined || date === '') return '';
  const parsed = new Date(typeof date === 'number' || /^\d+$/.test(String(date)) ? Number(date) : date);
  return Number.isFinite(parsed.getTime()) ? new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    timeZone: 'America/Chicago', timeZoneName: 'short',
  }).format(parsed) : '';
}

export function inviteCreatedView({url, email, expiresAt}) {
  return shell('Invitation ready', `<p class="kicker">Owner console</p><h1>Invitation ready</h1><section class="panel invitebox"><h2>Share with ${escape(email)}</h2><p class="copy">Copy this link now and send it directly to the tester. It disappears from the invite list once they activate their membership and expires on ${escape(dateLabel(expiresAt))}.</p><label class="field" for="invite-url">One-use membership link</label><div class="fieldrow"><input id="invite-url" type="text" value="${escape(url)}" autocomplete="off" readonly><button id="copy-invite" type="button" class="btn primary" hidden>Copy link</button></div><p id="copy-status" class="fineprint" role="status" aria-live="polite">This is the only page that displays the full link.</p><div class="actions">${link('/admin','Back to memberships')}</div></section>`, true, true);
}

export function inviteView({user}) {
  const content = user
    ? `<p class="copy">You’re signed in as <strong>${escape(user.email)}</strong>. If the owner invited this email, activate your membership below.</p><form id="redeem-invite" method="post" action="/invite/accept" autocomplete="off" hidden><input id="invite-token" type="hidden" name="token"><button class="btn primary" type="submit">Activate membership</button></form><p id="missing-invite" class="fineprint">Reopen the full link the owner sent you, using this browser after sign-in. If you already activated it, <a href="/members">open your workspace</a>.</p><noscript><p>Turn on JavaScript and reopen your invitation link to activate it.</p></noscript>`
    : `<p class="copy">Continue with the ChatGPT account matching your invitation email. If you need an account, create one with that email during sign-in.</p><div class="actions">${link('/signin-with-chatgpt?return_to=%2Finvite','Continue with ChatGPT',true,true)}</div><p class="fineprint">After signing in, reopen the full invitation link if the activation button is missing.</p>`;
  return shell('Private invitation', `<p class="kicker">Private beta</p><h1>Your invitation</h1><section class="panel invitebox" id="invite-entry"><h2>${user ? 'Activate your membership' : 'Sign in to activate'}</h2>${content}</section>`, Boolean(user), true);
}

const directoryLabels = {
  all: 'All people', not_joined: 'Not joined', invited: 'Invited', pending: 'Needs approval',
  approved: 'Active', denied: 'Declined', revoked: 'Paused',
};
const queueURL = '/app/queue';
const coachURL = 'https://fi-deal-coach.lucidkey2.chatgpt.site/';

function adminPath({filter = 'all', q = '', page = 1} = {}) {
  const query = new URLSearchParams();
  if (Object.hasOwn(directoryLabels, filter) && filter !== 'all') query.set('status', filter);
  if (q) query.set('q', q);
  if (Number(page) > 1) query.set('page', String(page));
  return '/admin' + (query.size ? '?' + query : '');
}

function safeAdminPath(path, fallback) {
  try {
    const url = new URL(String(path), 'https://vinoryx.invalid');
    if (url.origin !== 'https://vinoryx.invalid' || url.pathname !== '/admin' || url.hash) return fallback;
    return adminPath({filter: url.searchParams.get('status'), q: String(url.searchParams.get('q') || '').slice(0, 120), page: url.searchParams.get('page')});
  } catch { return fallback; }
}

function directoryState(person) {
  if (person.invitation && (!person.member || person.member.status === 'pending')) return 'invited';
  return person.member?.status || 'not_joined';
}

function hubForm(action, fields, label, {primary = false, aria = label, busy = 'Saving…', name = '', value = '', returnTo} = {}) {
  const inputs = {...fields, return_to: returnTo};
  return `<form method="post" action="${escape(action)}" data-hub-form data-busy-label="${escape(busy)}">${Object.entries(inputs).map(([key, val]) => `<input type="hidden" name="${escape(key)}" value="${escape(val)}">`).join('')}<button class="hub-button${primary ? ' primary' : ''}" type="submit"${name ? ` name="${escape(name)}" value="${escape(value)}"` : ''} aria-label="${escape(aria)}">${escape(label)}</button></form>`;
}

function personCard(person, returnTo, configured = true) {
  const member = person.member, invitation = person.invitation, state = directoryState(person);
  const name = person.name || person.email;
  const eligible = member?.betaEligible !== false;
  const words = {
    not_joined: 'No account has joined yet. Create a personal link to invite this tester.',
    invited: 'A one-use invitation is ready. Access activates when the invited account joins.',
    pending: 'This account is waiting for your decision.',
    approved: 'Application membership is active.',
    denied: 'The earlier request was declined. You can approve access when ready.',
    revoked: 'Application access is paused. Resume it when you are ready.',
  };
  let actions = '';
  if (configured && (!member || member.status === 'pending')) {
    actions += hubForm('/admin/invites', {email: person.email}, invitation ? 'Replace link' : 'Create one-use link', {
      primary: !member, aria: `${invitation ? 'Replace invitation' : 'Create invitation'} for ${name}`,
      busy: invitation ? 'Replacing link…' : 'Creating link…', returnTo,
    });
    if (invitation) actions += hubForm('/admin/invites/revoke', {id: invitation.id}, 'Cancel invite', {aria: `Cancel invitation for ${name}`, busy: 'Cancelling…', returnTo});
  }
  if (member) {
    const permitted = {pending: ['approve', 'deny'], approved: ['revoke'], denied: ['approve'], revoked: ['approve']};
    for (const action of permitted[member.status] || []) {
      if (action === 'approve' && !eligible) continue;
      const label = action === 'approve' ? (member.status === 'revoked' ? 'Resume access' : 'Approve access') : action === 'deny' ? 'Decline' : 'Pause access';
      actions += hubForm('/admin/membership', {user_id: member.user_id, revision: member.revision}, label, {
        primary: action === 'approve', aria: `${label} for ${name}`, name: 'action', value: action,
        busy: action === 'approve' ? 'Updating access…' : action === 'deny' ? 'Declining…' : 'Pausing…', returnTo,
      });
    }
  }
  const updated = dateLabel(member?.updated_at);
  const expiry = dateLabel(invitation?.expires_at);
  return `<article class="tester-card" data-person-status="${escape(state)}"><div class="person-main"><div class="person-title"><h3>${escape(name)}</h3><span class="hub-status ${escape(state)}">${escape(directoryLabels[state] || 'Unknown')}</span></div>${person.name ? `<p class="person-email">${escape(person.email)}</p>` : ''}<p class="person-detail">${escape(!eligible ? 'Outside current beta. This account cannot open VINORYX with the current tester list.' : words[state] || 'Refresh status to check this account.')}</p>${expiry && state === 'invited' ? `<p class="person-date">Invitation expires ${escape(expiry)}</p>` : updated ? `<p class="person-date">Updated ${escape(updated)}</p>` : ''}</div><div class="person-actions">${actions}</div></article>`;
}

function hubIcon(kind) {
  const paths = {
    app: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    queue: '<path d="M5 9v6m7-11v16m7-12v8"/>',
    coach: '<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/>',
    file: '<path d="M7 3h7l4 4v14H6V3h1Z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
    showcase: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 6-5 4 3 3-3 5 5"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[kind]}</svg>`;
}

function invitationResult(invite) {
  if (!invite) return '';
  return `<section class="hub-invite-result" id="hub-invite-result" aria-labelledby="hub-invite-title"><div class="hub-section-heading"><div><p class="hub-eyebrow">Invitation created</p><h2 id="hub-invite-title" tabindex="-1">Your link is ready</h2></div><button class="hub-button quiet" type="button" data-hub-dismiss hidden aria-label="Dismiss invitation link">Dismiss</button></div><p>Share this link directly with <strong>${escape(invite.email)}</strong>.</p><label class="hub-label" for="hub-invite-url">One-use membership link</label><div class="hub-link-row"><input id="hub-invite-url" type="text" value="${escape(invite.url)}" readonly autocomplete="off" spellcheck="false"><button class="hub-button primary" type="button" data-hub-copy hidden>Copy link</button></div><p class="hub-small" id="hub-copy-status" role="status" aria-live="polite">Copy it before leaving or refreshing. The full link is shown only now. Expires ${escape(dateLabel(invite.expiresAt))}.</p></section>`;
}

export function adminShell(body) {
  return withIphoneAppHead(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Admin hub · VINORYX</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/admin-hub.css?v=20261121-people"><script defer src="/admin-hub.js?v=20261121-people"></script></head><body class="admin-console"><a class="hub-skip" href="#admin-hub">Skip to admin hub</a><header class="hub-header"><nav class="hub-nav" aria-label="Owner navigation"><a class="hub-brand" href="/admin" aria-label="VINORYX admin hub"><span class="hub-mark" aria-hidden="true">V</span>VINORYX</a><div class="hub-nav-end"><a href="/install">Install app</a><span class="hub-owner">Owner · CEO</span><a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a></div></nav></header>${body}<footer class="hub-footer"><span data-admin-build="2026-11-18">Admin hub · Nov 18, 2026</span><a href="/THIRD-PARTY-NOTICES.txt">Software notices</a></footer></body></html>`);
}

export function adminView({rows = [], counts = {}, page = 1, pages = 1, filter = 'all', notice, notices = [], invitations = [], testers = null, roster, inviteCreated = null, q = '', returnTo} = {}) {
  const selected = Object.hasOwn(directoryLabels, filter) ? filter : 'all';
  const query = String(q || '').slice(0, 120);
  const back = safeAdminPath(returnTo, adminPath({filter: selected, q: query, page}));
  const normalizedEmail = value => String(value || '').trim().toLowerCase();
  const configured = testers !== null;
  const people = Array.isArray(roster) && (configured || roster.length) ? roster : (testers || []).map(tester => ({
    ...tester, member: rows.find(row => normalizedEmail(row.email) === normalizedEmail(tester.email)) || null,
    invitation: invitations.find(invite => normalizedEmail(invite.email) === normalizedEmail(tester.email)) || null,
  }));
  const known = new Set(people.map(person => normalizedEmail(person.email)));
  const other = rows.filter(row => !known.has(normalizedEmail(row.email))).map(row => ({name: row.name || '', email: row.email, member: row, invitation: invitations.find(invite => normalizedEmail(invite.email) === normalizedEmail(row.email)) || null}));
  if (!configured) for (const invitation of invitations) {
    if (!known.has(normalizedEmail(invitation.email)) && !other.some(person => normalizedEmail(person.email) === normalizedEmail(invitation.email))) other.push({name: '', email: invitation.email, member: null, invitation});
  }
  const matches = person => (selected === 'all' || directoryState(person) === selected) && (!query || `${person.name} ${person.email}`.toLowerCase().includes(query.toLowerCase()));
  const visible = people.filter(matches);
  const visibleOther = other.filter(matches);
  const totalVisible = visible.length + visibleOther.length;
  const allNotices = [...(notice ? [{kind: 'warning', message: notice}] : []), ...notices];
  const messages = allNotices.map(item => `<div class="hub-notice ${['error','warning','success'].includes(item.kind) ? item.kind : 'success'}" role="${item.kind === 'error' ? 'alert' : 'status'}" tabindex="-1">${escape(item.message)}</div>`).join('');
  const extraInvite = !configured ? `<details class="hub-help"><summary>Invite another tester</summary><form method="post" action="/admin/invites" data-hub-form data-busy-label="Creating link…"><input type="hidden" name="return_to" value="${escape(back)}"><label class="hub-label" for="tester-email">Tester’s ChatGPT email</label><div class="hub-link-row"><input id="tester-email" type="email" name="email" maxlength="254" autocomplete="off" required><button class="hub-button primary" type="submit">Create one-use link</button></div></form></details>` : '';
  const noResults = !totalVisible ? `<div class="hub-empty"><h3>${query || selected !== 'all' ? 'No people match this view' : configured ? 'Invitations are paused' : 'No accounts have joined yet'}</h3><p>${query || selected !== 'all' ? 'Try another name, email, or status. The configured people stay in your directory.' : configured ? 'The configured tester list needs to be available before you can create invitations.' : 'Create a personal invitation to add a tester.'}</p>${query || selected !== 'all' ? '<a class="hub-button" href="/admin" data-hub-nav>Clear filters</a>' : ''}</div>` : '';
  const pager = Number(pages) > 1 ? `<nav class="hub-pager" aria-label="Account pages">${Number(page) > 1 ? `<a class="hub-button" data-hub-nav href="${escape(adminPath({filter: selected, q: query, page: Number(page) - 1}))}">Previous page</a>` : ''}<span>Account page ${escape(page)} of ${escape(pages)}</span>${Number(page) < Number(pages) ? `<a class="hub-button" data-hub-nav href="${escape(adminPath({filter: selected, q: query, page: Number(page) + 1}))}">Next page</a>` : ''}</nav>` : '';
  return adminShell(`<main id="admin-hub" class="hub-main" data-return-to="${escape(back)}" tabindex="-1"><div class="hub-heading"><div><p class="hub-eyebrow">Your VINORYX workspace</p><h1>Admin hub</h1><p class="hub-subtitle">Open your tools. Invite your people. Manage access.</p></div><a class="hub-button" href="${escape(back)}" data-hub-nav data-hub-refresh>Refresh status</a></div><section class="hub-tools" aria-label="Quick actions"><a class="hub-tool primary" href="/app">${hubIcon('app')}<span>Open VINORYX</span></a><a class="hub-tool" href="${queueURL}" data-hub-queue target="_blank" rel="noopener noreferrer">${hubIcon('queue')}<span>Queue Alert</span></a><a class="hub-tool" href="${coachURL}" target="_blank" rel="noopener noreferrer">${hubIcon('coach')}<span>F&amp;I Deal Coach</span></a><a class="hub-tool" href="/admin/desktop" target="_top">${hubIcon('file')}<span>Current HTML</span></a><a class="hub-tool" href="/admin/desktop.zip" target="_top">Current ZIP</a><a class="hub-tool" href="/admin/desktop/legacy" target="_top">Download R5.10.9 archive</a><a class="hub-tool" href="/showcase">${hubIcon('showcase')}<span>Showcase</span></a></section><div id="hub-feedback" class="hub-feedback" role="status" aria-live="polite" tabindex="-1" hidden></div>${messages}${invitationResult(inviteCreated)}<section class="hub-directory" aria-labelledby="hub-people-title"><div class="hub-section-heading"><div><h2 id="hub-people-title" tabindex="-1">People &amp; access</h2><p class="hub-small">${configured ? `${people.length} configured ${people.length === 1 ? 'tester' : 'testers'} · ${people.length === 2 ? 'Two-person private beta' : 'Private beta'}` : `${Number(counts.all) || 0} membership accounts`} · You are the only administrator.</p></div></div><form class="hub-filter" method="get" action="/admin" data-hub-form><div class="hub-search"><label class="hub-label" for="hub-search">Search people</label><input id="hub-search" type="search" name="q" value="${escape(query)}" placeholder="Name or email" maxlength="120" autocomplete="off"></div><div class="hub-filter-state"><label class="hub-label" for="hub-status">Status</label><select id="hub-status" name="status">${Object.entries(directoryLabels).map(([key,label]) => `<option value="${key}"${key === selected ? ' selected' : ''}>${label}</option>`).join('')}</select></div><button class="hub-button" type="submit">Apply filters</button>${query || selected !== 'all' ? '<a class="hub-clear" href="/admin" data-hub-nav>Clear</a>' : ''}</form><div class="hub-person-list">${visible.map(person => personCard(person, back)).join('')}${visibleOther.length && configured ? '<h3 class="hub-other-title">Other account records</h3>' : ''}${visibleOther.map(person => personCard(person, back, !configured)).join('')}${noResults}</div>${pager}${extraInvite}<details class="hub-help"><summary>Invitation and access basics</summary><p>Private site sharing and application membership are separate. In the site’s sharing settings, give the tester viewer access using the same ChatGPT email shown here. Then create and share their personal membership link.</p><p>Links work once for the invited email and expire after 7 days. Replace link cancels the earlier unused link. Active accounts use Open VINORYX; paused accounts use Resume access.</p></details></section><section class="hub-queue" id="queue-alert" aria-labelledby="queue-title"><div class="hub-queue-copy"><h2 id="queue-title">Queue Alert</h2><p>Open your Zoom watcher beside VINORYX. Your phone pairing stays with the same browser profile.</p><p id="queue-launch-status" class="hub-small" role="status" aria-live="polite">Keep the computer awake. The watcher shows the last processed frame and flags capture interruptions.</p></div><div class="hub-queue-actions"><button class="hub-button primary" id="popout-queue" type="button" hidden>Pop out Queue Alert</button><a class="hub-button" href="${queueURL}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open in a tab</a></div><p class="hub-small hub-queue-note">Choose Zoom screen, learn the empty participant area, and start watching in Queue Alert. It has its own private access.</p></section></main>`);
}

export function errorView({title, message, href = '/members', link: label = 'Back to members'}) {
  return shell(title, `<p class="kicker">Workspace access</p><h1>${escape(title)}</h1><p class="lead">${escape(message)}</p><div class="actions">${link(href, label, true)}</div>`);
}

export function ownerInboxView({q, status, requests, accounts, history, unread, totals, notices, asOf}) {
  const outcomes = [['review','Reviewed'],['approve','Approve inquiry'],['decline','Decline'],['archive','Archive']];
  const inquiry = row => `<article class="people-card inbox-card"><div class="person-title"><h3>${escape(row.name)}</h3><span class="hub-status">${escape(row.status)}</span></div>
    <p class="person-email">${escape(row.email)}</p><p>${[row.interest,row.organization,dateLabel(row.created_at)].filter(Boolean).map(escape).join(' · ')}</p>
    ${row.message ? `<p class="inbox-note">${escape(row.message)}</p>` : ''}
    <form method="post" action="/admin/requests" class="inbox-actions"><input type="hidden" name="id" value="${escape(row.id)}"><input type="hidden" name="revision" value="${Number(row.revision)}">
    ${outcomes.map(([action,label])=>`<button class="hub-button" name="action" value="${action}">${label}</button>`).join('')}</form></article>`;
  const account = row => {
    const fields = [['display_name','Display name'],['organization','Organization'],['team_role','Role label'],['store','Store'],['region','Region']];
    const canGrant = row.status === 'approved' && row.linked === 1;
    return `<details class="people-card inbox-card"><summary>${escape(row.display_name || row.person_name || row.email)} · ${escape(row.status)}${!row.read_at?' · Unread':''}</summary>
      <p class="person-email">${escape(row.email)}</p><p class="hub-small">Registered ${escape(dateLabel(row.requested_at))}${row.last_seen_at?' · Last observed access '+escape(dateLabel(row.last_seen_at)):''}</p><form action="/admin/profile" method="post"><input type="hidden" name="user_id" value="${escape(row.user_id)}"><input type="hidden" name="revision" value="${Number(row.profile_revision||0)}">
      <div class="inbox-fields">${fields.map(([name,label])=>`<label>${label}<input name="${name}" value="${escape(row[name]||'')}" maxlength="${name==='display_name'?100:120}"></label>`).join('')}</div>
      <label class="people-confirm"><input type="checkbox" name="directory_access" value="yes" ${row.directory_access && canGrant?'checked':''} ${canGrant?'':'disabled'}>Allow this member to open the private employee contact directory</label>
      ${canGrant?'':'<p class="hub-small">Directory access requires an active approved member on the People list.</p>'}
      <button class="hub-button primary">Save profile</button></form></details>`;
  };
  return adminShell(`<main id="admin-hub" class="hub-main inbox" tabindex="-1"><div class="hub-heading"><div><p class="hub-eyebrow">Owner workspace</p><h1>Requests &amp; signups</h1></div><a class="hub-button" href="/admin">People &amp; access</a></div>
    ${notices.map(n=>`<div class="hub-notice ${n.error?'error':'success'}" role="${n.error?'alert':'status'}">${escape(n.message)}</div>`).join('')}
    <section class="hub-directory"><h2>Inbox</h2><p class="hub-small">${Number(unread.requests)} unread requests · ${Number(unread.signups)} unread signups · ${Number(totals.accounts)} accounts · ${Number(totals.invitations)} open invitations</p>
    <div class="inbox-actions"><form method="post" action="/admin/read"><input type="hidden" name="through" value="${Number(asOf)}"><button class="hub-button">Mark received activity as read</button></form><a class="hub-button" href="/admin/export" download>Export access records</a></div>
    <form class="hub-filter" method="get" action="/admin/inquiries"><div class="hub-search"><label class="hub-label" for="inquiry-search">Search inquiries and account profiles</label><input name="q" id="inquiry-search" type="search" maxlength="120" value="${escape(q)}"></div><div class="hub-filter-state"><label class="hub-label" for="inquiry-state">Inquiry status</label><select name="status" id="inquiry-state"><option value="">All statuses</option>${['pending','reviewed','approved','declined','archived'].map(s=>`<option value="${s}" ${s===status?'selected':''}>${s[0].toUpperCase()+s.slice(1)}</option>`).join('')}</select></div><button class="hub-button">Search</button></form></section>
    <section class="hub-directory"><h2>Access inquiries</h2><p class="hub-small">Review the request here. Add approved people through People &amp; access to grant membership.</p><div class="hub-person-list">${requests.map(inquiry).join('')||'<p>No matching inquiries.</p>'}</div></section>
    <section class="hub-directory"><h2>Account profiles &amp; directory permission</h2><div class="hub-person-list">${accounts.map(account).join('')||'<p>No matching member profiles.</p>'}</div></section>
    <details class="hub-directory"><summary>Recent access history</summary><ol class="inbox-history">${history.map(row=>`<li><time>${escape(dateLabel(row.created_at))}</time> · ${escape(row.action)} · ${escape(row.actor)} · ${escape(row.target)}</li>`).join('')||'<li>No access changes recorded.</li>'}</ol></details>
    <p class="hub-small">The inbox shows up to 100 matches per section. The export includes all access records. Billing is off.</p></main>`);
}
