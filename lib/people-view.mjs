import { adminShell } from './console.mjs';

const states = {all: 'All current people', ready: 'Ready to sign in', active: 'Active', paused: 'Paused', removed: 'Removed'};
const queueURL = '/app/queue';
const coachURL = 'https://fi-deal-coach.lucidkey2.chatgpt.site/';

function escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[char]);
}

function stateOf(person) {
  if (person.state === 'removed') return 'removed';
  if (person.state === 'paused' || ['revoked', 'denied'].includes(person.member?.status)) return 'paused';
  return person.user_id && person.member?.status === 'approved' ? 'active' : 'ready';
}

function returnPath(raw, q, filter) {
  const query = new URLSearchParams();
  if (filter !== 'all') query.set('status', filter);
  if (q) query.set('q', q);
  const fallback = '/admin' + (query.size ? '?' + query : '');
  try {
    const parsed = new URL(String(raw), 'https://vinoryx.invalid');
    if (parsed.origin !== 'https://vinoryx.invalid' || parsed.pathname !== '/admin' || parsed.hash || /[\\\u0000-\u001f]/.test(String(raw))) return fallback;
    return fallback;
  } catch { return fallback; }
}

function hidden(fields) {
  return Object.entries(fields).map(([key, value]) => `<input type="hidden" name="${escape(key)}" value="${escape(value)}">`).join('');
}

function fields(prefix, person = {}) {
  return `<div class="people-field"><label class="hub-label" for="${prefix}-name">Name</label><input id="${prefix}-name" name="name" maxlength="100" value="${escape(person.name)}" autocomplete="off" required></div>
  <div class="people-field people-email-field"><label class="hub-label" for="${prefix}-email">ChatGPT sign-in email</label><input id="${prefix}-email" type="email" name="email" maxlength="254" value="${escape(person.email)}" autocomplete="off" autocapitalize="none" spellcheck="false" required></div>
  <div class="people-field"><label class="hub-label" for="${prefix}-organization">Organization <span class="people-optional">(optional)</span></label><input id="${prefix}-organization" name="organization" maxlength="160" value="${escape(person.organization)}" autocomplete="off"></div>`;
}

function actionForm(person, action, label, back, primary = false) {
  return `<form method="post" action="/admin/people" data-hub-form data-busy-label="Updating access…">${hidden({action, id: person.id, revision: person.revision, return_to: back})}<button class="hub-button${primary ? ' primary' : ''}" type="submit" aria-label="${escape(label + ' for ' + (person.name || person.email))}">${escape(label)}</button></form>`;
}

function personCard(person, back, index) {
  const state = stateOf(person), name = person.name || person.email, prefix = 'person-' + index;
  const description = {
    ready: 'Program access is approved. Sign in using the listed email.',
    active: 'This person has signed in. Their workspace stays separate from yours.',
    paused: 'Program access is paused. Resume access when you want them back.',
    removed: 'Removed from your current list. Their previous workspace has been kept.',
  }[state];
  const edit = state !== 'removed' ? `<details class="people-editor"><summary class="hub-button" aria-label="Edit ${escape(name)}">Edit</summary><div class="people-edit-panel"><h4>Edit ${escape(name)}</h4><form method="post" action="/admin/people" data-hub-form data-busy-label="Saving person…">${hidden({action: 'edit', id: person.id, revision: person.revision, return_to: back})}<div class="people-fields">${fields(prefix + '-edit', person)}</div><p class="hub-small people-form-note">If you change the sign-in email, the old email loses access and the new account starts with its own workspace. Add a changed email as a Viewer in website Sharing too.</p><div class="people-form-actions"><button class="hub-button primary" type="submit">Save changes</button><button class="hub-button quiet" type="button" data-people-close hidden>Cancel</button></div></form></div></details>` : '';
  const replace = state !== 'removed' ? `<details class="people-editor"><summary class="hub-button" aria-label="Replace ${escape(name)}">Replace</summary><div class="people-edit-panel"><h4>Replace ${escape(name)}</h4><p class="hub-small people-form-note">The person below takes this place on your list. ${escape(name)} loses program access; their saved workspace is kept separate.</p><form method="post" action="/admin/people" data-hub-form data-busy-label="Replacing person…">${hidden({action: 'replace', id: person.id, revision: person.revision, return_to: back})}<div class="people-fields">${fields(prefix + '-replace')}</div><p class="hub-small people-form-note">Add the new email as a Viewer in website Sharing before sending the program link.</p><label class="people-confirm"><input type="checkbox" name="confirm_replace" value="yes" required>Stop ${escape(name)}’s access and replace them with this person.</label><div class="people-form-actions"><button class="hub-button primary" type="submit">Replace person</button><button class="hub-button quiet" type="button" data-people-close hidden>Cancel</button></div></form></div></details>` : '';
  const remove = state !== 'removed' ? `<details class="people-editor people-remove"><summary class="hub-button quiet" aria-label="Remove ${escape(name)}">Remove</summary><div class="people-edit-panel"><h4>Remove ${escape(name)}?</h4><p class="hub-small people-form-note">This stops their program access and moves them to Removed. Their saved workspace is kept. You can restore access later.</p><div class="people-form-actions">${actionForm(person, 'remove', 'Remove person', back)}<button class="hub-button quiet" type="button" data-people-close hidden>Cancel</button></div></div></details>` : '';
  const accessAction = state === 'removed' ? actionForm(person, 'resume', 'Restore person', back, true) : state === 'paused' ? actionForm(person, 'resume', 'Resume access', back, true) : actionForm(person, 'pause', 'Pause access', back);
  return `<article class="people-card" data-person-status="${state}" data-person-id="${escape(person.id)}"><div class="person-main"><div class="person-title"><h3>${escape(name)}</h3><span class="hub-status ${state}">${states[state]}</span></div><p class="person-email">${escape(person.email)}</p>${person.organization ? `<p class="people-organization">${escape(person.organization)}</p>` : ''}<p class="person-detail">${description}</p></div><div class="people-actions">${['ready', 'active'].includes(state) ? `<button class="hub-button primary" type="button" data-people-copy-email="${escape(person.email)}" hidden>Copy login instructions</button>` : ''}${edit}${replace}${accessAction}${remove}</div></article>`;
}

