import { connectedDownload } from './desktop-download.mjs';
import { directoryAllowed, privateContactsResponse } from './private-contacts.mjs';
import { saveAccessRequest } from './access-state.mjs';
import { releaseCatalogResponse } from './release-catalog.mjs';
import { ownerAccessResponse, ownerUnreadCounts } from './owner-requests.mjs';
import { iphoneInstallView, withIphoneAppHead } from './iphone-app.mjs';
import { accountNamespace } from "./program.mjs";
import { adminView, membersView, errorView, inviteView } from "./console.mjs";

import { normalizeEmail, listInvitations, createInvitation, cancelInvitation, redeemInvitation } from "./invites.mjs";
import { betaPolicy, betaAllows } from "./beta-policy.mjs";
import { ensureAccessDirectory, listAccessPeople, mutateAccessPerson, ensurePersonMembership } from "./access-directory.mjs";
import { peopleAdminView } from "./people-view.mjs";
import { vehicleMediaResponse, vehicleMediaJSON } from "./vehicle-media.mjs";

import { handlePushoverRelay } from './queue-pushover.mjs';

const decision = {
  approve: { from: ["pending", "denied", "revoked"], to: "approved" },
  deny: { from: ["pending"], to: "denied" },
  revoke: { from: ["approved"], to: "revoked" },
};

const allStatuses = ["pending", "approved", "denied", "revoked"];
const directoryStatuses = ["all", "ready", "active", "paused", "removed", "not_joined", "invited", ...allStatuses];
const pageSize = 25;

const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "frame-ancestors 'self' https://chatgpt.com; base-uri 'self'; object-src 'none'",
  "Vary": "Cookie, oai-authenticated-user-id, oai-authenticated-user-email",
};

function html(markup, status = 200, extraHeaders = {}) {
  return new Response(typeof markup === 'string' && /<head\b/i.test(markup) ? withIphoneAppHead(markup) : markup, {
    status, headers: { ...privateHeaders, "Content-Type": "text/html; charset=utf-8", ...extraHeaders },
  });
}

function problem(status, title, message, href, link) {
  return html(errorView({ title, message, href, link }), status);
}

function redirect(path) {
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: path } });
}

function identity(request) {
  const id = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email")?.trim();
  return id && email && id.length <= 512 && email.length <= 320 ? { id, email } : null;
}

// Sites verifies the email. The first matching authenticated owner binds the sole
// slot to their Site-scoped account ID. A later account using that email cannot
// inherit the role, and a member decision can never assign the owner slot.
async function isOwner(db, user, ownerEmail) {
  const select = () => db.prepare("SELECT user_id FROM site_owner WHERE slot = 1").first();
  let owner = await select();
  if (!owner && ownerEmail?.trim().toLowerCase() === user.email.toLowerCase()) {
    await db.prepare("INSERT INTO site_owner (slot, user_id) VALUES (1, ?) ON CONFLICT(slot) DO NOTHING")
      .bind(user.id).run();
    owner = await select();
  }
  return owner?.user_id === user.id;
}

function formValid(request, url) {
  const origin = request.headers.get("origin");
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/x-www-form-urlencoded") return false;
  const site = request.headers.get("sec-fetch-site");
  if (origin === url.origin) return !site || site === "same-origin";
  // A privacy-preserving browser can send Origin: null on its own form POST.
  // Browser-controlled Fetch Metadata proves this is still same-origin. Never
  // accept same-site/cross-site, a foreign Origin, or an unproven null origin.
  return (origin === null || origin === "null") && site === "same-origin";
}

async function queueSoundPayload(request) {
  const maximum = 8192;
  if (Number(request.headers.get('content-length')) > maximum) return {error:413};
  const reader = request.body?.getReader();
  if (!reader) return {error:400};
  const chunks = []; let length = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maximum) { await reader.cancel(); return {error:413}; }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.byteLength; }
    return {payload:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};
  } catch { return {error:400}; }
  finally { reader.releaseLock(); }
}

function validPage(value) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function adminQuery(url) {
  const raw = url.searchParams.get("status");
  return {filter: directoryStatuses.includes(raw) ? raw : "all",
    q: String(url.searchParams.get("q") || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 120),
    page: validPage(url.searchParams.get("page"))};
}

function adminPath({filter = "all", q = "", page = 1}) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return "/admin" + (params.size ? "?" + params : "");
}

