// Verified Sites release records. For each promotion, refresh VINORYX_RELEASE_MANIFEST
// from the saved version and archive receipt before deploying that version.
const savedManifest = {
  "verifiedAt": "2026-11-23",
  "activeVersionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_b50aca36b2b081919b6679786fd5d96e",
  "releases": [
    {
      "number": 52,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_b50aca36b2b081919b6679786fd5d96e",
      "commit": "9241eea7425c5921b6535ff731b4cfb7a11baeac",
      "archiveHash": "sha256:85b8dfe4bd7e86030af294cf7a3fba1108c29623bf2779b123c71119960b4566",
      "sourceDate": "2026-11-23",
      "deploymentDate": "2026-11-23",
      "notes": "Darwin import recovery, Cash evidence and staff deal checks"
    },
    {
      "number": 51,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_3d8f121293008191a36e382c5ceca535",
      "commit": "1923b65bfb21de03d03b5e7b83f50f576c3ffb91",
      "archiveHash": "sha256:d1a8244096eea6076c64fc2c5e3c0d255e6479ea94f7189a2b8ed1cc83327ac4",
      "sourceDate": "2026-11-23",
      "deploymentDate": "2026-11-23",
      "notes": "Satin Manager header"
    },
    {
      "number": 50,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_fcac04bfcee08191af8fd8b21ad0fbec",
      "commit": "6ec35ec42862944f5119408223859067a8f4cb9d",
      "archiveHash": "sha256:882b398e99c689005e04ae18695462eb62e7d97483b2fedc193400c5de86ec46",
      "sourceDate": "2026-11-22",
      "notes": "Saved OCR and workflow draft"
    },
    {
      "number": 49,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_c13646eb215881919376dd0d5e436e9f",
      "commit": "0c60c24d0c31c2ddde57b4d601d0e02639496a2a",
      "archiveHash": "sha256:88e6a762130e69361d8ec4201447c6269a70dbb5d52c328f557f9fd4e36dc797",
      "sourceDate": "2026-11-22",
      "notes": "Saved Darwin screenshot evidence"
    },
    {
      "number": 48,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_df0a9ba40c8c81918cbfd94b6e346a63",
      "commit": "63a2dad884d00bd0ca07aea0c12a11f7211864e4",
      "archiveHash": "sha256:232297157877eb15283c6e3003497fb29b62d384072dd66abddba336b6ff4d18",
      "sourceDate": "2026-11-22",
      "deploymentDate": "2026-11-22",
      "notes": "Queue, Darwin screenshot import, payments and vehicle-photo reliability"
    },
    {
      "number": 47,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_3a9b036dd2088191b09abe8b6a6d9aa3",
      "commit": "8c0c951f37f7af95727c04d50c9506a5eab3151a",
      "archiveHash": "sha256:0eae59c11202776e545dc039997885c0b24f803edd72c921dfc053ee45000680",
      "sourceDate": "2026-11-21",
      "notes": "Rounded presentation cards and mountain opening"
    },
    {
      "number": 46,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_8d2db70ea93c8191aa0e7580ee836288",
      "commit": "7213702fd5c937da046770b6e1207af43a63e46b",
      "archiveHash": "sha256:5dd8bbf89063da738d39297d9bcb84f15ae8de3d995f2cb70ed6e14ddc052ed2",
      "sourceDate": "2026-11-21",
      "notes": "Queue startup and consecutive deal alerts"
    },
    {
      "number": 45,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_8afd8d329c6c8191bb78d4d103b14d20",
      "commit": "ddc3e44409352650df1d232018ad3630d1a52474",
      "archiveHash": "sha256:ef1df79421e80fad5067a6a1ce9966da9246ace4793bdea1e8963985554176ad",
      "sourceDate": "2026-11-21",
      "deploymentDate": "2026-11-21",
      "notes": "Approved customer pricing menu"
    },
    {
      "number": 44,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_b4067416c9bc81918e4e80bceb034a28",
      "commit": "98687680658940ffdfb0d157a844f24296346002",
      "archiveHash": "sha256:f570c6f94d75949a5b3f0529a76cab10f6ad87a7b7783da5d5d1fc54edd08e76",
      "sourceDate": "2026-11-21",
      "notes": "Customer menu revision"
    },
    {
      "number": 43,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_74c02c27917c8191ab25b04a8b57b8fd",
      "commit": "ecdca768ead0d4e97d938125b286ee67ccc05bce",
      "archiveHash": "sha256:8c6dbd75e107d31d413c3428e47443e15678884c01392469ccb1ea65c13f35bc",
      "sourceDate": "2026-11-21",
      "notes": "Compact controller, Go To bar and 1Care price cap"
    }
  ]
};

const projectId = 'appgprj_6afdcaf83c888191ae2e05b1a98657ae';
const siteVersion = new RegExp('^' + projectId + '~appgver_[0-9a-f]{32}$');
const date = /^\d{4}-\d{2}-\d{2}$/;
const createReviewTable = `CREATE TABLE IF NOT EXISTS vinoryx_release_reviews (
  revision INTEGER PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  actor_id TEXT NOT NULL,
  base_version TEXT NOT NULL,
  target_version TEXT NOT NULL,
  target_commit TEXT NOT NULL,
  target_archive TEXT NOT NULL,
  requested_at INTEGER NOT NULL
)`;

function json(body, status = 200, head = false) {
  return new Response(head ? null : JSON.stringify(body), {status, headers: {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow',
  }});
}

