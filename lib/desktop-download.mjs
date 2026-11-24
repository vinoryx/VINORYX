// A connected download uses the authenticated current release. It never reads
// browser storage, a membership export, private contact API or notification keys.
const encode = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const encoder = new TextEncoder();
const crcTable = Uint32Array.from({length: 256}, (_, byte) => {
  let value = byte;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  return value;
});

function cleanNativeHub(markup) {
  const id = /(<script\b[^>]*\bid=["']vinoryxVfiHubSource["'][^>]*>)([\s\S]*?)(<\/script\s*>)/gi;
  return markup.replace(id, (_, open, payload, close) => {
    const document = JSON.parse(payload);
    const data = /(<script\b[^>]*\bid=["']seed-data["'][^>]*>)([\s\S]*?)(<\/script\s*>)/gi;
    if (typeof document !== 'string' || [...document.matchAll(data)].length !== 1) throw Error('Unexpected private Hub format');
    const sanitized = document.replace(data, (_, tag, raw, end) => {
      const seed = JSON.parse(raw);
      if (!Array.isArray(seed.stores) || !Array.isArray(seed.regions)) throw Error('Unexpected store ledger');
      // Generic lookup remains available. Examples, lenders, and any future
      // unknown seed fields stay in the signed-in workspace.
      const safe = {schemaVersion:seed.schemaVersion,stores:seed.stores,regions:seed.regions,
        references:[],research:[],initialLenders:[],notImported:[]};
      return tag + encode(safe) + end;
    });
    return open + encode(sanitized) + close;
  });
}

// One stored (uncompressed) ZIP32 member. HTML and ZIP contain byte-identical
// connected documents; the bundle has no server source or secret configuration.
function zipDocument(name, content) {
  const filename = encoder.encode(name);
  let crc = 0xffffffff;
  for (const byte of content) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;
  const local = new Uint8Array(30), middle = new Uint8Array(46), end = new Uint8Array(22);
  const a = new DataView(local.buffer), b = new DataView(middle.buffer), c = new DataView(end.buffer);
  a.setUint32(0,0x04034b50,true); a.setUint16(4,20,true); a.setUint16(12,33,true);
  a.setUint32(14,crc,true); a.setUint32(18,content.length,true); a.setUint32(22,content.length,true); a.setUint16(26,filename.length,true);
  b.setUint32(0,0x02014b50,true); b.setUint16(4,20,true); b.setUint16(6,20,true); b.setUint16(14,33,true);
  b.setUint32(16,crc,true); b.setUint32(20,content.length,true); b.setUint32(24,content.length,true); b.setUint16(28,filename.length,true);
  c.setUint32(0,0x06054b50,true); c.setUint16(8,1,true); c.setUint16(10,1,true);
  c.setUint32(12,middle.length+filename.length,true); c.setUint32(16,local.length+filename.length+content.length,true);
  return new Blob([local,filename,content,middle,filename,end]);
}

export async function connectedDownload(request, loader, privateHeaders, zip) {
  if (!loader.available?.() || !/^R\d+(?:\.\d+)+(?:-[A-Za-z0-9.]+)?$/.test(loader.release || '')) throw Error('Release unavailable');
  const name = 'VINORYX_' + loader.release + '_connected';
  const headers = {...privateHeaders,'Content-Type':zip?'application/zip':'text/html; charset=utf-8',
    'Content-Disposition':'attachment; filename="'+name+(zip?'.zip':'.html')+'"','X-Vinoryx-Release':loader.release};
  if(request.method==='HEAD')return new Response(null,{headers});
  const program = await loader.download({request,owner:true});
  if(!program.ok)throw Error('Program unavailable');
  let markup = await program.text();
  const release = markup.match(/<meta\s+name=["']vinoryx-build["']\s+content=["']([^"'\s]+)/i)?.[1];
  if (release !== loader.release || !/<html\b/i.test(markup) || !/<head\b/i.test(markup)) throw Error('Unexpected program release');
  markup = cleanNativeHub(markup.replace(/<script\b[^>]*\bid=["'](?:vxContactPages|vxPrivateContactViewer)["'][^>]*>[\s\S]*?<\/script\s*>/gi,''));
  if (/@group1auto\.com|vinoryx-private-contact-seed|__VINORYX_ACCOUNT_NAMESPACE__/i.test(markup)) throw Error('Download contains private or unscoped source');
  const origin = new URL(request.url).origin;
  if (!/^https?:\/\//.test(origin)) throw Error('Invalid workspace origin');
  // The inserted first base wins in the outer document without altering HTML
  // snippets that the engine constructs for its Manager or its customer window.
  markup = markup.replace(/<head\b[^>]*>/i, tag=>tag+'<base href="'+origin+'/">');
  const notice = '<aside id="vxConnectedDownload" style="display:block!important;position:fixed;left:8px;bottom:8px;z-index:2147483646;background:#162331;color:#fff;padding:6px 10px;font:12px system-ui;border-radius:6px"><a href="'+origin+'/app" style="color:#bcdfed" target="_blank" rel="noopener">Open signed-in VINORYX</a> · '+loader.release+' connected copy. Hosted tools require sign-in.</aside>';
  markup = markup.replace(/<body\b[^>]*>/i, tag=>tag+notice);
  return new Response(zip ? zipDocument(name+'.html',encoder.encode(markup)) : markup,{headers});
}