// Only admin list state survives a POST. External URLs, other routes and
// arbitrary query parameters cannot become redirect destinations.
function returnLocation(raw, url) {
  const fallback = new URL("/admin", url.origin);
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.length > 2048) return fallback;
  try {
    const parsed = new URL(raw, url.origin);
    if (parsed.origin !== url.origin || parsed.pathname !== "/admin" || parsed.hash) return fallback;
    return new URL(adminPath(adminQuery(parsed)), url.origin);
  } catch { return fallback; }
}

function emptyCounts() { return {all: 0, pending: 0, approved: 0, denied: 0, revoked: 0}; }
function countRows(rows) {
  const counts = emptyCounts();
  for (const {status, total} of rows) if (allStatuses.includes(status)) {
    counts[status] = Number(total); counts.all += Number(total);
  }
  return counts;
}

export async function adminData(db, url, beta) {
  const {filter, q, page: requestedPage} = adminQuery(url);
  const query = q.toLowerCase();
  const matchingNames = beta.testers.filter(tester => tester.name.toLowerCase().includes(query)).map(tester => tester.email);
  // Search text is literal: a percent sign or underscore is not a wildcard.
  const like = "%" + query.replace(/[\\%_]/g, "\\$&") + "%";
  const search = query ? `(lower(email) LIKE ? ESCAPE '\\'${matchingNames.length ? " OR lower(email) IN (" + matchingNames.map(() => "?").join(",") + ")" : ""})` : "";
  const searchArgs = query ? [like, ...matchingNames] : [];
  const grouped = await db.prepare("SELECT status, COUNT(*) AS total FROM memberships GROUP BY status").all();
  const counts = countRows(grouped.results);
  const matching = query ? await db.prepare(`SELECT status, COUNT(*) AS total FROM memberships WHERE ${search} GROUP BY status`).bind(...searchArgs).all() : grouped;
  const matchCounts = countRows(matching.results);
  const invitations = await listInvitations(db);
  const names = new Map(beta.testers.map(tester => [tester.email, tester.name]));
  const testerEmails = [...names.keys()];
  const accounts = testerEmails.length ? (await db.prepare(`SELECT user_id, email, status, requested_at, updated_at, revision FROM memberships
    WHERE lower(email) IN (${testerEmails.map(() => "?").join(",")}) ORDER BY updated_at DESC, revision DESC, user_id`).bind(...testerEmails).all()).results : [];
  const roster = beta.testers.map(tester => {
    const found = accounts.find(row => normalizeEmail(row.email) === tester.email);
    return {...tester, member: found ? {...found, betaEligible: betaAllows(beta, found.email)} : null,
      invitation: invitations.find(row => normalizeEmail(row.email) === tester.email) || null};
  });
  const rosterCounts = Object.fromEntries(directoryStatuses.map(status => [status, 0]));
  const rosterMatchCounts = {...rosterCounts};
  for (const row of roster) {
    const status = row.invitation && (!row.member || row.member.status === "pending") ? "invited" : row.member?.status || "not_joined";
    rosterCounts.all++; rosterCounts[status]++;
    if (!query || row.email.includes(query) || row.name.toLowerCase().includes(query)) {rosterMatchCounts.all++; rosterMatchCounts[status]++;}
  }
  const conditions = search ? [search] : [], args = [...searchArgs];
  let totalMatching = matchCounts[filter] ?? 0;
  if (allStatuses.includes(filter)) {conditions.push("status = ?"); args.push(filter);}
  if (filter === "not_joined") conditions.push("0 = 1");
  if (filter === "pending") {
    // Directory status gives a live invitation precedence over pending.
    // Apply the same rule before pagination, so hidden invited accounts cannot
    // push real Needs approval entries onto an apparently empty later page.
    conditions.push("NOT EXISTS (SELECT 1 FROM invitations WHERE invitations.email = lower(memberships.email) AND expires_at > ?)");
    args.push(Date.now());
  }
  if (filter === "invited") {
    conditions.push("status = 'pending' AND EXISTS (SELECT 1 FROM invitations WHERE invitations.email = lower(memberships.email) AND expires_at > ?)");
    args.push(Date.now());
  }
  if (filter === "pending" || filter === "invited") {
    const count = await db.prepare(`SELECT COUNT(*) AS total FROM memberships WHERE ${conditions.join(" AND ")}`).bind(...args).first();
    totalMatching = Number(count.total);
  }
  const pages = Math.max(1, Math.ceil(totalMatching / pageSize));
  const page = Math.min(requestedPage, pages);
  const condition = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
  const ordering = "ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, updated_at DESC, user_id";
  const {results} = await db.prepare(`SELECT user_id, email, status, requested_at, updated_at, revision
    FROM memberships ${condition} ${ordering} LIMIT ? OFFSET ?`).bind(...args, pageSize, (page - 1) * pageSize).all();
  return {rows: results.map(row => ({...row, name: names.get(normalizeEmail(row.email)) || "", betaEligible: betaAllows(beta, row.email)})),
    counts, matchCounts, totalMatching, page, pages, filter, q, returnTo: adminPath({filter, q, page}),
    notice: beta.valid ? null : "Beta invitations are paused because the tester list needs correction.",
    notices: [], invitations, testers: beta.configured ? beta.testers : null, roster, rosterCounts, rosterMatchCounts, inviteCreated: null};
}

