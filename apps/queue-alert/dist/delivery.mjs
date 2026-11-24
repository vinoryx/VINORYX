const endpoint = 'https://ntfy.sh/';
const publicTopicPattern = /^[A-Za-z0-9_-]{16,64}$/;

const notifications = Object.freeze({
  test: {
    title: 'Queue Alert · Phone test',
    message: 'Phone test. Confirm this alert reached your locked phone.',
    tag: 'white_check_mark',
  },
  call: {
    title: 'Queue Alert · Activity detected',
    message: 'The selected Zoom area changed. Check your queue.',
    tag: 'bell',
  },
  reminder: {
    title: 'Queue Alert · Call reminder',
    message: 'The watched area still matches the call alert. Check Zoom at your desk.',
    tag: 'bell',
  },
  deal: {
    title: 'Queue Alert · Check your deal',
    message: 'Possible auto-answered Zoom deal. The participant area changed. Return to your desk now.',
    tag: 'bell',
  },
  dealReminder: {
    title: 'Queue Alert · Deal reminder',
    message: 'The watched area still looks active. Check the auto-answered deal at your desk.',
    tag: 'bell',
  },
  paused: {
    title: 'Queue Alert · Monitoring paused',
    message: 'Return to your desk and check the watcher before relying on alerts.',
    tag: 'warning',
  },
  captureLost: {
    title: 'Queue Alert · Screen disconnected',
    message: 'Screen capture ended. Return to your desk to reconnect.',
    tag: 'warning',
  },
  failure: {
    title: 'Queue Alert · Check the watcher',
    message: 'The watcher needs attention. Return to your desk.',
    tag: 'warning',
  },
});

class DeliveryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DeliveryError';
    this.code = code;
  }
}

function serviceFailure(status) {
  if (status === 429) {
    return Object.assign(new DeliveryError('rate-limited', 'ntfy reached a sending limit. Monitoring continues.'), {retryable:true,retryAfterMs:2000});
  }
  if (status === 401 || status === 403) {
    return new DeliveryError('rejected', 'ntfy denied this topic. Check the topic and its publishing permissions.');
  }
  if (status >= 400 && status < 500 && status !== 408) {
    return new DeliveryError('rejected', 'ntfy rejected the alert. Check the topic and send a new phone test.');
  }
  return new DeliveryError('uncertain', 'ntfy did not confirm this alert. Check your phone and connection.');
}

/**
 * One attempt per invocation. An interrupted response can follow a successful
 * send. A caller can explicitly send a new test after checking the phone.
 * A service acknowledgement measures only delivery from this browser to ntfy.
 */
export async function sendNotification(topic, kind, { fetchImpl = globalThis.fetch, timeoutMs = 4500, testCode, eventId, title: customTitle, message: customMessage } = {}) {
  if (typeof topic !== 'string' || !publicTopicPattern.test(topic) || topic !== topic.trim()) {
    throw new DeliveryError('invalid-topic', 'Enter a topic with 16–64 letters, numbers, underscores or hyphens.');
  }
  if (!Object.hasOwn(notifications, kind)) {
    throw new DeliveryError('invalid-kind', 'Choose a supported notification.');
  }

  if (testCode !== undefined && (kind !== 'test' || typeof testCode !== 'string' || !/^\d{4}$/.test(testCode))) {
    throw new DeliveryError('invalid-test', 'The phone test number is invalid.');
  }
  if (eventId !== undefined && (typeof eventId !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(eventId))) throw new DeliveryError('invalid-event','Invalid alert identifier.');
  const { title, message, tag } = notifications[kind];
  const safe = (value, fallback, limit) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit) : '') || fallback;
  const chosenTitle = kind === 'test' ? title : safe(customTitle,title,120);
  const displayTitle = testCode === undefined ? chosenTitle : chosenTitle + ' ' + testCode;
  const displayMessage = kind === 'test' ? message : safe(customMessage,message,500);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();

  try {
    // ntfy parses JSON at its root. A text/plain body avoids a CORS preflight.
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ topic, title: displayTitle, message:displayMessage, priority: 5, tags: [tag], ...(eventId ? {sequence_id:eventId}: {}) }),
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });

    if (!response.ok) throw serviceFailure(response.status);
    const receipt = await response.json();
    if (receipt?.event !== 'message' || receipt.topic !== topic ||
        typeof receipt.id !== 'string' || !receipt.id.trim()) {
      throw new DeliveryError('uncertain', 'The service returned an unrecognized receipt. Check your phone.');
    }

    return { accepted: true, elapsedMs: Math.round(performance.now() - started), receiptId:receipt.id };
  } catch (error) {
    if (error instanceof DeliveryError) throw error;
    // Provider / browser messages may contain the private topic. Use fixed copy.
    const message = controller.signal.aborted
      ? 'The alert timed out. Check your phone before sending another test.'
      : 'The alert could not be confirmed. Check your connection and your phone.';
    throw new DeliveryError('uncertain', message);
  } finally {
    clearTimeout(timer);
  }
}
