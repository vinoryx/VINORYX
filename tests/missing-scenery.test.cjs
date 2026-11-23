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
