import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const code = readFileSync(new URL('../lib/vehicle-photo-blend.js', import.meta.url), 'utf8');
const context = createContext({Uint8Array, Uint8ClampedArray, Int32Array, Map, WeakMap});
runInContext(code, context);
const {matte, sourceOf} = context.VXVehiclePhotoBlend;
const image = (width = 20, height = 12, color = [255,255,255,255]) => ({width, height, data: new Uint8ClampedArray(width * height * 4).map((_, i) => color[i % 4])});
const pixel = (input, x, y, color) => input.data.set(color, (y * input.width + x) * 4);
function studio() {
  const input = image();
  for (let y = 3; y <= 9; y++) for (let x = 4; x <= 16; x++) pixel(input, x, y, [35,45,50,255]);
  for (let y = 4; y <= 7; y++) for (let x = 5; x <= 15; x++) pixel(input, x, y, [255,255,255,255]);
  return input;
}
test('border-connected white studio matte is removed while enclosed white vehicle paint is unchanged', () => {
  const input = studio(), before = new Uint8ClampedArray(input.data);
  const output = matte(input.data, input.width, input.height);
  assert.equal(output.mode, 'studio');
  assert.equal(output.pixels[3], 0);
  assert.deepEqual(Array.from(output.pixels.slice((5 * input.width + 8) * 4, (5 * input.width + 8) * 4 + 4)), [255,255,255,255]);
  assert.deepEqual(Array.from(output.pixels.slice((3 * input.width + 4) * 4, (3 * input.width + 4) * 4 + 4)), [35,45,50,255]);
  assert.deepEqual(input.data, before, 'original source pixels remain unchanged');
});
test('existing transparent cutouts and soft alpha shadows remain untouched', () => {
  const input = studio(); input.data[3] = 0; input.data[7] = 120;
  const before = new Uint8ClampedArray(input.data);
  assert.equal(matte(input.data, input.width, input.height).mode, 'alpha');
  assert.deepEqual(input.data, before);
});
test('landscape photos and blank light frames use a soft scene treatment, not white removal', () => {
  const scene = image(20,12,[130,160,190,255]);
  assert.equal(matte(scene.data,scene.width,scene.height).mode,'scene');
  const blank = image();
  assert.equal(matte(blank.data,blank.width,blank.height).mode,'scene');
});
test('an enclosed light area has no connection to a white edge and is preserved', () => {
  const input = studio();
  const output = matte(input.data,input.width,input.height);
  for (let y=4;y<=7;y++) for(let x=5;x<=15;x++) assert.equal(output.pixels[(y*input.width+x)*4+3],255);
});
test('a connected neutral studio floor becomes a transparent shadow without changing dark tires or white paint', () => {
  const input=image(30,20);
  for(let y=5;y<=14;y++) for(let x=5;x<=24;x++) pixel(input,x,y,[25,25,25,255]);
  for(let y=6;y<=12;y++) for(let x=6;x<=23;x++) pixel(input,x,y,[255,255,255,255]);
  for(let y=15;y<=18;y++) for(let x=3;x<=26;x++) pixel(input,x,y,[120,120,120,255]);
  for(let y=13;y<=17;y++) for(const x of [7,8,9,20,21,22]) pixel(input,x,y,[20,20,20,255]);
  // White space beneath the body is enclosed by darker studio shadow.
  pixel(input,15,15,[255,255,255,255]);
  const output=matte(input.data,input.width,input.height);
  const at=(x,y)=>Array.from(output.pixels.slice((y*input.width+x)*4,(y*input.width+x)*4+4));
  assert.equal(output.mode,'studio');
  assert.deepEqual(at(14,16),[0,0,0,135]);
  assert.equal(at(15,15)[3],0);
  assert.deepEqual(at(8,16),[20,20,20,255]);
  assert.deepEqual(at(15,10),[255,255,255,255]);
});
test('thin white underbody gaps enclosed by dark shadow are cleared while body-sized paint stays opaque', () => {
  const input=image(100,80);
  for(let y=18;y<=70;y++) for(let x=10;x<=90;x++) pixel(input,x,y,[25,25,25,255]);
  for(let y=20;y<=54;y++) for(let x=12;x<=88;x++) pixel(input,x,y,[255,255,255,255]);
  for(let y=61;y<=65;y++) for(let x=32;x<=70;x++) pixel(input,x,y,[255,255,255,255]);
  const output=matte(input.data,input.width,input.height);
  assert.equal(output.mode,'studio');
  assert.equal(output.pixels[(63*input.width+50)*4+3],0);
  assert.equal(output.pixels[(40*input.width+50)*4+3],255);
  assert.equal(output.pixels[(60*input.width+50)*4+3],255);
});
test('unusable dimensions are rejected and original source identity survives processing', () => {
  assert.equal(matte(new Uint8ClampedArray(4),1,1).mode,'scene');
  assert.equal(sourceOf({getAttribute:name=>name==='data-vx-photo-original-src'?'original-photo':'processed-photo'}),'original-photo');
  assert.equal(sourceOf({getAttribute:name=>name==='src'?'unchanged-photo':null}),'unchanged-photo');
});
test('projection-safe image output uses attributes and copied shared styles, no multiply filter', () => {
  assert.match(code,/canvas\.toDataURL\('image\/png'\)/);
  assert.match(code,/vxVehiclePhotoBlendStyle/);
  assert.match(code,/attributeFilter: \['src'\]/);
  assert.match(code,/epoch\(\) === scope\.epoch/);
  assert.doesNotMatch(code,/mix-blend-mode:mul|fillRect/);
});

