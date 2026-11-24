#!/usr/bin/env node
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { prepareCandidate } = require('./historical-candidate.cjs');
const { SCENIC_URL, findApprovedScenicAsset } = require('./private-scene-asset.cjs');

const execFileAsync = promisify(execFile);
const root = path.resolve(__dirname, '..');
const source = path.join(root, '.vinoryx-private-recovery', 'VINORYX_R5.10.30-rc.7_connected.html');
const conceptSource = path.join(root, '.vinoryx-private-recovery', 'VINORYX_OWNER_CONCEPT_PREVIEW.html');
const expectedHash = '9a2a09c1abb844476f2673585ece8480fa5b54d943b323948c580fcd6d0f83db';
const expectedConceptHash = 'adb3c7975432155707b9f1c056b2ce214ec0f8871bcd5dd9385e73f60fc5e346';
const port = process.env.VINORYX_PREVIEW_PORT === undefined ? 4173 : Number(process.env.VINORYX_PREVIEW_PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid VINORYX_PREVIEW_PORT.');
const localOcr = process.env.VINORYX_LOCAL_OCR === '1' || process.argv.includes('--ocr');
const requirePrivatePort = process.argv.includes('--require-private-port');
const csp = [
  "default-src 'none'", `script-src 'self' 'unsafe-inline' blob:${localOcr ? " 'wasm-unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "font-src 'self' data:", "media-src 'self' blob: data:", localOcr ? "connect-src 'self'" : "connect-src 'none'",
  "frame-src 'self' blob: data:", localOcr ? "worker-src 'self' blob:" : "worker-src blob:", "form-action 'none'",
  "base-uri 'self'", "object-src 'none'", "navigate-to 'self' blob: data:",
].join('; ');

const ocrAssets = {
  '/ocr/tesseract-5.1.1/tesseract.min.js': 'node_modules/tesseract.js/dist/tesseract.min.js',
  '/ocr/tesseract-5.1.1/worker.min.js': 'node_modules/tesseract.js/dist/worker.min.js',
  '/ocr/tesseract-5.1.1/tesseract-core.wasm.js': 'node_modules/tesseract.js-core/tesseract-core.wasm.js',
  '/ocr/tesseract-5.1.1/tesseract-core-simd.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-simd.wasm.js',
  '/ocr/tesseract-5.1.1/tesseract-core-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
  '/ocr/tesseract-5.1.1/tesseract-core-simd-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  '/ocr/tesseract-5.1.1/eng.traineddata.gz': 'node_modules/@tesseract.js-data/eng/4.0.0/eng.traineddata.gz',
};

const guard = `<script>
(() => {
  const allowed = (win, value) => {
    if (!value || value === 'about:blank') return true;
    try { const u = new URL(value, win.location.href); return u.origin === location.origin || u.protocol === 'blob:'; }
    catch { return false; }
  };
  const installed = new WeakSet();
  const protect = win => {
    try {
      if (!installed.has(win.document)) {
        installed.add(win.document);
        const originalOpen = win.open;
        win.open = function(url, ...args) {
          if (!allowed(win, url)) { console.warn('Offline preview blocked an external window'); return null; }
          return originalOpen.call(this, url, ...args);
        };
        win.document.addEventListener('click', event => {
          const link = event.target.closest && event.target.closest('a[href]');
          if (link && !allowed(win, link.href)) { event.preventDefault(); event.stopImmediatePropagation(); }
        }, true);
      }
      for (const frame of win.document.querySelectorAll('iframe')) if (frame.contentWindow) protect(frame.contentWindow);
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
    }
  };
  protect(window);
  setInterval(() => protect(window), 500);
})();
</script>`;

function prepareHtml() {
  const bytes = fs.readFileSync(source);
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== expectedHash) {
    throw new Error('Historical HTML does not match the recorded original SHA-256.');
  }
  const text = bytes.toString('utf8');
  const base = /<base\s+href="https:\/\/vinoryx-owner-preview\.super-ibex-0147\.chatgpt\.site\/?">\s*/gi;
  const matches = text.match(base);
  if (!matches || matches.length !== 1) throw new Error('Expected original owner-preview base tag was not found exactly once.');
  return text.replace(base, '<base href="/">\n' + guard);
}

function prepareConcept() {
  let bytes;
  try {
    bytes = fs.readFileSync(conceptSource);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== expectedConceptHash) {
    throw new Error('Owner concept preview failed its recorded SHA-256 check.');
  }
  return bytes;
}

async function verifyPrivatePort(codespace, run = execFileAsync, targetPort = port) {
  if (!codespace) throw new Error('Codespace name is unavailable.');
  const { stdout } = await run('gh', [
    'codespace', 'ports', '--codespace', codespace, '--json', 'sourcePort,visibility',
  ], { timeout: 10000, maxBuffer: 1024 * 1024 });
  const ports = JSON.parse(stdout);
  if (!Array.isArray(ports) || !ports.some(entry => entry.sourcePort === targetPort && entry.visibility === 'private')) {
    throw new Error(`Port ${targetPort} is not verified private.`);
  }
}

function start() {
  if (requirePrivatePort && !process.env.CODESPACE_NAME) {
    throw new Error('A Codespace is required for the private-port preview.');
  }
  const html = prepareHtml();
  const scenicFile = findApprovedScenicAsset(root);
  const candidate = prepareCandidate(html, {
    presentationProposal: process.env.VINORYX_PRESENTATION_PROPOSAL === '1',
    scenicAssetAvailable: !!scenicFile,
  });
  if (localOcr) {
    for (const asset of Object.values(ocrAssets)) {
      if (!fs.existsSync(path.join(root, asset))) throw new Error(`Local OCR asset missing: ${asset}. Run npm ci.`);
    }
  }
  const server = http.createServer(async (request, response) => {
    const headers = {
      'Content-Security-Policy': csp,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    };
    if (requirePrivatePort) {
      try {
        await verifyPrivatePort(process.env.CODESPACE_NAME);
      } catch {
        console.error('Preview request blocked: Codespaces port privacy could not be verified.');
        response.writeHead(503, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        return response.end('Private preview unavailable: port protection could not be verified.\n');
      }
    }
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { ...headers, Allow: 'GET, HEAD' });
      return response.end();
    }
    if (localOcr && Object.hasOwn(ocrAssets, pathname)) {
      const bytes = fs.readFileSync(path.join(root, ocrAssets[pathname]));
      response.writeHead(200, {
        ...headers,
        'Content-Type': pathname.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/octet-stream',
      });
      return response.end(request.method === 'HEAD' ? undefined : bytes);
    }
    if (pathname === '/concept') {
      let bytes;
      try {
        bytes = prepareConcept();
      } catch (error) {
        console.error('Unable to read the private concept preview:', error.message);
        response.writeHead(500, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        return response.end('Concept preview could not be read or verified.\n');
      }
      if (!bytes) {
        response.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        return response.end('Owner-supplied concept preview is not available locally.\n');
      }
      response.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8' });
      return response.end(request.method === 'HEAD' ? undefined : bytes);
    }
    if (pathname === SCENIC_URL) {
      if (!scenicFile) {
        response.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        return response.end(request.method === 'HEAD' ? undefined : 'Original mountain asset unavailable in this historical development preview.\n');
      }
      fs.readFile(scenicFile, (error, bytes) => {
        if (error) {
          console.error('Cannot read private scenic asset:', error.code);
          response.writeHead(500, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
          return response.end('Private scenic asset could not be read.\n');
        }
        response.writeHead(200, { ...headers, 'Content-Type': 'image/webp' });
        response.end(request.method === 'HEAD' ? undefined : bytes);
      });
      return;
    }
    if (!['/', '/app', '/candidate'].includes(pathname)) {
      response.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
      return response.end('Unavailable in offline historical preview.\n');
    }
    response.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : pathname === '/candidate' ? candidate : html);
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Historical offline preview listening on http://127.0.0.1:${port}/candidate`);
  });
  return server;
}

if (require.main === module) start();
module.exports = { prepareHtml, prepareConcept, start, verifyPrivatePort, csp, localOcr, ocrAssets };
