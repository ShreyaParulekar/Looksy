// Rebuild corrupted Framer .framercms collection chunks from CDN source +
// the image/text localizations the LOOKSY export intended.
// Wire format (from public/assets/js/U-agXoyKJ...chunk):
//   file   := u32be itemCount, itemRecord*
//   record := u16be fieldCount, (string key, taggedValue)*
//   string := u32be byteLen + utf8
//   tagged := u8 tag + payload
//     0 null | 1 array(u16+items) | 2 bool(u8) | 3 color(str) | 4 date(i64)
//     5 enum(str) | 6 file(str) | 7 link(jsonStr) | 8 number(f64)
//     9 object(u16+(str,val)) | 10 responsiveimage(jsonStr) | 11 richtext
//     (i8 mode: 0->u32 ptr, 1->str) | 12 string(str) | 13 vectorsetitem(u32)
const fs = require('fs');

class R {
  constructor(b) { this.b = b; this.o = 0; }
  u8() { return this.b.readUInt8(this.o++); }
  i8() { return this.b.readInt8(this.o++); }
  u16() { const v = this.b.readUInt16BE(this.o); this.o += 2; return v; }
  u32() { const v = this.b.readUInt32BE(this.o); this.o += 4; return v; }
  i64() { const v = this.b.readBigInt64BE(this.o); this.o += 8; return v; }
  f64() { const v = this.b.readDoubleBE(this.o); this.o += 8; return v; }
  bytes(n) { const v = this.b.subarray(this.o, this.o + n); this.o += n; return v; }
  str() { return this.bytes(this.u32()).toString('utf8'); }
}
class W {
  constructor() { this.parts = []; }
  u8(v) { const b = Buffer.alloc(1); b.writeUInt8(v); this.parts.push(b); }
  i8(v) { const b = Buffer.alloc(1); b.writeInt8(v); this.parts.push(b); }
  u16(v) { const b = Buffer.alloc(2); b.writeUInt16BE(v); this.parts.push(b); }
  u32(v) { const b = Buffer.alloc(4); b.writeUInt32BE(v); this.parts.push(b); }
  i64(v) { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(v)); this.parts.push(b); }
  f64(v) { const b = Buffer.alloc(8); b.writeDoubleBE(v); this.parts.push(b); }
  str(s) { const b = Buffer.from(s, 'utf8'); this.u32(b.length); this.parts.push(b); }
  json(s) { this.str(s); }
  out() { return Buffer.concat(this.parts); }
}

function readTagged(r) {
  const t = r.u8();
  switch (t) {
    case 0: return { t: 0 };
    case 1: { const n = r.u16(); const a = []; for (let i = 0; i < n; i++) a.push(readTagged(r)); return { t, v: a }; }
    case 2: return { t, v: r.u8() !== 0 };
    case 3: case 5: case 6: return { t, v: r.str() };
    case 4: return { t, v: r.i64() };
    case 7: case 10: return { t, v: r.str() }; // keep raw JSON text
    case 8: return { t, v: r.f64() };
    case 9: { const n = r.u16(); const o = []; for (let i = 0; i < n; i++) { const k = r.str(); o.push([k, readTagged(r)]); } return { t, v: o }; }
    case 11: { const m = r.i8(); return m === 0 ? { t, m, v: r.u32() } : { t, m, v: r.str() }; }
    case 12: return { t, v: r.str() };
    case 13: return { t, v: r.u32() };
    default: throw new Error('bad tag ' + t + ' @' + (r.o - 1));
  }
}
function writeTagged(w, tv) {
  w.u8(tv.t);
  switch (tv.t) {
    case 0: break;
    case 1: w.u16(tv.v.length); tv.v.forEach(x => writeTagged(w, x)); break;
    case 2: w.u8(tv.v ? 1 : 0); break;
    case 3: case 5: case 6: case 12: w.str(tv.v); break;
    case 4: w.i64(tv.v); break;
    case 7: case 10: w.str(tv.v); break;
    case 8: w.f64(tv.v); break;
    case 9: w.u16(tv.v.length); for (const [k, v] of tv.v) { w.str(k); writeTagged(w, v); } break;
    case 11: w.i8(tv.m); if (tv.m === 0) w.u32(tv.v); else w.str(tv.v); break;
    case 13: w.u32(tv.v); break;
    default: throw new Error('bad tag write ' + tv.t);
  }
}