function browserFixture({untouched = false} = {}) {
  const source = 'data:image/webp;base64,b3JpZ2luYWw=';
  const attributes = new Map([['src',source]]), figureAttributes = new Map();
  if (untouched) attributes.set('data-vx-photo-untouched', '');
  const figure = {isConnected:true,setAttribute:(name,value)=>figureAttributes.set(name,value)};
  const image = {isConnected:true,parentElement:figure,closest:()=>figure,
    getAttribute:name=>attributes.has(name) ? attributes.get(name) : null,
    setAttribute:(name,value)=>attributes.set(name,value),removeAttribute:name=>attributes.delete(name)};
  const frame = {querySelectorAll:()=>[image]}, styles = new Map(), loaders=[];
  let value = 1;
  const document = {
    getElementById:id=>id==='liveSlideFrame'?frame:styles.get(id),
    head:{appendChild:node=>styles.set(node.id,node)},
    createElement:tag=>tag==='canvas'?{
      getContext:()=>({drawImage(){},getImageData:()=>({data:studio().data}),putImageData(){}}),
      toDataURL:()=> 'data:image/png;base64,Y2xlYXJlZA=='
    }:{}
  };
  image.ownerDocument=document;
  const context=createContext({document,Uint8Array,Uint8ClampedArray,Int32Array,Map,WeakMap,
    VXDealSession:{get epoch(){return value;}},setTimeout:()=>1,clearTimeout(){},
    Image:class {constructor(){this.naturalWidth=20;this.naturalHeight=12;loaders.push(this);}set src(url){this.url=url;}}
  });
  runInContext(code,context);
  return {source,attributes,figureAttributes,image,loaders,api:context.VXVehiclePhotoBlend,bump:()=>value++};
}
test('licensed provider images remain on their original URL without pixel decoding or masks', () => {
  const f = browserFixture({untouched: true});
  assert.equal(f.loaders.length, 0);
  assert.equal(f.attributes.get('src'), f.source);
  assert.equal(f.figureAttributes.get('data-vx-photo-blend'), 'untouched');
  assert.equal(f.attributes.has('data-vx-photo-original-src'), false);
  f.api.refresh();
  assert.equal(f.loaders.length, 0);
});
test('an image source changed during decode cannot be overwritten by the old decode result', () => {
  const f=browserFixture(), stale=f.loaders[0];
  f.attributes.set('src','new-native-source');
  stale.onload();
  assert.equal(f.attributes.get('src'),'new-native-source');
  assert.equal(stale.onload,null); assert.equal(stale.onerror,null);
  f.api.refresh();
  assert.equal(f.loaders.at(-1).url,'new-native-source');
});
test('a retained native image can replace a processed source and a changed deal rejects late decoding', () => {
  const f=browserFixture();f.loaders[0].onload();
  assert.equal(f.attributes.get('data-vx-photo-original-src'),f.source);
  assert.match(f.attributes.get('src'),/^data:image\/png/);
  f.attributes.set('src','native-fallback-source');f.api.refresh();
  assert.equal(f.loaders.at(-1).url,'native-fallback-source');
  assert.equal(f.attributes.has('data-vx-photo-original-src'),false);
  f.bump();f.loaders.at(-1).onload();
  assert.equal(f.attributes.get('src'),'native-fallback-source');
});
