(() => {
  'use strict';
  const postPaths = new Set(['/admin/invites', '/admin/invites/revoke', '/admin/membership', '/admin/people']);
  const queueURL = '/app/queue';
  let pending = false;

  function currentHub() { return document.querySelector('#admin-hub'); }
  function activate(hub) {
    if (!hub) return;
    for (const button of hub.querySelectorAll('[data-hub-copy], [data-hub-dismiss], #popout-queue, [data-people-copy-link], [data-people-copy-email], [data-people-close]')) button.hidden = false;
    const input = hub.querySelector('#people-program-link');
    if (input) input.value = programURL(hub);
  }
  function programURL(hub) {
    try {
      const url = new URL(hub?.getAttribute('data-program-link') || '/app', window.location.href);
      if (url.origin === window.location.origin && url.pathname === '/app' && !url.search && !url.hash) return url.href;
    } catch {}
    return new URL('/app', window.location.href).href;
  }
  function copyPeople(text, isInstructions) {
    const hub = currentHub(), status = hub?.querySelector('#people-copy-status');
    if (!status) return;
    const fallback = () => {
      const input = hub.querySelector(isInstructions ? '#people-copy-text' : '#people-program-link');
      if (!input) return;
      if (isInstructions) { const panel = hub.querySelector('.people-copy-fallback'); if (panel) panel.hidden = false; }
      input.value = text;
      input.focus(); input.select();
      status.textContent = 'Text selected. Use your device’s Copy command to copy it.';
    };
    if (navigator.clipboard?.writeText) {
      Promise.resolve().then(() => navigator.clipboard.writeText(text)).then(() => {
        status.textContent = isInstructions ? 'Login instructions copied. Share them directly with this person.' : 'Program link copied.';
        const panel = hub.querySelector('.people-copy-fallback'); if (panel) panel.hidden = true;
      }, fallback);
    } else fallback();
  }
  function feedback(message, error = false, focus = false) {
    const node = currentHub()?.querySelector('#hub-feedback');
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    node.classList.toggle('error', error);
    node.setAttribute('role', error ? 'alert' : 'status');
    if (focus) node.focus();
  }
  function nativeFallback() {
    currentHub()?.setAttribute('data-hub-native', 'true');
  }
  function clearUnconfirmedLink(method) {
    const result = method === 'POST' ? currentHub()?.querySelector('#hub-invite-result') : null;
    if (!result) return '';
    result.remove();
    return ' The previous link was cleared because it may have changed.';
  }
  function destination(value) {
    try {
      const url = new URL(value, window.location.href);
      return url.origin === window.location.origin && !url.hash && url.pathname === '/admin' ? url : null;
    } catch { return null; }
  }
  function rememberLocation(path) {
    const url = destination(path);
    if (url) window.history.replaceState(null, '', url.pathname + url.search);
  }
  const canEnhance = typeof window.fetch === 'function' && typeof window.DOMParser === 'function' && typeof window.FormData === 'function' && typeof window.AbortController === 'function';

  async function requestHub(url, options, busyLabel, successLabel, source) {
    if (pending) return;
    pending = true;
    const hub = currentHub();
    const buttons = [...hub.querySelectorAll('button[type="submit"], [data-hub-copy], [data-people-copy-email]')].map(button => ({button, disabled: button.disabled}));
    for (const {button} of buttons) button.disabled = true;
    source?.setAttribute('aria-busy', 'true');
    feedback(busyLabel);
    const controller = new window.AbortController();
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 20000);
    try {
      const response = await window.fetch(url, {...options, signal: controller.signal, credentials: 'same-origin', headers: {'Accept': 'text/html', ...options.headers}, redirect: 'follow'});
      const html = await response.text();
      const parsed = new window.DOMParser().parseFromString(html, 'text/html');
      const replacement = parsed.querySelector('#admin-hub');
      const responseURL = new URL(response.url || url, window.location.href);
      if (!replacement || responseURL.origin !== window.location.origin || !['/admin', ...postPaths].includes(responseURL.pathname)) {
        nativeFallback();
        feedback((response.status === 401 || response.status === 403 || /signin/.test(responseURL.pathname)
          ? 'Your owner session needs to be checked. Use Refresh status to sign in again.'
          : 'The hub could not confirm the result. Refresh status before trying the action again.') + clearUnconfirmedLink(options.method), true, true);
        return;
      }
      const imported = document.importNode(replacement, true);
      hub.replaceWith(imported);
      activate(imported);
      rememberLocation(imported.getAttribute('data-return-to') || '/admin');
      const notice = imported.querySelector('.hub-notice');
      const inviteTitle = imported.querySelector('#hub-invite-title');
      if (inviteTitle) {
        inviteTitle.focus();
        imported.querySelector('#hub-invite-result')?.scrollIntoView?.({block: 'nearest'});
      } else if (notice) {
        notice.focus();
      } else {
        feedback(response.ok ? successLabel : 'The action could not be completed. Review the current status and try again.', !response.ok, true);
      }
    } catch {
      feedback((timedOut ? 'The request timed out.' : 'The connection was interrupted.') + ' Refresh status to check the result before trying again.' + clearUnconfirmedLink(options.method), true, true);
      // A native submission is still available after an enhancement/network failure.
      nativeFallback();
    } finally {
      window.clearTimeout(timeout);
      for (const {button, disabled} of buttons) button.disabled = disabled;
      source?.removeAttribute('aria-busy');
      pending = false;
    }
  }

  document.addEventListener('submit', event => {
    const form = event.target;
    if (!canEnhance || currentHub()?.hasAttribute('data-hub-native') || form?.tagName !== 'FORM' || !form.matches('[data-hub-form]') || !form.closest('#admin-hub') || form.hasAttribute('data-hub-native')) return;
    const method = (form.getAttribute('method') || 'get').toUpperCase();
    let url;
    try { url = new URL(form.getAttribute('action') || '/admin', window.location.href); } catch { return; }
    if (url.origin !== window.location.origin || (method === 'POST' ? !postPaths.has(url.pathname) : method !== 'GET' || url.pathname !== '/admin')) return;
    event.preventDefault();
    if (pending) return;
    // Capture all successful controls, including the clicked action, before disabling.
    const data = new window.FormData(form);
    const submitter = event.submitter;
    if (submitter?.name && !submitter.disabled && submitter.form === form) data.append(submitter.name, submitter.value);
    const params = new URLSearchParams();
    for (const [name, value] of data.entries()) if (typeof value === 'string') params.append(name, value);
    const options = {method};
    if (method === 'GET') url.search = params.toString();
    else { options.headers = {'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'}; options.body = params.toString(); }
    const busy = form.getAttribute('data-busy-label') || 'Updating the directory…';
    const action = submitter?.name === 'action' ? submitter.value : params.get('action');
    const peopleMessages = {add: 'Person added. Add the same email as a Viewer in website Sharing, then share the program link.', edit: 'Person updated. If the email changed, update website Sharing too.', replace: 'Person replaced. Add the new email as a Viewer in website Sharing.', pause: 'Program access paused.', resume: 'Program access restored.', remove: 'Person moved to Removed. Program access is stopped.'};
    const success = method === 'GET' ? 'Directory updated.' : url.pathname === '/admin/people' ? (peopleMessages[action] || 'Person updated.') : url.pathname === '/admin/invites/revoke' ? 'Invitation cancelled.' : action === 'revoke' ? 'Access paused.' : action === 'deny' ? 'Request declined.' : action === 'approve' ? 'Access is active.' : 'Invitation updated.';
    void requestHub(url.href, options, busy, success, form);
  });

  document.addEventListener('click', event => {
    const target = event.target?.closest?.('button, a');
    if (!target || target.disabled || !target.closest('#admin-hub')) return;
    if (target.matches('[data-people-copy-link]')) {
      copyPeople(programURL(currentHub()), false);
      return;
    }
    if (target.matches('[data-people-copy-email]')) {
      const email = target.getAttribute('data-people-copy-email');
      const text = 'Open VINORYX: ' + programURL(currentHub()) + '\nSign in with ChatGPT using: ' + email + '\nUse this same link each time. If a different account opens, sign out and choose this email.';
      copyPeople(text, true);
      return;
    }
    if (target.matches('[data-people-close]')) {
      const details = target.closest('.people-editor');
      if (details) { details.open = false; details.removeAttribute('open'); details.querySelector('summary')?.focus(); }
      return;
    }
    if (target.matches('[data-hub-copy]')) {
      const input = currentHub().querySelector('#hub-invite-url');
      const status = currentHub().querySelector('#hub-copy-status');
      if (!input || !status) return;
      const fallback = () => { input.focus(); input.select(); status.textContent = 'Link selected. Use your device’s Copy command to copy it.'; };
      if (navigator.clipboard?.writeText) {
        Promise.resolve().then(() => navigator.clipboard.writeText(input.value)).then(() => { status.textContent = 'Link copied. Share it directly with the invited tester.'; }, fallback);
      } else fallback();
      return;
    }
    if (target.matches('[data-hub-dismiss]')) {
      currentHub().querySelector('#hub-invite-result')?.remove();
      currentHub().querySelector('#hub-people-title')?.focus();
      return;
    }
    if (target.id === 'popout-queue' || target.matches('[data-hub-queue]')) {
      if (event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const width = Math.min(1180, window.screen?.availWidth || 1180);
      const height = Math.min(880, window.screen?.availHeight || 880);
      window.open(queueURL, '_blank', `popup=yes,width=${width},height=${height},resizable=yes,scrollbars=yes,noopener,noreferrer`);
      const status = currentHub().querySelector('#queue-launch-status');
      if (status) status.textContent = 'Check the capture status in Queue Alert. If the window did not open, choose Open in a tab.';
      return;
    }
    if (canEnhance && !currentHub()?.hasAttribute('data-hub-native') && target.matches('a[data-hub-nav]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !(event.button > 0)) {
      const url = destination(target.getAttribute('href'));
      if (!url) return;
      event.preventDefault();
      void requestHub(url.href, {method: 'GET'}, 'Refreshing the directory…', 'Directory updated.', target);
    }
  });
  activate(currentHub());
})();
