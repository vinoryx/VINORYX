/* VINORYX: open the existing Queue Alert in Controller Home. */
(function vinoryxQueueAlertIntegration() {
  'use strict';

  if (globalThis.VXQueueAlertIntegration) {
    globalThis.VXQueueAlertIntegration.mount();
    return;
  }

  const queueUrl = '/app#queue';

  function openHome(menu) {
    if (globalThis.VXManagerWorkspace?.openQueueWindow) globalThis.VXManagerWorkspace.openQueueWindow();
    else globalThis.location.assign(queueUrl);
    menu.open = false;
  }

  function mount() {
    let doc;
    try {
      if (typeof v38Manager === 'undefined' || !v38Manager || v38Manager.closed) return;
      doc = v38Manager.document;
    } catch (_) {
      return;
    }
    if (!doc?.body?.classList.contains('vx-private')) return;

    const menu = doc.getElementById('vxManagerMore');
    const items = menu?.querySelector('.vx-more-items');
    const win = doc.defaultView;
    if (!items || !win) return;

    if (!doc.getElementById('vxQueueAlertStyles')) {
      const style = doc.createElement('style');
      style.id = 'vxQueueAlertStyles';
      style.textContent = `
        body.vx-private #vxQueueAlertTools { min-width:0; }
        body.vx-private #vxQueueAlertHelp {
          display:flex;align-items:center;justify-content:space-between;gap:12px;
          padding:0 8px 4px;font:400 11px/1.5 Arial,sans-serif;color:#b8c9da;
        }
        body.vx-private #vxQueueAlertTab {
          display:inline-flex;align-items:center;min-height:24px;
          color:#a4d7ff;text-decoration:underline;text-underline-offset:2px;
        }
        body.vx-private #vxQueueAlertTab:focus-visible {
          outline:2px solid #8fcfff;outline-offset:2px;border-radius:2px;
        }
        @media (forced-colors:active) {
          body.vx-private #vxQueueAlertHelp { color:CanvasText; }
          body.vx-private #vxQueueAlertTab { color:LinkText; }
        }
      `;
      doc.head.append(style);
    }

    let group = doc.getElementById('vxQueueAlertTools');
    if (!group) {
      group = doc.createElement('div');
      group.id = 'vxQueueAlertTools';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Queue Alert');

      const button = doc.createElement('button');
      button.id = 'vxOpenQueueAlert';
      button.type = 'button';
      button.textContent = 'Queue Alert';
      button.title = 'Open Queue Alert in Controller Home';
      button.setAttribute('aria-label', 'Open Queue Alert in Controller Home');
      button.setAttribute('aria-describedby', 'vxQueueAlertHelp');

      const help = doc.createElement('div');
      help.id = 'vxQueueAlertHelp';
      const fallback = doc.createElement('a');
      fallback.id = 'vxQueueAlertTab';
      fallback.href = queueUrl;
      fallback.textContent = 'Open in Home';
      fallback.title = 'Open Queue Alert in Controller Home';
      fallback.setAttribute('aria-label', 'Open Queue Alert in Controller Home');
      fallback.addEventListener('click', event => { event.preventDefault(); openHome(menu); });
      button.addEventListener('click', () => openHome(menu));

      help.append(fallback);
      group.append(button, help);
    }

    const coach = doc.getElementById('vxOpenDealCoach');
    if (coach?.parentElement === items) {
      if (coach.nextElementSibling !== group) coach.after(group);
    } else if (group.parentElement !== items) {
      items.append(group);
    }
  }

  if (typeof v38RenderManager === 'function' && !v38RenderManager.vxQueueAlertWrapped) {
    const render = v38RenderManager;
    v38RenderManager = function (...args) {
      const result = render.apply(this, args);
      mount();
      return result;
    };
    v38RenderManager.vxQueueAlertWrapped = true;
  }
  if (typeof v38OpenManager === 'function' && !v38OpenManager.vxQueueAlertWrapped) {
    const open = v38OpenManager;
    v38OpenManager = function (...args) {
      const result = open.apply(this, args);
      mount();
      return result;
    };
    v38OpenManager.vxQueueAlertWrapped = true;
  }

  globalThis.VXQueueAlertIntegration = Object.freeze({ mount });
  mount();
})();
