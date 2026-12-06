// Parser for Framer .framercms collection chunk (big-endian reader per Framer runtime)
const fs = require('fs');

class R {
  constructor(buf) { this.b = buf; this.o = 0; }
  u8() { return this.b.readUInt8(this.o++); }
  u16() { const v = this.b.readUInt16BE(this.o); this.o += 2; return v; }
  u32() { const v = this.b.readUInt32BE(this.o); this.o += 4; return v; }
  i64() { const v = this.b.readBigInt64BE(this.o); this.o += 8; return v; }
  f64() { const v = this.b.readDoubleBE(this.o); this.o += 8; return v; }
  i8() { return this.b.readInt8(this.o++); }
  bytes(n) { const v = this.b.subarray(this.o, this.o + n); this.o += n; return v; }
  str() { const n = this.u32(); const v = this.bytes(n).toString('utf8'); return v; }
}

function readValue(r, depth = 0) {
  const tag = r.u8();
  switch (tag) {
    case 0: return null;
    case 1: { const n = r.u16(); const a = []; for (let i = 0; i < n; i++) a.push(readValue(r, depth + 1)); return a; }
    case 2: return r.u8() !== 0;
    case 3: case 5: case 6: return r.str();
    case 4: return Number(r.i64());
    case 7: case 10: return JSON.parse(r.str());
    case 8: return r.f64();
    case 9: { const n = r.u16(); const o = {}; for (let i = 0; i < n; i++) { const k = r.str(); o[k] = readValue(r, depth + 1); } return o; }
    case 11: { const m = r.i8(); if (m === 0) return { richtextPtr: r.u32() }; if (m === 1) return r.str(); throw new Error('bad richtext'); }
    case 12: return r.str();
    case 13: return r.u32();
    default: throw new Error('bad tag ' + tag + ' at offset ' + (r.o - 1));
  }
}

function parse(file) {
  const buf = fs.readFileSync(file);
  const r = new R(buf);
  const count = r.u32();
  console.log(file, 'bytes=' + buf.length, 'items=' + count);
  for (let i = 0; i < count; i++) {
    const start = r.o;
    try {
      const nf = r.u16();
      const rec = {};
      for (let j = 0; j < nf; j++) {
        const k = r.str();
        const v = readValue(r);
        rec[k] = v === null ? 'null' : typeof v === 'object' ? JSON.stringify(v)?.slice(0, 80) : String(v).slice(0, 80);
      }
      console.log(` item${i} @${start}..${r.o} fields=${nf}`, JSON.stringify(rec).slice(0, 300));
    } catch (e) {
      console.log(` item${i} @${start} PARSE FAIL: ${e.message} (offset ${r.o}/${buf.length})`);
      console.log(' context hex:', buf.subarray(Math.max(0, r.o - 32), r.o + 32).toString('hex'));
      console.log(' context str:', JSON.stringify(buf.subarray(Math.max(0, r.o - 64), r.o + 64).toString('latin1')));
      return;
    }
  }
  console.log(' end offset', r.o, '/', buf.length, r.o === buf.length ? 'EXACT' : 'TRAILING ' + (buf.length - r.o));
}

for (const f of process.argv.slice(2)) parse(f);
