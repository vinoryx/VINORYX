/* Authenticated owner or approved member route. The caller validates identity, exact Origin,
 * POST and the 8 KiB body limit before invoking this fixed-provider relay.
 * Credentials are supplied per request; nothing is persisted or logged here. */
const keyPattern = /^[A-Za-z0-9]{30}$/;
const soundPattern = /^[A-Za-z0-9_-]{1,80}$/;
const excluded = new Set(['__proto__', 'constructor', 'prototype']);
const clean = (value, limit) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit) : '';
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const failure = (code, message, status = 400) => json({ok:false,code,message,retryable:false}, status);

export async function handlePushoverRelay(payload, {fetchImpl = globalThis.fetch, timeoutMs = 6000} = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !['sounds','notify'].includes(payload.operation)) return failure('rejected','Choose a supported phone sound action.');
  const token = payload.token;
  if (typeof token !== 'string' || !keyPattern.test(token)) return failure('rejected','Enter the 30-character Pushover application token.');
  let url, options;
  if (payload.operation === 'sounds') {
    // Pushover documents GET authentication for its sound catalogue. This URL
    // exists only in the server-to-provider call, never in navigation or logs.
    url = new URL('https://api.pushover.net/1/sounds.json');
    url.searchParams.set('token', token);
    options = {method:'GET'};
  } else {
    if (typeof payload.user !== 'string' || !keyPattern.test(payload.user)) return failure('rejected','Enter the 30-character Pushover user key.');
    if (!['test','call'].includes(payload.kind)) return failure('rejected','Choose a supported notification.');
    if (payload.testCode !== undefined && (payload.kind !== 'test' || typeof payload.testCode !== 'string' || !/^\d{4}$/.test(payload.testCode))) return failure('rejected','The phone test number is invalid.');
    if (payload.eventId !== undefined && (typeof payload.eventId !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(payload.eventId))) return failure('rejected','The alert identifier is invalid.');
    const device = payload.device ?? '', sound = payload.sound ?? '';
    if (typeof device !== 'string' || (device && !/^[A-Za-z0-9_-]{1,25}$/.test(device))) return failure('rejected','Use the Pushover device name shown in your account, or leave it blank.');
    if (typeof sound !== 'string' || (sound && (!soundPattern.test(sound) || excluded.has(sound)))) return failure('rejected','Choose a valid Pushover sound.');
    const test = payload.kind === 'test';
    const title = test ? 'Queue Alert · Phone test' + (payload.testCode ? ' ' + payload.testCode : '') : clean(payload.title, 120) || 'Queue Alert · Check Zoom';
    const message = test ? 'Phone sound test. Confirm this number and sound on your locked phone.' : clean(payload.message, 500) || 'The selected queue area changed. Please check Zoom.';
    const body = new URLSearchParams({token,user:payload.user,title,message,priority:'1'});
    if (device) body.set('device', device);
    if (sound) body.set('sound', sound); // Blank deliberately uses the app default.
    url = 'https://api.pushover.net/1/messages.json';
    options = {method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()};
  }
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), Math.max(100, Math.min(10000, Number(timeoutMs) || 6000)));
  try {
    const response = await fetchImpl(url, {...options,signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
    if (response.status === 429) return failure('rate-limited','Pushover reached a sending limit. Check your account; monitoring continues.',429);
    if (response.status >= 400 && response.status < 500) return failure('rejected','Pushover rejected these settings. Check your keys, selected sound and account allowance.',400);
    if (!response.ok) return failure('uncertain','Pushover did not confirm the request. Check your phone before trying again.',502);
    const result = await response.json();
    if (result?.status === 0) return failure('rejected','Pushover rejected these settings. Check your keys and selected sound.',400);
    if (result?.status !== 1) return failure('uncertain','Pushover returned an unrecognized receipt. Check your phone before trying again.',502);
    if (payload.operation === 'sounds') {
      if (!result.sounds || typeof result.sounds !== 'object' || Array.isArray(result.sounds)) return failure('uncertain','Pushover returned an unreadable sound list. Try loading it again.',502);
      const sounds = Object.create(null);
      for (const [id,label] of Object.entries(result.sounds).slice(0,250)) {
        if (soundPattern.test(id) && !excluded.has(id) && typeof label === 'string' && clean(label,120)) sounds[id] = clean(label,120);
      }
      return json({ok:true,sounds});
    }
    const receiptId = typeof result.request === 'string' && /^[A-Za-z0-9-]{1,100}$/.test(result.request) ? result.request : null;
    return json({ok:true,accepted:true,receiptId});
  } catch (_) {
    // Never expose a provider error, request URL, token or user key.
    return failure('uncertain',payload.operation === 'sounds' ? 'The sound list could not be loaded. Check the connection and try again.' : 'Phone delivery could not be confirmed. Check your phone before trying again.',502);
  } finally { clearTimeout(timer); }
}
