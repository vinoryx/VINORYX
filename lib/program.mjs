const namespaceToken = "__VINORYX_ACCOUNT_NAMESPACE__";
const toBytes = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

export async function unlockProgram(sealed, secret) {
  const payload = toBytes(sealed.trim());
  const key = await crypto.subtle.importKey("raw", toBytes(secret), "AES-GCM", false, ["decrypt"]);
  const compressed = await crypto.subtle.decrypt({ name: "AES-GCM", iv: payload.subarray(0, 12) }, key, payload.subarray(12));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

export async function accountNamespace(userId) {
  if (!userId) throw new Error("Missing signed-in workspace identity");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vinoryx/account/" + userId)));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function personalizedProgram(template, userId) {
  if (!template.includes(namespaceToken)) throw new Error("Missing account namespace marker");
  const namespace = await accountNamespace(userId);
  const markup = template.replaceAll(namespaceToken, namespace);
  return new Response(markup, {
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff" },
  });
}
