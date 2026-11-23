import test from 'node:test';
import assert from 'node:assert/strict';
import { sendNotification } from '../dist/delivery.mjs';

const topic = 'queue-1234567890abcdef';
const receipt = { id: 'A12BC345', event: 'message', topic };

test('current activity notification publishes generic text and reports service acceptance with its receipt ID', async () => {
  let attempts = 0;
  const result = await sendNotification(topic, 'call', { fetchImpl: async (url, options) => {
    attempts++;
    assert.equal(url, 'https://ntfy.sh/');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.redirect, 'error');
    assert.deepEqual(options.headers, { 'Content-Type': 'text/plain' });
    assert.deepEqual(JSON.parse(options.body), {
      topic, title: 'Queue Alert · Activity detected', message: 'The selected Zoom area changed. Check your queue.',
      tags: ['bell'], priority: 5,
    });
    return Response.json(receipt);
  } });
  assert.equal(attempts, 1);
  assert.deepEqual(Object.keys(result).sort(), ['accepted', 'elapsedMs', 'receiptId']);
  assert.equal(result.accepted, true);
  assert.equal(result.receiptId, receipt.id, 'a provider receipt is retained without claiming phone receipt');
  assert.ok(result.elapsedMs >= 0);
});

test('rejects malformed inputs before attempting a send', async () => {
  let calls = 0;
  const options = { fetchImpl: () => { calls++; } };
  for (const badTopic of ['too-short', topic + '\n', topic + '/new', 'a'.repeat(65)]) {
    await assert.rejects(sendNotification(badTopic, 'test', options), { code: 'invalid-topic' });
  }
  for (const badKind of ['__proto__', 'constructor', 'my arbitrary payload']) {
    await assert.rejects(sendNotification(topic, badKind, options), { code: 'invalid-kind' });
  }
  for (const eventId of ['', 'event with spaces', 'event\n1', 'event/1', 'x'.repeat(81), 42]) {
    await assert.rejects(sendNotification(topic, 'call', { ...options, eventId }), { code: 'invalid-event' });
  }
  assert.equal(calls, 0);
});

test('configured activity title and message sanitize controls and enforce independent length limits', async () => {
  const sent = [];
  const fetchImpl = async (_url, options) => { sent.push(JSON.parse(options.body)); return Response.json(receipt); };
  await sendNotification(topic, 'call', { title: '  Desk\tactivity\u0000 ', message: '\u0001Selected\narea changed\r ', fetchImpl });
  assert.equal(sent[0].title, 'Desk activity');
  assert.equal(sent[0].message, 'Selected area changed');
  assert.equal(/[\u0000-\u001f]/.test(sent[0].title + sent[0].message), false);
  await sendNotification(topic, 'call', { title: 'T'.repeat(121), message: 'M'.repeat(501), fetchImpl });
  assert.equal(sent[1].title, 'T'.repeat(120));
  assert.equal(sent[1].message, 'M'.repeat(500));
  assert.equal(sent[1].priority, 5);
  assert.deepEqual(sent[1].tags, ['bell']);
  assert.equal(sent[1].topic, topic);
});

test('blank, control-only and nonstring configured text fall back to nonblank activity defaults', async () => {
  for (const value of ['', ' \n\t ', '\u0000\u0001\u001f', null, 42, {}]) {
    let sent;
    await sendNotification(topic, 'call', { title: value, message: value, fetchImpl: async (_url, options) => {
      sent = JSON.parse(options.body); return Response.json(receipt);
    } });
    assert.equal(sent.title, 'Queue Alert · Activity detected');
    assert.equal(sent.message, 'The selected Zoom area changed. Check your queue.');
  }
});

test('eventId is stable as sequence_id across explicit attempts and distinct for a later event', async () => {
  const payloads = [];
  const eventId = 'activity_01234567-89ab';
  const fetchImpl = async (_url, options) => {
    payloads.push(JSON.parse(options.body));
    return payloads.length === 1 ? new Response('', { status: 429 }) : Response.json(receipt);
  };
  await assert.rejects(sendNotification(topic, 'call', { eventId, fetchImpl }), error => {
    assert.equal(error.code, 'rate-limited'); assert.equal(error.retryable, true); return true;
  });
  assert.equal(payloads.length, 1, 'the transport does not silently retry a request');
  const accepted = await sendNotification(topic, 'call', { eventId, fetchImpl });
  assert.equal(accepted.accepted, true);
  assert.equal(payloads[0].sequence_id, eventId);
  assert.equal(payloads[1].sequence_id, eventId);
  assert.deepEqual(payloads[1], payloads[0]);
  await sendNotification(topic, 'call', { eventId: 'next-event', fetchImpl });
  assert.equal(payloads[2].sequence_id, 'next-event');
  await sendNotification(topic, 'call', { eventId: 'a'.repeat(80), fetchImpl });
  assert.equal(payloads[3].sequence_id.length, 80);
  assert.ok(!Object.hasOwn(payloads[3], 'eventId'), 'the public payload uses the provider sequence_id field');
});

