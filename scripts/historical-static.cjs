#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { prepareHtml, prepareConcept, csp, localOcr, ocrAssets } = require('./recovery-preview.cjs');
const { prepareCandidate } = require('./historical-candidate.cjs');
const { SCENIC_URL, SCENIC_RELATIVE, findApprovedScenicAsset } = require('./private-scene-asset.cjs');

const root = path.resolve(__dirname, '..');
const quarantine = path.join(root, '.vinoryx-private-recovery');
const marker = 'vinoryx-historical-static.json';

function build() {
  const baseline = prepareHtml();
  const scenicFile = findApprovedScenicAsset(root);
  const candidate = prepareCandidate(baseline, {
    presentationProposal: process.env.VINORYX_PRESENTATION_PROPOSAL === '1',
    scenicAssetAvailable: !!scenicFile,
  });
  const concept = prepareConcept();
  if (localOcr) {
    for (const asset of Object.values(ocrAssets)) {
      if (!fs.statSync(path.join(root, asset)).isFile()) throw new Error(`OCR asset is not a file: ${asset}`);
    }
  }
  const output = fs.mkdtempSync(path.join(quarantine, 'historical-static-'));
  fs.chmodSync(output, 0o700);
  for (const [file, text] of [['index.html', candidate], ['app/index.html', baseline], ['candidate/index.html', candidate]]) {
    const target = path.join(output, file);
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    fs.writeFileSync(target, text, { mode: 0o600 });
  }
  if (concept) {
    fs.mkdirSync(path.join(output, 'concept'), { mode: 0o700 });
    fs.writeFileSync(path.join(output, 'concept/index.html'), concept, { mode: 0o600 });
  }
  if (localOcr) {
    for (const [url, asset] of Object.entries(ocrAssets)) {
      const target = path.join(output, url.slice(1));
      fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
      fs.copyFileSync(path.join(root, asset), target, fs.constants.COPYFILE_EXCL);
      fs.chmodSync(target, 0o600);
    }
  }
  if (scenicFile) {
    const target = path.join(output, SCENIC_RELATIVE);
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    fs.copyFileSync(scenicFile, target, fs.constants.COPYFILE_EXCL);
    fs.chmodSync(target, 0o600);
  }
  fs.writeFileSync(path.join(output, marker), JSON.stringify({ csp, localOcr, concept: !!concept, scenic: !!scenicFile }), { mode: 0o600 });
  console.log(`Private historical build: ${output}`);
  console.log('Fictional data only. Do not publish: source requires privacy review and backend dependencies are missing.');
}

function serve(directory) {
  if (!directory) throw new Error('Supply the private build directory printed by build:historical.');
  const base = fs.realpathSync(quarantine);
  const output = fs.realpathSync(directory);
  if (path.dirname(output) !== base || !path.basename(output).startsWith('historical-static-')) {
    throw new Error('The build must be an immediate historical-static directory inside private recovery.');
  }
  const metadata = JSON.parse(fs.readFileSync(path.join(output, marker), 'utf8'));
  if (typeof metadata.csp !== 'string' || !metadata.csp || typeof metadata.localOcr !== 'boolean' ||
      typeof metadata.concept !== 'boolean' ||
      (metadata.scenic !== undefined && typeof metadata.scenic !== 'boolean')) {
    throw new Error('Invalid build security policy.');
  }
  const routes = {
    '/': 'index.html',
    '/app': 'app/index.html',
    '/app/': 'app/index.html',
    '/candidate': 'candidate/index.html',
    '/candidate/': 'candidate/index.html',
    ...(metadata.concept ? { '/concept': 'concept/index.html', '/concept/': 'concept/index.html' } : {}),
    ...(metadata.localOcr ? Object.fromEntries(Object.keys(ocrAssets).map(url => [url, url.slice(1)])) : {}),
    ...(metadata.scenic ? { [SCENIC_URL]: SCENIC_RELATIVE } : {}),
  };
  const headers = {
    'Content-Security-Policy': metadata.csp,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };
  const server = http.createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { ...headers, Allow: 'GET, HEAD' });
      return response.end();
    }
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!Object.hasOwn(routes, pathname)) {
      response.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
      return response.end(request.method === 'HEAD' ? undefined :
        pathname === '/presentation/mountain-stage-r51025.webp'
          ? 'Original mountain asset unavailable in this historical development preview.\n'
          : 'Unavailable in private historical build.\n');
    }
    const file = path.join(output, routes[pathname]);
    fs.readFile(file, (error, bytes) => {
      if (error) {
        console.error('Cannot read build asset:', pathname, error.code);
        response.writeHead(500, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
        return response.end('Build asset unavailable.\n');
      }
      const type = pathname.endsWith('.webp') ? 'image/webp' :
        pathname.endsWith('.js') ? 'text/javascript; charset=utf-8' :
        pathname.endsWith('.gz') ? 'application/octet-stream' : 'text/html; charset=utf-8';
      response.writeHead(200, { ...headers, 'Content-Type': type });
      return response.end(request.method === 'HEAD' ? undefined : bytes);
    });
  });
  server.listen(4173, '127.0.0.1', () => console.log('Private historical build listening at http://127.0.0.1:4173/candidate'));
}

try {
  if (process.argv[2] === 'build') build();
  else if (process.argv[2] === 'serve') serve(process.argv[3]);
  else throw new Error('Usage: historical-static.cjs build [--ocr] | serve <private-build-directory>');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