function parseChunk(file) {
  const r = new R(fs.readFileSync(file));
  const n = r.u32();
  const items = [];
  for (let i = 0; i < n; i++) {
    const nf = r.u16();
    const fields = [];
    for (let j = 0; j < nf; j++) fields.push([r.str(), readTagged(r)]);
    items.push(fields);
  }
  if (r.o !== r.b.length) throw new Error(`${file}: trailing ${r.b.length - r.o} bytes`);
  return items;
}
function writeChunk(items) {
  const w = new W();
  w.u32(items.length);
  for (const fields of items) {
    w.u16(fields.length);
    for (const [k, tv] of fields) { w.str(k); writeTagged(w, tv); }
  }
  return w.out();
}

// ---- transforms ----
// imageId -> localized responsiveimage JSON (extracted verbatim from the
// pre-corruption local file, so src/srcSet match the rest of the export)
function localImageMap(localFile) {
  const s = fs.readFileSync(localFile).toString('latin1');
  const map = {};
  for (const m of s.matchAll(/\{[^{}]*"\/assets\/images\/[^"]*"[^{}]*\}/g)) {
    const j = m[0];
    const idm = j.match(/images\/([A-Za-z0-9_-]+?)-[0-9a-f]+\.(?:avif|webp)/) || j.match(/images\/([A-Za-z0-9_-]+?)\./);
    if (idm) map[idm[1]] = j;
  }
  return map;
}
function imageIdOf(jsonStr) {
  const m = jsonStr.match(/images\/([A-Za-z0-9_-]+?)\./);
  return m && m[1];
}
function transformItem(fields, { imageMap, textRepl }) {
  return fields.map(([k, tv]) => {
    if (tv.t === 10 && imageMap) {           // responsiveimage: raw JSON text
      const id = imageIdOf(tv.v);
      if (id && imageMap[id]) return [k, { t: 10, v: imageMap[id] }];
      return [k, tv];
    }
    if (textRepl && (tv.t === 12 || tv.t === 3 || tv.t === 5 || tv.t === 6)) {
      if (tv.v.includes(textRepl.from)) return [k, { ...tv, v: tv.v.split(textRepl.from).join(textRepl.to) }];
      return [k, tv];
    }
    // recurse into containers for text replace
    if (textRepl && (tv.t === 9 || tv.t === 1)) {
      const deep = (x) => {
        if (x.t === 9) return { ...x, v: x.v.map(([kk, vv]) => [kk, deep(vv)]) };
        if (x.t === 1) return { ...x, v: x.v.map(deep) };
        if ((x.t === 12 || x.t === 3 || x.t === 5 || x.t === 6) && x.v.includes(textRepl.from))
          return { ...x, v: x.v.split(textRepl.from).join(textRepl.to) };
        if (x.t === 11 && x.m === 1 && x.v.includes(textRepl.from))
          return { ...x, v: x.v.split(textRepl.from).join(textRepl.to) };
        return x;
      };
      return [k, deep(tv)];
    }
    return [k, tv];
  });
}

// ---- run ----
const jobs = [
  {
    name: 'BWASEk5LX',
    src: 'backups/cms-fix/cdn.framercms',
    local: 'backups/cms-fix/BWASEk5LX-chunk-default-0.framercms',
    out: 'public/assets/js/BWASEk5LX-chunk-default-0.framercms',
    textRepl: { from: 'QR codes and receipts', to: 'files and receipts' },
  },
  {
    name: 'DRJabK440',
    src: 'backups/cms-fix/drj-chunk.framercms',
    local: 'backups/cms-fix/DRJabK440-chunk-default-0.framercms',
    out: 'public/assets/js/DRJabK440-chunk-default-0.framercms',
  },
];
for (const j of jobs) {
  const items = parseChunk(j.src);
  const imageMap = localImageMap(j.local);
  console.log(j.name, 'items:', items.length, 'local images:', Object.keys(imageMap).join(','));
  const out = items.map(f => transformItem(f, { imageMap, textRepl: j.textRepl }));
  const buf = writeChunk(out);
  fs.writeFileSync(j.out, buf);
  console.log(j.name, 'wrote', buf.length, 'bytes ->', j.out);
  // verify round-trip
  const back = parseChunk(j.out);
  console.log(j.name, 'verify items:', back.length);
}
// indexes file: copy CDN verbatim (no localizations present)
fs.copyFileSync('backups/cms-fix/drj-idx.framercms', 'public/assets/js/DRJabK440-indexes-default-0.framercms');
console.log('indexes copied verbatim');