async function listMembers(db, url, beta, extra = {}, status = 200) {
  // Old invitation responses remain available for already-open owner tabs.
  if (extra.inviteCreated) return html(adminView({...await adminData(db, url, beta), ...extra}), status);
  const {q, filter} = adminQuery(url);
  const initialized = await db.prepare('SELECT slot FROM access_directory_state WHERE slot = 1').first();
  const notices = [...(!initialized ? [{kind: 'warning', message: 'The earlier people list could not be loaded. Add the correct names and ChatGPT emails below to rebuild it. Your owner access is available.'}] : []), ...(extra.notices || [])];
  return html(peopleAdminView({people: await listAccessPeople(db), unread: await ownerUnreadCounts(db), q, filter,
    returnTo: adminPath({q, filter}), memberLink: new URL('/app', url.origin).toString(), ...extra, notices}), status);
}

async function adminProblem(db, url, beta, status, message) {
  return listMembers(db, url, beta, {notices: [{kind: "error", message}]}, status);
}

async function decideMembership(request, db, beta, url) {
  const body = await request.formData();
  const location = returnLocation(body.get("return_to"), url);
  const target = body.get("user_id");
  const revision = Number(body.get("revision"));
  const action = body.get("action");
  const move = Object.hasOwn(decision, action) ? decision[action] : null;
  if (typeof target !== "string" || !target || target.length > 512 ||
      !Number.isSafeInteger(revision) || revision < 1 || !move) {
    return adminProblem(db, location, beta, 400, "Choose an available membership action. No account was changed.");
  }
  if (action === 'approve') {
    const account = await db.prepare('SELECT email FROM memberships WHERE user_id = ?').bind(target).first();
    const person = account && (await listAccessPeople(db)).find(row => row.email === normalizeEmail(account.email));
    if (!person || person.state === 'removed') return adminProblem(db, location, beta, 403, 'Add or restore this person in People & access first. No account was changed.');
  }
  const owner = await db.prepare('SELECT user_id FROM site_owner WHERE slot = 1').first();
  if (target === owner?.user_id) return adminProblem(db, location, beta, 403, 'Your owner account cannot be changed from the member list.');
  const slots = move.from.map(() => "?").join(",");
  const now = Date.now();
  const [result] = await db.batch([
    db.prepare(`UPDATE memberships SET status = ?, updated_at = ?, revision = revision + 1
    WHERE user_id = ? AND revision = ? AND status IN (${slots})`)
    .bind(move.to, now, target, revision, ...move.from),
    db.prepare(`DELETE FROM invitations WHERE email = (
      SELECT lower(email) FROM memberships WHERE user_id = ? AND revision = ? AND status = ? AND updated_at = ?
    )`).bind(target, revision + 1, move.to, now),
    db.prepare(`UPDATE access_people SET state = ?, updated_at = ?, revision = revision + 1
      WHERE email = (SELECT lower(email) FROM memberships WHERE user_id = ? AND revision = ? AND status = ? AND updated_at = ?)
        AND state <> 'removed'`)
      .bind(action === 'approve' ? 'allowed' : 'paused', now, target, revision + 1, move.to, now),
  ]);
  if (result.meta.changes !== 1) {
    return adminProblem(db, location, beta, 409, "This membership changed. Review its current status before choosing another action.");
  }
  return redirect(location.pathname + location.search);
}

