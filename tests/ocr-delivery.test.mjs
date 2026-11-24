import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { installLocalOcrEngine } from '../lib/ocr-delivery.mjs';

const base = new URL('../public/ocr/tesseract-5.1.1/', import.meta.url);
const upstreamScript = "const V20_OCR_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';";
const original = `${upstreamScript}
async function main(){
  const worker=await Tesseract.createWorker('eng',1,{logger:()=>{}});
  return worker;
}
`;

test('cold Manager loads the original LSTM English reader entirely from its site', async () => {
  const page = 'https://vinoryx.example.test/app';
  const changes = installLocalOcrEngine(original);
  assert.doesNotMatch(changes, /jsdelivr/);
  let invocation;
  const context = {document:{baseURI:page}, URL, Tesseract:{async createWorker(...args){ invocation=args; return 'ready'; }}};
  const [script, ready] = await Promise.all(vm.runInNewContext(changes+'\n[V20_OCR_CDN, main()]', context));
  assert.equal(ready, 'ready');
  const [language, mode, options] = invocation;
  assert.equal(language, 'eng');
  assert.equal(mode, 1);
  assert.equal(options.workerBlobURL, false);
  const assets = [
    new URL(script, page),
    new URL(options.workerPath),
    new URL('tesseract-core-lstm.wasm.js', options.corePath),
    new URL('tesseract-core-simd-lstm.wasm.js', options.corePath),
    new URL('eng.traineddata.gz', options.langPath),
  ];
  const notice = readFileSync(new URL('NOTICE.txt', base), 'utf8');
  for (const url of assets) {
    assert.equal(url.origin, new URL(page).origin);
    const filename = url.pathname.split('/').pop();
    assert.equal(url.pathname, '/ocr/tesseract-5.1.1/'+filename);
    const bytes = readFileSync(new URL(filename, base));
    const sha = createHash('sha256').update(bytes).digest('hex');
    assert.ok(notice.includes(sha+'  '+filename), filename+' matches the pinned package');
  }
  const fastModel = readFileSync(new URL('../vin-fast-v1/eng.traineddata.gz', base));
  assert.notDeepEqual(fastModel, readFileSync(new URL('eng.traineddata.gz', base)));
});

test('rejects an inconsistent sealed reader and leaves templates without OCR alone', () => {
  assert.throws(() => installLocalOcrEngine(upstreamScript), /Expected one/);
  assert.throws(() => installLocalOcrEngine(original+original), /Expected one/);
  assert.equal(installLocalOcrEngine('<h1>Demo</h1>'), '<h1>Demo</h1>');
});
