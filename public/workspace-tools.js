(() => {
  'use strict';
  const button = document.querySelector('#popout-queue');
  if (!button) return;
  button.hidden = false;
  button.addEventListener('click', () => {
    const status = document.querySelector('#queue-launch-status');
    if (status) status.textContent = 'Keep the Queue Alert window visible. If it did not open, allow pop-ups or use Open in a tab.';
    const width = Math.min(1180, window.screen.availWidth || 1180);
    const height = Math.min(880, window.screen.availHeight || 880);
    // Launch only: no capture, notification or settings transfer.
    window.open('/app/queue', '_blank',
      `popup=yes,width=${width},height=${height},resizable=yes,scrollbars=yes,noopener,noreferrer`);
  });
})();