function toolIcon(kind) {
  const paths = {
    app: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    queue: '<path d="M5 9v6m7-11v16m7-12v8"/>',
    coach: '<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h6"/>',
    file: '<path d="M7 3h7l4 4v14H6V3h1Z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
    showcase: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 6-5 4 3 3-3 5 5"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[kind]}</svg>`;
}

export function peopleAdminView({people = [], q = '', filter = 'all', returnTo = '/admin', notices = [], memberLink = '/app', unread = null} = {}) {
  const query = String(q || '').slice(0, 120), selected = Object.hasOwn(states, filter) ? filter : 'all';
  const back = returnPath(returnTo, query, selected);
  const current = people.filter(person => person.state !== 'removed');
  const visible = people.filter(person => (selected === 'all' ? person.state !== 'removed' : stateOf(person) === selected) && (!query || `${person.name} ${person.email} ${person.organization || ''}`.toLowerCase().includes(query.toLowerCase())));
  const noticesHTML = notices.map(notice => `<div class="hub-notice ${['error', 'warning', 'success'].includes(notice.kind) ? notice.kind : 'success'}" role="${notice.kind === 'error' ? 'alert' : 'status'}" tabindex="-1">${escape(notice.message)}</div>`).join('');
  // Only a server-provided same-site /app destination is offered as a program link.
  let programLink = '/app';
  try { const parsed = new URL(memberLink, 'https://vinoryx.invalid'); if (parsed.pathname === '/app' && !parsed.search && !parsed.hash && parsed.protocol === 'https:' && !parsed.username && !parsed.password) programLink = memberLink.startsWith('/') ? '/app' : parsed.href; } catch {}
  return adminShell(`<main id="admin-hub" class="hub-main people-hub" data-return-to="${escape(back)}" data-program-link="${escape(programLink)}" tabindex="-1">
  <div class="hub-heading"><div><p class="hub-eyebrow">Your VINORYX workspace</p><h1>People &amp; access</h1><p class="hub-subtitle">Add your people. Keep access in your hands.</p></div><a class="hub-button" href="${escape(back)}" data-hub-nav data-hub-refresh>Refresh status</a></div>
  <section class="hub-tools" aria-label="Quick actions"><a class="hub-tool primary" href="/app">${toolIcon('app')}<span>Open VINORYX</span></a><a class="hub-tool" href="${queueURL}" data-hub-queue target="_blank" rel="noopener noreferrer">${toolIcon('queue')}<span>Queue Alert</span></a><a class="hub-tool" href="${coachURL}" target="_blank" rel="noopener noreferrer">${toolIcon('coach')}<span>F&amp;I Deal Coach</span></a><a class="hub-tool" href="/admin/desktop" target="_top">${toolIcon('file')}<span>Current HTML</span></a><a class="hub-tool" href="/admin/desktop.zip" target="_top">Current ZIP</a><a class="hub-tool" href="/admin/desktop/legacy" target="_top">Download R5.10.9 archive</a><a class="hub-tool" href="/showcase">${toolIcon('showcase')}<span>Showcase</span></a></section>
  <div class="inbox-entry"><a class="hub-button" href="/admin/inquiries">Requests, signups &amp; directory permissions${unread ? ' · '+(Number(unread.requests||0)+Number(unread.signups||0))+' unread' : ''}</a></div>
  <div id="hub-feedback" class="hub-feedback" role="status" aria-live="polite" tabindex="-1" hidden></div>${noticesHTML}
  <section class="people-entry" aria-labelledby="people-entry-title"><div class="people-entry-copy"><h2 id="people-entry-title">One program link for your people</h2><p>They open the link and sign in with the email on your list. No extra activation link to find.</p><p class="hub-small">For a new or changed email, also add it as a <strong>Viewer</strong> in website <strong>Sharing</strong>. Use the same ChatGPT email in both places.</p></div><div class="people-entry-link"><label class="hub-label" for="people-program-link">Program link</label><div class="hub-link-row"><input id="people-program-link" value="${escape(programLink)}" type="text" readonly autocomplete="off" spellcheck="false"><button class="hub-button primary" type="button" data-people-copy-link hidden>Copy program link</button></div><p id="people-copy-status" class="hub-small" role="status" aria-live="polite">Already shared? They can use this link each time.</p><div class="people-copy-fallback" hidden><label class="hub-label" for="people-copy-text">Copy these login instructions</label><textarea id="people-copy-text" rows="4" readonly></textarea></div></div></section>
  <section class="people-add" aria-labelledby="people-add-title"><div class="hub-section-heading"><div><h2 id="people-add-title">Add person</h2><p class="hub-small">Use the email they actually sign in to ChatGPT with.</p></div><span class="people-owner-note">Only you can manage people</span></div><form method="post" action="/admin/people" data-hub-form data-busy-label="Adding person…">${hidden({action: 'add', return_to: back})}<div class="people-add-fields">${fields('person-add')}<button class="hub-button primary" type="submit">Add person</button></div></form></section>
  <section class="hub-directory" aria-labelledby="hub-people-title"><div class="hub-section-heading"><div><h2 id="hub-people-title" tabindex="-1">Your people</h2><p class="hub-small">${current.length} ${current.length === 1 ? 'person' : 'people'} on your list · You are the only administrator.</p></div></div>
  <form class="hub-filter" method="get" action="/admin" data-hub-form><div class="hub-search"><label class="hub-label" for="hub-search">Search people</label><input id="hub-search" type="search" name="q" value="${escape(query)}" placeholder="Name, email, or organization" maxlength="120" autocomplete="off"></div><div class="hub-filter-state"><label class="hub-label" for="hub-status">Status</label><select id="hub-status" name="status">${Object.entries(states).map(([key, label]) => `<option value="${key}"${key === selected ? ' selected' : ''}>${label}</option>`).join('')}</select></div><button class="hub-button" type="submit">Apply filters</button>${query || selected !== 'all' ? '<a class="hub-clear" href="/admin" data-hub-nav>Clear</a>' : ''}</form>
  <div class="hub-person-list">${visible.map((person, index) => personCard(person, back, index)).join('') || `<div class="hub-empty"><h3>${query || selected !== 'all' ? 'No people match this view' : 'Your list is ready'}</h3><p>${query || selected !== 'all' ? 'Try another name, email, organization, or status.' : 'Add a name and sign-in email above to get started.'}</p>${query || selected !== 'all' ? '<a class="hub-button" href="/admin" data-hub-nav>Clear filters</a>' : ''}</div>`}</div>
  <details class="hub-help"><summary>If someone cannot get in</summary><p>Have them use the exact ChatGPT email on your list. If the website stops them before VINORYX opens, add that same email as a Viewer in website Sharing. If VINORYX shows a different signed-in email, they can choose Switch ChatGPT account.</p><p>Pause stops program access. Resume restores it. Replace stops the previous person’s access and adds a separate person. Remove keeps their record under Removed so it can be restored later.</p></details></section>
  <section class="hub-queue" id="queue-alert" aria-labelledby="queue-title"><div class="hub-queue-copy"><h2 id="queue-title">Queue Alert</h2><p>Open your Zoom watcher beside VINORYX.</p><p id="queue-launch-status" class="hub-small" role="status" aria-live="polite">Keep the computer awake. The watcher shows the last processed frame and flags capture interruptions.</p></div><div class="hub-queue-actions"><button class="hub-button primary" id="popout-queue" type="button" hidden>Pop out Queue Alert</button><a class="hub-button" href="${queueURL}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open in a tab</a></div><p class="hub-small hub-queue-note">Your watcher and phone settings follow your signed-in VINORYX workspace in this browser.</p></section></main>`);
}