// A replacement manifest is a trusted server binding refreshed by the release
// process. Input order is the native promotion order, including rollbacks.
export function releaseCatalog(env = {}) {
  const source = env.VINORYX_RELEASE_MANIFEST ? JSON.parse(env.VINORYX_RELEASE_MANIFEST) : savedManifest;
  if (!source || !date.test(source.verifiedAt) || !Array.isArray(source.releases)) throw new Error('Invalid release manifest');
  const seen = new Set();
  const numbers = new Set();
  const entries = [];
  for (const row of source.releases) {
    if (!row || !siteVersion.test(row.versionId) || !Number.isSafeInteger(row.number) || row.number < 1 ||
        !/^[0-9a-f]{40}$/.test(row.commit) || !/^sha256:[0-9a-f]{64}$/.test(row.archiveHash) ||
        seen.has(row.versionId) || numbers.has(row.number)) continue;
    seen.add(row.versionId);
    numbers.add(row.number);
    entries.push({
      number: row.number, versionId: row.versionId, commit: row.commit, archiveHash: row.archiveHash,
      sourceDate: date.test(row.sourceDate) ? row.sourceDate : null,
      deploymentDate: date.test(row.deploymentDate) ? row.deploymentDate : null,
      notes: typeof row.notes === 'string' ? row.notes.slice(0,160) : '',
      reviewable: row.reviewable !== false,
    });
  }
  const active = entries.find(row => row.versionId === source.activeVersionId);
  if (!active) throw new Error('Missing verified production release');
  return {active, verifiedAt: source.verifiedAt,
    releases: [active, ...entries.filter(row => row !== active).slice(0,9)]};
}

async function latestRevision(db) {
  const table = await db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name='vinoryx_release_reviews'").first();
  if (!table) return 0;
  const row = await db.prepare('SELECT COALESCE(MAX(revision),0) AS revision FROM vinoryx_release_reviews').first();
  return row.revision;
}

function validPost(request) {
  const target = new URL(request.url);
  const origin = request.headers.get('Origin');
  const site = request.headers.get('Sec-Fetch-Site');
  const type = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  return type === 'application/x-www-form-urlencoded' &&
    (origin === target.origin && (!site || site === 'same-origin') ||
      (!origin || origin === 'null') && site === 'same-origin');
}

async function recordReview(request, catalog, {db,user}) {
  if (!validPost(request)) return json({error:'Use the release control inside Manager.'},403);
  const form = await request.formData();
  const expected = form.get('revision');
  const requestId = form.get('requestId');
  const target = catalog.releases.find(row => row.versionId === form.get('target'));
  if (form.get('confirm') !== 'review' || !target || !target.reviewable || target === catalog.active ||
      target.commit !== form.get('commit') || !/^\d{1,12}$/.test(expected || '') ||
      !/^[0-9a-f-]{36}$/i.test(requestId || '')) return json({error:'Select and confirm a complete archived release.'},400);
  if (form.get('base') !== catalog.active.versionId) return json({error:'The verified production release changed. Reopen the selector.'},409);
  await db.prepare(createReviewTable).run();
  const args = [Number(expected) + 1, requestId, user.id, catalog.active.versionId,
    target.versionId, target.commit, target.archiveHash, Date.now(), Number(expected)];
  // Compare-and-insert is atomic across simultaneous Workers. Retried POSTs
  // use their original idempotency key and retain the original review receipt.
  await db.prepare(`INSERT INTO vinoryx_release_reviews
    (revision,request_id,actor_id,base_version,target_version,target_commit,target_archive,requested_at)
    SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM vinoryx_release_reviews)=?
    ON CONFLICT DO NOTHING`).bind(...args).run();
  const receipt = await db.prepare('SELECT * FROM vinoryx_release_reviews WHERE request_id=?').bind(requestId).first();
  if (receipt?.actor_id !== user.id || receipt.base_version !== catalog.active.versionId ||
      receipt.target_version !== target.versionId || receipt.target_commit !== target.commit ||
      receipt.target_archive !== target.archiveHash) {
    return json({error:'Another review was recorded. Reopen the selector before submitting.'},409);
  }
  return json({state:'review-recorded', revision:receipt.revision, number:target.number,
    message:`Review recorded for Site v${target.number}. Open VINORYX in Work > Sites, verify the saved version and commit, then use the native publishing control when ready.`});
}

export async function releaseCatalogResponse(request, context) {
  const path = new URL(request.url).pathname.replace(/\/$/,'');
  if (!context.user?.id) return json({error:'Sign in to VINORYX.'},401);
  if (!context.owner && context.status !== 'approved') return json({error:'Member access required.'},403);
  const isReview = path === '/app/releases/review';
  if (!isReview && path !== '/app/releases') return json({error:'Unknown release action.'},404);
  if (isReview && !context.owner) return json({error:'Owner access required.'},403);
  if (isReview ? request.method !== 'POST' : !['GET','HEAD'].includes(request.method)) return json({error:'Method unavailable.'},405);
  try {
    const catalog = releaseCatalog(context.env);
    if (isReview) return await recordReview(request, catalog, context);
    const view = {activeNumber:catalog.active.number, verifiedAt:catalog.verifiedAt, canReview:!!context.owner};
    if (context.owner && request.method === 'GET') Object.assign(view,{activeVersionId:catalog.active.versionId,
      releases:catalog.releases, revision:await latestRevision(context.db)});
    return json(view,200,request.method === 'HEAD');
  } catch {
    return json({error:'Release information is unavailable. Reopen the selector to try again.'},503,request.method === 'HEAD');
  }
}