test('retention: legacy deal and dealReminder kinds keep their separate urgent defaults', async () => {
  const messages = [];
  const fetchImpl = async (_url, options) => {
    messages.push(JSON.parse(options.body));
    return Response.json(receipt);
  };
  for (const kind of ['deal', 'dealReminder']) {
    await sendNotification(topic, kind, { fetchImpl });
    await assert.rejects(sendNotification(topic, kind, { fetchImpl, testCode: '0042' }), { code: 'invalid-test' });
  }
  assert.deepEqual(messages, [
    { topic, title: 'Queue Alert · Check your deal',
      message: 'Possible auto-answered Zoom deal. The participant area changed. Return to your desk now.',
      tags: ['bell'], priority: 5 },
    { topic, title: 'Queue Alert · Deal reminder',
      message: 'The watched area still looks active. Check the auto-answered deal at your desk.',
      tags: ['bell'], priority: 5 },
  ]);
});

test('retention: legacy reminder kind remains available on a valid 64-character topic', async () => {
  const maximumTopic = 'a'.repeat(64);
  const result = await sendNotification(maximumTopic, 'reminder', { fetchImpl: async (_url, options) => {
    const payload = JSON.parse(options.body);
    assert.equal(payload.topic, maximumTopic);
    assert.match(payload.title, /reminder/i);
    assert.match(payload.message, /still matches/i);
    return Response.json({ ...receipt, topic: maximumTopic });
  } });
  assert.equal(result.accepted, true);
});

test('classifies server responses without leaking the topic or resending', async () => {
  for (const [status, code] of [[403, 'rejected'], [400, 'rejected'], [429, 'rate-limited'], [500, 'uncertain']]) {
    let attempts = 0;
    const fetchImpl = async () => {
      attempts++;
      return new Response(topic, { status });
    };
    await assert.rejects(sendNotification(topic, 'test', { fetchImpl }), error => {
      assert.equal(error.code, code);
      assert.equal(error.message.includes(topic), false);
      return true;
    });
    assert.equal(attempts, 1);
  }
});

test('validates receipts and treats network ambiguity as a single attempt', async () => {
  const responses = [
    () => Response.json({ ...receipt, topic: 'another-topic' }),
    () => Response.json({ ...receipt, event: 'keepalive' }),
    () => Response.json({ ...receipt, id: '' }),
    () => new Response('<html>Sign in required</html>'),
    () => { throw Error(topic); },
  ];
  for (const respond of responses) {
    let attempts = 0;
    const fetchImpl = async () => { attempts++; return respond(); };
    await assert.rejects(sendNotification(topic, 'call', { fetchImpl }), error => {
      assert.equal(error.code, 'uncertain');
      assert.equal(error.message.includes(topic), false);
      return true;
    });
    assert.equal(attempts, 1);
  }
});

test('timeout aborts the current activity request and does not retry the event', async () => {
  let attempts = 0;
  const fetchImpl = async (_url, { signal }) => {
    attempts++;
    await new Promise((_resolve, reject) =>
      signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  };
  await assert.rejects(sendNotification(topic, 'call', { fetchImpl, timeoutMs: 5 }), error => {
    assert.equal(error.code, 'uncertain');
    assert.match(error.message, /timed out/i);
    return true;
  });
  assert.equal(attempts, 1);
});

test('numbered phone tests use urgent priority and fixed test text even when activity text is configured', async () => {
  let sent = 0;
  const fetchImpl = async (_url, options) => {
    sent++;
    const payload = JSON.parse(options.body);
    assert.equal(payload.priority, 5);
    assert.equal(payload.title, 'Queue Alert · Phone test 0042');
    assert.equal(payload.message, 'Phone test. Confirm this alert reached your locked phone.');
    return Response.json(receipt);
  };
  await sendNotification(topic, 'test', { testCode: '0042', title: 'Configured activity title', message: 'Configured activity body', fetchImpl });
  await assert.rejects(sendNotification(topic, 'test', { testCode: 'arbitrary text', fetchImpl }), { code: 'invalid-test' });
  await assert.rejects(sendNotification(topic, 'call', { testCode: '0042', fetchImpl }), { code: 'invalid-test' });
  assert.equal(sent, 1);
});
