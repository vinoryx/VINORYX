'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { neutralizeMissingScenery } = require('../scripts/historical-candidate.cjs');

const mountain = "    surface.appendChild(element('image',{href:'/presentation/mountain-stage-r51025.webp',x:0,y:0,width:1600,height:900,preserveAspectRatio:'xMidYMid slice','data-vx-scenic-background':'mountain-stage'}));";
const menu = "  background:linear-gradient(180deg,#f8fafcf7,#f7f9fbf0 38%,#f4f7fae3 65%,#edf1f4cf),url('/presentation/mountain-stage-r51025.webp') center/cover no-repeat,#eff3f7!important;";

test('missing scenic asset leaves native silver stage but removes broken image references', () => {
  const html = [
    'const surface = element(\'g\');',
    "surface.appendChild(element('rect',{x:0,y:130,width:1600,height:770,fill:'url(#vx-silver-field)'}));",
    mountain,
    menu,
    "surface.appendChild(element('rect',{x:0,y:130,width:1600,height:770,fill:'url(#vx-scene-opening-veil)'}));",
    "const customerName = 'Fictional Customer';",
  ].join('\n');
  const corrected = neutralizeMissingScenery(html);
  assert.doesNotMatch(corrected, /surface\.appendChild\(element\('image'/);
  assert.doesNotMatch(corrected, /url\('\/presentation\/mountain-stage-r51025\.webp'\)/);
  assert.match(corrected, /vx-silver-field/);
  assert.match(corrected, /vx-scene-opening-veil/);
  assert.match(corrected, /Fictional Customer/);
  assert.match(corrected, /neutral silver backdrop/);
});

test('scenic fallback refuses unsupported source layouts rather than silently replacing unrelated UI', () => {
  assert.throws(() => neutralizeMissingScenery('No mountain image here'), /expected exactly one missing customer scenic image/);
  assert.throws(() => neutralizeMissingScenery(mountain), /expected exactly one missing customer menu scenic image/);
});

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findApprovedScenicAsset } = require('../scripts/private-scene-asset.cjs');

test('private scenery accepts only an owner-provided regular WebP file with a recognized header', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vinoryx-scenery-'));
  const dir = path.join(root, '.vinoryx-private-recovery', 'presentation');
  const scenic = path.join(dir, 'mountain-stage-r51025.webp');
  try {
    assert.equal(findApprovedScenicAsset(root), null);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(scenic, 'not a valid WebP file');
    assert.equal(findApprovedScenicAsset(root), null);
    fs.writeFileSync(scenic, 'RIFF0000WEBPVP8 0123456789');
    assert.equal(findApprovedScenicAsset(root), scenic);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
