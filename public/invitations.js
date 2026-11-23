(() => {
  'use strict';
  const key = 'vinoryx.pending-invitation.v1';
  const lifetime = 30 * 60 * 1000;
  const valid = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const validReceipt = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
  function readSaved() {
    let raw;
    try { raw = sessionStorage.getItem(key); }
    catch { return { available: false, record: null }; }
    let record;
    try { record = JSON.parse(raw || 'null'); } catch {}
    if (record && valid(record.token) && Number.isFinite(record.expires) && record.expires > Date.now() && record.expires <= Date.now() + lifetime) {
      return { available: true, record };
    }
    try { sessionStorage.removeItem(key); } catch {}
    return { available: true, record: null };
  }
  function save(record) {
    try { sessionStorage.setItem(key, JSON.stringify(record)); return true; }
    catch { return false; }
  }

  // Only the authenticated, approved success page acknowledges an activation.
  // A non-secret attempt receipt prevents an old success page from clearing a
  // newer invitation. It is never used by the server to grant membership.
  const acknowledged = document.querySelector('#invitation-activated');
  if (acknowledged) {
    const receipt = acknowledged.getAttribute('data-invitation-receipt');
    const saved = readSaved().record;
    if (validReceipt(receipt) && saved && (saved.receipt === receipt || Array.isArray(saved.receipts) && saved.receipts.includes(receipt)) && Number.isFinite(saved.submittedAt)) {
      try { sessionStorage.removeItem(key); } catch {}
    }
    return;
  }

  const copy = document.querySelector('#copy-invite');
  if (copy) {
    const input = document.querySelector('#invite-url');
    const status = document.querySelector('#copy-status');
    if (input && status) {
      copy.hidden = false;
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(input.value);
          status.textContent = 'Link copied. Send it directly to the invited tester.';
        } catch {
          input.focus(); input.select();
          status.textContent = 'Link selected. Use your browser’s Copy command.';
        }
      });
    }
  }

  const entry = document.querySelector('#invite-entry');
  if (!entry) return;
  let pending = null, persisted = false;
  const fragment = location.hash.slice(1);
  if (valid(fragment)) {
    pending = { token: fragment, expires: Date.now() + lifetime };
    persisted = save(pending);
    // If storage is blocked, keep the original fragment available to reopen.
    // Neither this fragment nor the secret token enters the sign-in return URL.
    if (persisted) history.replaceState(null, '', location.pathname);
  } else {
    pending = readSaved().record;
    persisted = Boolean(pending);
  }

  const form = document.querySelector('#redeem-invite');
  if (!form) return;
  const tokenInput = document.querySelector('#invite-token');
  const missing = document.querySelector('#missing-invite');
  const button = form.querySelector('button[type="submit"]');
  if (!tokenInput || !missing || !button) return;
  let status = document.querySelector('#activation-status');
  if (!status) {
    status = document.createElement('p'); status.id = 'activation-status';
    status.className = 'fineprint'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    form.appendChild(status);
  }
  let receiptInput = form.querySelector('input[name="receipt"]');
  if (!receiptInput) {
    receiptInput = document.createElement('input'); receiptInput.type = 'hidden'; receiptInput.name = 'receipt';
    form.appendChild(receiptInput);
  }
  const label = button.textContent || 'Activate membership';
  let busy = false, deferred = null, retry = null;
  function clearTimers() {
    if (deferred !== null) clearTimeout(deferred);
    if (retry !== null) clearTimeout(retry);
    deferred = retry = null;
  }
  function syncPending() {
    // An in-memory fragment remains usable if storage was blocked. Otherwise
    // trust current storage, so Back cannot resurrect an acknowledged token or
    // replace a newer invitation with a stale form's hidden value.
    if (persisted || !pending) {
      const saved = readSaved();
      if (saved.available) { pending = saved.record; persisted = Boolean(pending); }
    }
    if (pending && pending.expires <= Date.now()) pending = null;
    tokenInput.value = pending?.token || '';
    form.hidden = !pending; missing.hidden = Boolean(pending);
    return Boolean(pending);
  }
  function reset(message = '') {
    clearTimers(); busy = false; button.disabled = false; button.textContent = label;
    receiptInput.value = ''; syncPending();
    status.textContent = pending ? message : '';
  }
  function receipt() {
    const bytes = new Uint8Array(16);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  }

  reset();
  // Native form submission stays authoritative. Keep recovery state until an
  // actual success acknowledgement; viewing or submitting does not consume it.
  form.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    if (busy) { event.preventDefault(); return; }
    if (!syncPending()) { event.preventDefault(); reset(); return; }
    const attempt = receipt(), previous = pending;
    const receipts = [...new Set([...(Array.isArray(pending.receipts) ? pending.receipts.filter(validReceipt) : []), ...(validReceipt(pending.receipt) ? [pending.receipt] : []), attempt])].slice(-8);
    pending = { ...pending, receipt: attempt, receipts, submittedAt: Date.now() };
    persisted = save(pending) || persisted;
    receiptInput.value = attempt;
    busy = true;
    // Another submit listener may cancel the native action. Capture all form
    // data first, then disable only after cancellation can be observed.
    deferred = setTimeout(() => {
      deferred = null;
      if (event.defaultPrevented) {
        const saved = readSaved().record;
        if (saved?.receipt === attempt) {
          pending = previous; persisted = save(previous);
        } else if (!persisted && pending?.receipt === attempt) pending = previous;
        reset(); return;
      }
      button.disabled = true; button.textContent = 'Activating…';
      status.textContent = 'Activating your membership. Keep this page open.';
      // Native navigation normally leaves this document. If it is interrupted
      // or never completes, the original form can be retried without a new link.
      retry = setTimeout(() => reset('Still on this page? You can try again. If activation completed, open your member portal.'), 15000);
    }, 0);
  });
  window.addEventListener('pagehide', clearTimers);
  window.addEventListener('pageshow', () => reset());
})();