export async function portal(request, env, getProgram, showcase) {
  // Only an explicitly public-safe tour may be served before membership is checked.
  const publicTour = typeof showcase === 'string' && showcase.includes('data-vinoryx-public-tour="synthetic"')
    ? showcase.replaceAll('<!--VINORYX_OWNER_TOOLS-->', '') : null;
  const url = new URL(request.url);
  const path = url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "");
  const contacts = path === '/app/contacts';
  const releases = path === '/app/releases' || path === '/app/releases/review';
  const accessRequest = path === '/access-request';
  const inquiries = ['/admin/inquiries', '/admin/notifications', '/admin/export', '/admin/read', '/admin/requests', '/admin/profile'].includes(path);
  const vehicleMedia = path === "/app/vehicle-media";
  const queue = path === "/app/queue";
  const queueSound = path === "/app/queue/pushover";
  if (path !== "/" && path !== "/showcase" && path !== "/install" && !accessRequest && !/^\/(members|admin|app|invite)(?:\/|$)/.test(path)) return null;
  const read = ["/", "/showcase", "/members", "/admin", "/admin/desktop", "/admin/desktop.zip", "/admin/desktop/legacy", "/app", "/app/queue", "/invite", "/install", "/app/releases", "/app/contacts", "/admin/inquiries", "/admin/export", "/admin/notifications"].includes(path);
  const write = ["/invite/accept", "/admin/invites", "/admin/invites/revoke", "/admin/membership", "/admin/people", "/app/vehicle-media", "/app/queue/pushover", "/access-request", "/app/contacts", "/app/releases/review", "/admin/read", "/admin/requests", "/admin/profile"].includes(path);
  if (!read && !write) return problem(404, "Page unavailable", "Open the members area to continue.");
  const get = request.method === "GET" || request.method === "HEAD";
  if (!(get && read) && !(request.method === "POST" && write)) {
    if (queueSound) return vehicleMediaJSON({ok:false,code:"method-unavailable"},405,{Allow:"POST"});
    if (vehicleMedia) return vehicleMediaJSON({error:'method-unavailable'},405,{Allow:'POST'});
    return html(errorView({ title: "Method unavailable", message: "Open the members area to continue." }),
      405, { Allow: read ? "GET, HEAD" : "POST" });
  }
  const acceptedPost = queueSound
    ? request.headers.get('origin') === url.origin && request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json'
    : formValid(request, url);
  if (request.method === 'POST' && write && !acceptedPost) {
    if (queueSound) return vehicleMediaJSON({ok:false, code:'request-declined',message:'Open Queue settings in your signed-in controller.'}, 403);
    if (vehicleMedia) return vehicleMediaJSON({error:'request-declined'},403);
    return problem(403, "Request declined", "Open your members area and try the action again.");
  }
  const user = identity(request);
  if (accessRequest) {
    try {
      const db = env.DB.withSession ? env.DB.withSession("first-primary") : env.DB;
      return await saveAccessRequest(request, db, user);
    } catch {
      return vehicleMediaJSON({ok: false, message: 'Your request could not be saved. Please try again.'}, 503);
    }
  }
  if (!user) {
    if (path === '/showcase' && publicTour) return html(request.method === 'HEAD' ? null : publicTour);
    if (contacts || releases) return vehicleMediaJSON({ok:false, message:'Sign in to open your workspace.'},401);
    if (queueSound) return vehicleMediaJSON({ok:false,code:'sign-in-required'},401);
    if (path === '/invite') return html(inviteView({user: null}));
    if (vehicleMedia) return vehicleMediaJSON({error:'sign-in-required'},401);
    if (write) return problem(401, "Sign in first", "Sign in with ChatGPT to continue.");
    return html(membersView({ user: null, status: "none", owner: false, installRequested: path === "/install" }), ["/", "/members"].includes(path) ? 200 : 401);
  }

  try {
    const db = env.DB.withSession ? env.DB.withSession("first-primary") : env.DB;
    const owner = await isOwner(db, user, env.OWNER_EMAIL);
    const beta = betaPolicy(env.BETA_TESTERS);
    await ensureAccessDirectory(db, beta, env.OWNER_EMAIL);
    if (path.startsWith("/admin")) {
      if (!owner) return problem(403, "Owner access required", "Membership decisions are reserved for the site owner.");
      if (inquiries) return await ownerAccessResponse(request, db, user, privateHeaders);
      if (path === '/admin/people') {
        const body = await request.formData(), location = returnLocation(body.get('return_to'), url);
        if (body.get('action') === 'replace' && body.get('confirm_replace') !== 'yes') {
          return adminProblem(db, location, beta, 400, 'Confirm that replacing this person will stop their access. No person was changed.');
        }
        const result = await mutateAccessPerson(db, {
          action: body.get('action'), id: body.get('id'), revision: Number(body.get('revision')),
          name: body.get('name'), email: body.get('email'), organization: body.get('organization'), owner: user,
        });
        return listMembers(db, location, beta, {notices: [{kind: result.ok ? 'success' : 'error', message: result.message}]}, result.status || (result.ok ? 200 : 400));
      }
      if (path === "/admin/invites") {
        const body = await request.formData(), location = returnLocation(body.get("return_to"), url);
        const email = normalizeEmail(body.get("email"));
        if (!email || email === user.email.toLowerCase()) return adminProblem(db, location, beta, 400, "Enter the tester’s ChatGPT account email. No invitation was created.");
        const person = (await listAccessPeople(db)).find(row => row.email === email && row.state === 'allowed');
        if (!person) return adminProblem(db, location, beta, 403, 'Add or restore this person in People & access first. No invitation was created.');
        const invitation = await createInvitation(db, email);
        if (!invitation) return adminProblem(db, location, beta, 409, "This account already has a membership. Use its access controls below instead of creating another invitation.");
        const link = new URL("/invite", url.origin);
        link.hash = invitation.token;
        return listMembers(db, location, beta, {inviteCreated: {url: link.toString(), email, expiresAt: invitation.expiresAt}}, 201);
      }
      if (path === "/admin/invites/revoke") {
        const body = await request.formData(), location = returnLocation(body.get("return_to"), url);
        const cancelled = await cancelInvitation(db, body.get("id"));
        return cancelled ? redirect(location.pathname + location.search) : adminProblem(db, location, beta, 409, "This invitation is already closed or was replaced. The current invitation list is shown below.");
      }
      if (path === '/admin/desktop' || path === '/admin/desktop.zip') {
        if (typeof getProgram?.download === 'function') {
          try { return await connectedDownload(request, getProgram, privateHeaders, path.endsWith('.zip')); }
          catch { return problem(503, 'Current download unavailable', 'Open the signed-in Manager or try the current download again.', '/app', 'Open VINORYX'); }
        }
        if (path.endsWith('.zip')) return problem(503, 'Current ZIP unavailable', 'Open the signed-in Manager.', '/app', 'Open VINORYX');
      }
      if (path === "/admin/desktop" || path === '/admin/desktop/legacy') {
        if (!/^libfile_[a-f0-9]+$/.test(env.DESKTOP_FILE_ID ?? "")) return problem(503, "Desktop download unavailable", "Please try again shortly.");
        const url = new URL("https://chatgpt.com/library");
        url.searchParams.set("file_id", env.DESKTOP_FILE_ID);
        url.searchParams.set("account_id", "personal");
        return redirect(url.toString());
      }
      return path === "/admin" ? await listMembers(db, url, beta) : await decideMembership(request, db, beta, url);
    }

    if (owner && (path === "/" || path === "/members")) return redirect("/admin");

    if (path === "/invite/accept") {
      const body = await request.formData(), token = body.get("token"), receipt = body.get("receipt");
      const person = (await listAccessPeople(db)).find(row => row.email === normalizeEmail(user.email) && row.state === 'allowed');
      if (owner || !person || !await redeemInvitation(db, token, user)) {
        return problem(410, "Invitation unavailable", "Open the newest invitation and sign in with the email the owner invited. If you already accepted, open your member portal.", "/members", "Member portal");
      }
      return redirect("/members?invitation=activated" + (typeof receipt === "string" && /^[a-f0-9]{32}$/.test(receipt) ? "&receipt=" + receipt : ""));
    }
    const access = owner ? null : await ensurePersonMembership(db, user, {allowBind: request.method === 'GET' && !/prefetch|prerender/i.test(request.headers.get('sec-purpose') || request.headers.get('purpose') || '')});
    const status = access?.status || 'none';
    if (releases) return releaseCatalogResponse(request,{db,user,owner,status,env});
    if (contacts) {
      if (!await directoryAllowed(db,user,owner,status === 'approved')) return vehicleMediaJSON({ok:false,message:'Private employee contacts require specific owner permission and active membership.'},403);
      return await privateContactsResponse(request,db,user,{owner,seed:env.PRIVATE_CONTACT_SEED});
    }
    if (queueSound) {
      if (!owner && status !== 'approved') return vehicleMediaJSON({ok:false,code:'member-access-required'},403);
      const body = await queueSoundPayload(request);
      if (body.error) return vehicleMediaJSON({ok:false,code:'invalid-request',message:'The phone settings request is invalid.'},body.error);
      return await handlePushoverRelay(body.payload);
    }
    if (queue) {
      if (!owner && status !== 'approved') return problem(403,'Membership required','Sign in with an approved VINORYX account.');
      if (typeof getProgram?.queue !== 'function') return problem(503,'Queue temporarily unavailable','Open Controller Home and try again.','/app','Open VINORYX');
      const response = await getProgram.queue({request,owner});
      const headers = new Headers(response.headers);
      for (const [key,value] of Object.entries(privateHeaders)) headers.set(key,value);
      return new Response(request.method === 'HEAD' ? null : response.body,{status:response.status,headers});
    }
    if (path === '/invite') return owner || status === 'approved' ? redirect('/app') : html(membersView({user, status, owner: false}));
    if (vehicleMedia) {
      if (!owner && status !== 'approved') return vehicleMediaJSON({error:'member-access-required'},403);
      return await vehicleMediaResponse(request,env);
    }
    if (path === '/showcase' && !owner && status !== 'approved' && publicTour) return html(request.method === 'HEAD' ? null : publicTour);
    if ((path === "/" || path === "/showcase") && (owner || status === "approved") && typeof showcase === "string") {
      return html(request.method === "HEAD" ? null : showcase.replace("<!--VINORYX_OWNER_TOOLS-->", owner ? '<div class="owner-quick-actions"><a class="action primary" href="/admin#queue-alert">Queue Alert ↗</a><a class="tour-link" href="/admin">Admin hub ↗</a></div>' : ""));
    }
    const programAvailable = getProgram?.available?.({ owner }) ?? true;
    if (path === "/install" && (owner || status === "approved")) {
      return html(request.method === "HEAD" ? null : iphoneInstallView({ owner }));
    }
    if (path === "/app" && (owner || status === "approved")) {
      if (!programAvailable) return problem(503, "Program temporarily unavailable", "Return to your members area for the latest availability.");
      if (request.method === "HEAD") {
        return new Response(null, { status: 204, headers: { ...privateHeaders, "X-Vinoryx-Workspace": await accountNamespace(user.id) } });
      }
      const program = await getProgram({ owner, request });
      const headers = new Headers(program.headers);
      for (const [key, value] of Object.entries(privateHeaders)) {
        // The preserved presentation embeds PDF brochures; console-only CSP
        // object restrictions must not change that established behavior.
        if (key !== "Content-Security-Policy") headers.set(key, value);
      }
      headers.set("Content-Security-Policy", "frame-ancestors 'self' https://chatgpt.com");
      return new Response(program.body, { status: program.status, headers });
    }
    const invitationActivated = !owner && status === "approved" && path === "/members" && url.searchParams.get("invitation") === "activated";
    const receipt = url.searchParams.get("receipt");
    const invitationReceipt = invitationActivated && /^[a-f0-9]{32}$/.test(receipt || "") ? receipt : "";
    return html(membersView({ user, status, owner, programAvailable, invitationActivated, invitationReceipt }), ["/app", "/install"].includes(path) ? 403 : 200);
  } catch {
    if (queueSound) return vehicleMediaJSON({ok:false,code:'service-unavailable'},503);
    if (vehicleMedia) {
      console.error('VINORYX_PORTAL_ERROR','VEHICLE_MEDIA_UNAVAILABLE');
      return vehicleMediaJSON({error:'vehicle-media-unavailable'},503);
    }
    const code = path === "/invite/accept" ? "INVITATION_ACTIVATION_UNAVAILABLE" : path === "/admin/invites" ? "INVITATION_CREATE_UNAVAILABLE" :
      path.startsWith("/admin") ? "ADMIN_WORKSPACE_UNAVAILABLE" : "MEMBER_WORKSPACE_UNAVAILABLE";
    // Fixed operation codes only: no identity, request body, token, or exception text.
    console.error("VINORYX_PORTAL_ERROR", code);
    const response = problem(503, "Workspace temporarily unavailable", "We couldn’t complete this request. Please try again shortly.",
      path === "/invite/accept" ? "/invite" : path.startsWith("/admin") ? "/admin" : "/members", "Try again");
    response.headers.set("X-Vinoryx-Error", code);
    return response;
  }
}
