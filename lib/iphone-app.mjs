// Shared by the raw-HTML portal and protected program. No personalized content
// is stored in a service worker; opening the app uses the normal account gate.
export const iphoneAppHead = `
<meta name="vinoryx-mobile-release" content="2026-11-22-install-2">
<meta name="theme-color" content="#0c1119">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="VINORYX">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials">
<link rel="apple-touch-icon" sizes="180x180" href="/icons/vinoryx-180.png">
<link rel="stylesheet" href="/iphone-app.css?v=20261120-iphone-1" data-vx-controller-only>
<script defer src="/iphone-app.js?v=20261122-install-2" data-vx-controller-only></script>
`;

// Some old program scripts contain HTML strings, including closing head tags.
// Only change the real outer head, leaving every embedded document untouched.
export function withIphoneAppHead(markup) {
  if (typeof markup !== 'string') throw new TypeError('Expected an HTML document');
  const opening = /<head\b[^>]*>/i.exec(markup);
  if (!opening) throw new Error('Expected an outer HTML head');
  const start = opening.index + opening[0].length;
  const tokens = /<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<!--[\s\S]*?-->|<\/head\s*>/gi;
  tokens.lastIndex = start;
  let closing;
  for (let token; (token = tokens.exec(markup));) {
    if (/^<\/head/i.test(token[0])) { closing = token.index; break; }
  }
  if (closing === undefined) throw new Error('Expected an outer HTML head close');
  const original = markup.slice(start, closing);
  if (/<meta\b[^>]*name=["']vinoryx-mobile-release["']/i.test(original)) return markup;
  const viewport = '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">';
  let foundViewport = false;
  const head = original.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<!--[\s\S]*?-->|<meta\b[^>]*>/gi, token => {
    if (!/^<meta\b/i.test(token) || !/\bname\s*=\s*["']viewport["']/i.test(token)) return token;
    if (foundViewport) return '';
    foundViewport = true;
    return viewport;
  });
  return markup.slice(0, start) + head + (foundViewport ? '' : viewport) + iphoneAppHead + markup.slice(closing);
}

const installStyles = `
:root{color-scheme:dark;font-family:Arial,Helvetica,sans-serif;background:#0c1119;color:#f1f6fd}
*{box-sizing:border-box}body{margin:0;min-height:100svh;background:radial-gradient(ellipse at 65% 0,#203b58 0,transparent 48%),#0c1119;line-height:1.55}
a{color:inherit}a:focus-visible,summary:focus-visible{outline:3px solid #8dd9ff;outline-offset:4px}
.install-nav,.install-main{max-width:920px;margin:auto;padding-inline:max(20px,env(safe-area-inset-left));padding-right:max(20px,env(safe-area-inset-right))}
.install-nav{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:76px;padding-top:env(safe-area-inset-top);border-bottom:1px solid #42566d}
.install-brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:800;letter-spacing:.14em}.install-brand img{border-radius:8px}.install-nav>a:last-child{font-size:14px;min-height:44px;display:flex;align-items:center;text-underline-offset:4px}
.install-main{padding-top:42px;padding-bottom:max(36px,env(safe-area-inset-bottom))}.install-hero{display:grid;grid-template-columns:100px 1fr;gap:26px;align-items:center;margin-bottom:30px}.install-icon{width:100px;height:100px;border-radius:23px;border:1px solid #536a83;box-shadow:0 14px 40px #0005}
.install-kicker{font-size:14px;color:#a8d9fa;letter-spacing:.08em;margin:0 0 8px}.install-main h1{font-size:clamp(30px,5vw,44px);line-height:1.12;letter-spacing:-.035em;margin:0 0 12px}.install-main h2{font-size:22px;line-height:1.25;margin:0 0 16px}.install-main p{margin:0 0 14px}.install-lead{color:#c2d0e2;font-size:18px}.install-card{padding:26px;border:1px solid #4d6582;border-radius:16px;background:linear-gradient(135deg,#203149,#131f30);margin:20px 0}
.install-steps{padding-left:24px;margin:0}.install-steps li{padding-left:8px;font-size:17px}.install-steps li+li{margin-top:18px}.install-steps strong{color:#fff}.install-muted{color:#bacbe0}.install-note{font-size:14px;margin-top:18px!important}.install-actions{display:flex;flex-wrap:wrap;gap:12px;margin:26px 0}.install-button{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 20px;text-decoration:none;border:1px solid #7396b9;border-radius:10px;font-weight:700;background:#22384e}.install-button.primary{background:#176eaf;color:white;border-color:#81ccff}.install-button:hover{background:#29547a}.install-facts{display:grid;grid-template-columns:1fr 1fr;gap:22px}.install-facts h2{font-size:18px;margin-bottom:10px}.install-facts p{color:#c2d0e2;font-size:16px}.install-facts details{grid-column:1/-1}.install-facts summary{min-height:44px;cursor:pointer;font-weight:700}.install-facts details p{margin-top:12px}.install-status{padding:14px 18px;border:1px solid #6fa493;border-radius:10px;color:#c6f4de;background:#173c33}.install-status[hidden]{display:none}
@media(max-width:600px){.install-nav{min-height:66px}.install-main{padding-top:28px}.install-hero{grid-template-columns:72px 1fr;gap:16px}.install-icon{width:72px;height:72px;border-radius:17px}.install-main h1{font-size:30px}.install-lead{font-size:16px}.install-card{padding:22px 18px}.install-facts{grid-template-columns:1fr}.install-actions>a{flex:1}.install-steps li{font-size:16px}}
/* Atelier appearance; installation metadata, content and responsive geometry stay intact. */
:root{font-family:"Helvetica Neue",Arial,sans-serif;background:#090b0e;color:#f5f6f8}
body{background:#090b0e}
a:focus-visible,summary:focus-visible{outline-color:#a5daec}
.install-nav{border-bottom-color:#39434e}
.install-brand{font-weight:700;color:#f5f6f8}
.install-icon{border-color:#617c8c;box-shadow:0 14px 36px #00000038}
.install-kicker{color:#b8cbd8;font-weight:500}
.install-main h1{font-weight:500}.install-main h2{font-weight:600}
.install-lead,.install-facts p{color:#becbd8}
.install-card{background:#18232f;border-color:#475b6b;box-shadow:none}
.install-muted{color:#b6c7d6}
.install-button{background:#23313e;border-color:#617b8e;color:#eef4f9;font-weight:600}
.install-button:hover{background:#2b4153;border-color:#a5daec}
.install-button.primary{background:#f5f6f8;border-color:#f5f6f8;color:#101317}
.install-button.primary:hover{background:#cfeaf3;border-color:#cfeaf3;color:#101317}
.install-facts summary{font-weight:600}
.install-guide details+details{border-top:1px solid #435261}
.install-guide summary{padding:12px 0;cursor:pointer;font-weight:600}
.install-guide details p{max-width:66ch;color:#c5d3dc}
button.install-button{font:inherit;font-weight:600;cursor:pointer}
button.install-button:focus-visible{outline:3px solid #8dd9ff;outline-offset:4px}
.install-button[hidden]{display:none}

`;

export function iphoneInstallView({ owner = false } = {}) {
  return withIphoneAppHead(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Install VINORYX</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><style>${installStyles}</style></head><body class="vx-install-page">
<nav class="install-nav" aria-label="VINORYX"><a class="install-brand" href="/app"><img src="/icons/vinoryx-180.png" width="32" height="32" alt="">VINORYX</a><a href="/app">Back to Manager</a></nav>
<main class="install-main" id="main">
  <div class="install-hero"><img class="install-icon" src="/icons/vinoryx-180.png" width="100" height="100" alt="VINORYX app icon"><div><h1>VINORYX on your device</h1><p class="install-lead">Open Manager in your browser, or add VINORYX to your desktop or Home Screen.</p></div></div>
  <div class="install-actions"><a class="install-button primary" href="/app">Open Manager</a><button type="button" class="install-button" id="vxPromptInstall" hidden>Install app</button></div>
  <p class="install-status" id="vxInstalledStatus" role="status" hidden>You’re using the installed VINORYX app.</p>
  <section class="install-card install-guide" aria-labelledby="install-title"><h2 id="install-title">Add to your device</h2>
    <details><summary>Windows or Mac</summary><p>In Chrome, open the browser menu and choose <strong>Cast, save, and share</strong>, then <strong>Install page as app</strong>. In Edge, use the install icon in the address bar when available. On a work PC with installation disabled, choose <strong>Open Manager</strong> above.</p></details>
    <details><summary>iPhone or iPad</summary><p>In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Keep <strong>Open as Web App</strong> on if shown and tap <strong>Add</strong>. If the action is missing, use Edit Actions in the Share menu.</p></details>
    <details><summary>Android</summary><p>Open this page in Chrome, tap the browser menu, then <strong>Add to Home screen</strong> and <strong>Install</strong> if offered.</p></details>
  </section>
  <section class="install-card install-facts" aria-label="Using VINORYX"><div><h2>Sign in and stay connected</h2><p>VINORYX opens your live workspace with your approved account.</p>${owner ? '<a href="/admin">People &amp; access</a>' : '<a href="/members">Your access</a>'}</div><div><h2>Present from your phone</h2><p>Use the touch controls for your customer view. Turn your phone sideways for a wider presentation.</p></div>
    <details><summary>Where are my saved photos and drafts?</summary><p>Photos, drafts and follow-ups saved in a browser stay in that browser’s workspace. Your computer, iPhone Safari and installed Home Screen app can have separate saved data. Add any needed model photos inside the app. PNG, JPEG and WebP are supported.</p></details>
    <details><summary>What about my daily planner reminders?</summary><p>Your planner reminders arrive through ChatGPT. In ChatGPT, open Settings, then Notifications, and turn on Push. Adding VINORYX to your Home Screen does not enable ChatGPT notifications.</p></details>
  </section>
</main></body></html>`);
}
