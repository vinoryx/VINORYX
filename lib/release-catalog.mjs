// Native Sites archive and deployment records verified November 22, 2026.
// Keep the last confirmed production release distinct from the code serving a preview.
const savedManifest = {
  "verifiedAt": "2026-11-22",
  "activeVersionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_df0a9ba40c8c81918cbfd94b6e346a63",
  "releases": [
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
    },
    {
      "number": 42,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_deb382fbc92081918cf94e8a76478e8f",
      "commit": "32949962e78ac38a40c408e1718f95d2241aad45",
      "archiveHash": "sha256:65b484b61096c99efa546f75f23e590f4f87cea14f933e2d3a4e183128dc0669",
      "sourceDate": "2026-11-21",
      "notes": "Queue, Store Ledger and customer workflow review"
    },
    {
      "number": 41,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_97b7fd6bc3d48191b1992738bf4e69de",
      "commit": "63c523a1796a9de32e74a3687c459ce1b610508c",
      "archiveHash": "sha256:ae0ec6d986d3fe915720ac3566880f381cc091d7a895c2f490d07558122aa1b5",
      "sourceDate": "2026-11-20",
      "notes": "Controller header and screenshot store matching"
    },
    {
      "number": 40,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_d66a6559bdc881918da55e908bc6e26b",
      "commit": "e6401527ffe3e29ff9655de8252987ca3c8ca7a3",
      "archiveHash": "sha256:1fa6b33e8754bf1c97cc16e516efb9851e91fc29c41b5afdc8a6e35da1ef2949",
      "sourceDate": "2026-11-20",
      "notes": "Automotive site and presentation styling"
    },
    {
      "number": 39,
      "versionId": "appgprj_6afdcaf83c888191ae2e05b1a98657ae~appgver_f69f3ed6662c8191991bb6785717b05f",
      "commit": "bb38386fc52b766447a909dc1afe9cc3b53e4d4a",
      "archiveHash": "sha256:5b863d40aab2c172cbe0e684094982a52676d2254b3ec3fc8d67f24f1c6c7132",
      "sourceDate": "2026-11-20",
      "notes": "iPhone Home Screen support"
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
