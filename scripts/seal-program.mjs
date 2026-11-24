import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, webcrypto } from "node:crypto";
import { gzipSync } from "node:zlib";

const [source, destination] = process.argv.slice(2);
if (!source || !destination || process.stdin.isTTY) throw new Error("Provide an input, output, and the deployment key on stdin.");
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const value = Buffer.concat(chunks).toString().trim();
const key = await webcrypto.subtle.importKey("raw", Buffer.from(value, "base64"), "AES-GCM", false, ["encrypt"]);
const html = await readFile(source, "utf8");
if (!html.includes("__VINORYX_ACCOUNT_NAMESPACE__")) throw new Error("Expected an account-scoped member build.");
const iv = randomBytes(12);
const encrypted = await webcrypto.subtle.encrypt({ name: "AES-GCM", iv }, key, gzipSync(html, {level: 9}));
await writeFile(destination, Buffer.concat([iv, Buffer.from(encrypted)]).toString("base64"));
