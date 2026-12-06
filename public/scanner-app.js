/* LOOKSY Threat Scanner — printer-driven scan reports.
   Printer is the Framer copier component ported to vanilla JS
   (public/printer-app.js): the input slip is fed onto the glass, the lamp
   sweeps while the real scan API runs, and the verdict is printed onto the
   ejected copy only once the actual result arrives. */
(function () {
  'use strict';
  var P = document.getElementById('tsPanels');

  var uid = 0;
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /* All scan requests share one hard timeout — a hung intelligence provider
     must never leave the printer stuck in SCANNING. Responses are parsed
     defensively: a non-JSON body (proxy/host error page) is reported as an
     HTTP problem with its real status, never as a fake success. */
  var API_TIMEOUT = 90000;
  function fetchJSON(p, opts) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timedOut = false;
    var timer = ctl ? setTimeout(function () { timedOut = true; ctl.abort(); }, API_TIMEOUT) : null;
    return fetch(p, Object.assign({ signal: ctl ? ctl.signal : undefined }, opts || {}))
      .then(function (r) {
        return r.text().then(function (txt) {
          var d = null;
          var parsed = true;
          try { d = txt ? JSON.parse(txt) : null; } catch (e) { parsed = false; }
          return { ok: r.ok, status: r.status, data: d, json: parsed, netError: false, timeout: timedOut };
        });
      })
      .catch(function (e) {
        var aborted = timedOut || (e && e.name === 'AbortError');
        return { ok: false, status: 0, data: null, json: false, netError: true, timeout: aborted && timedOut, aborted: aborted };
      })
      .then(function (res) { if (timer) clearTimeout(timer); return res; });
  }
  var api = function (p, b) {
    return fetchJSON(p, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(b)
    });
  };
  var apiForm = function (p, fd) {
    return fetchJSON(p, { method: 'POST', body: fd });
  };
  function netFailMsg(res) {
    if (res && res.timeout)
      return 'The scan timed out — the intelligence providers took too long to respond. Please try again in a moment.';
    return 'Network error — the scan request could not be completed. Check your connection and try again.';
  }
  var clip = function (s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  };
  var sev = function (s) {
    var m = {
      clean: ['clean', 'No detections'],
      suspicious: ['suspicious', 'Suspicious'],
      malicious: ['malicious', 'Malicious'],
      unknown: ['unknown', 'Unknown']
    };
    var v = m[s] || m.unknown;
    return '<span class="ts-sev ' + v[0] + '"><i></i>' + v[1] + '</span>';
  };
  var sevLabel = function (s) {
    return { clean: 'HARMLESS', suspicious: 'SUSPICIOUS', malicious: 'MALICIOUS', unknown: 'UNVERIFIED' }[s] || 'UNVERIFIED';
  };
  var nt = function (m) {
    return '<div class="ts-note">' + esc(m) + '</div>';
  };
  var eb = function (m) {
    return '<div class="ts-err">' + esc(m) + '</div>';
  };

  /* ============================ PRINTER ============================
     Each scan gets a fresh printer instance: the desk slip shows the scan
     input, begin() feeds it onto the glass and starts the lamp sweep, and
     finish()/fail() print the real verdict once the API answers. Paper is
     never printed with a fabricated result. */

  var MARK = 'LOOKSY · SCANNER';
  var PRINTER_BASE = {
    mark: MARK,
    idleText: 'READY',
    accent: [255, 45, 22],
    body: [44, 44, 46],
    tray: [44, 44, 46],
    paper: [244, 242, 236],
    ink: [35, 35, 39],
    shadow: [0, 0, 0],
    valueFont: { fontFamily: '"Geist Mono", ui-monospace, monospace', fontWeight: 500 },
    labelFont: { fontFamily: '"Geist", "Inter", ui-sans-serif, system-ui, sans-serif', fontWeight: 600 }
  };

  var IDLE_CONTENT = {
    url: { label: 'LOOKSY · SCAN REPORT', value: 'URL CHECK' },
    email: { label: 'LOOKSY · SCAN REPORT', value: 'EMAIL CHECK' },
    file: { label: 'LOOKSY · SCAN REPORT', value: 'FILE SCAN' }
  };

  function printerHTML() {
    return '<div class="ts-ws"><div class="ts-print"></div><div class="ts-detail"></div></div>';
  }

  /* Mount a fresh printer inside container o; any previous instance is
     destroyed so no stale result or timer can leak into the new scan. */
  function ctxOf(o, content) {
    if (o._ctx) o._ctx.dead = true;
    if (o._cp) o._cp.destroy();
    o.innerHTML = printerHTML();
    var ws = o.firstElementChild;
    var cp = window.LOOKSYPrinter.create(ws.querySelector('.ts-print'),
      Object.assign({ mark: MARK }, PRINTER_BASE, content || {}));
    var ctx = {
      el: o,
      ws: ws,
      cp: cp,
      detail: ws.querySelector('.ts-detail'),
      busy: false,
      dead: false,
      doneText: '',
      timers: []
    };
    o._cp = cp;
    o._ctx = ctx;
    return ctx;
  }

  function later(ctx, fn, ms) {
    var t = setTimeout(fn, ms);
    ctx.timers.push(t);
    return t;
  }
  function clearTimers(ctx) {
    ctx.timers.forEach(clearTimeout);
    ctx.timers = [];
  }

  /* Begin the machine animation (feed + lamp sweep). Returns false if the
     printer is already mid-cycle — callers must not start a duplicate scan. */
  function scanStart(ctx) {
    if (ctx.busy || ctx.dead) return false;
    if (!ctx.cp.begin()) return false;
    ctx.busy = true;
    return true;
  }

  function scanIdle(ctx) {
    ctx.busy = false;
    clearTimers(ctx);
  }

  function lcdOf(verdict) {
    var parts = String(verdict || '').split('—');
    var last = parts[parts.length - 1].trim();
    return /^[A-Z ]{2,14}$/.test(last) ? last : 'SCAN DONE';
  }

  function printResult(ctx, verdictText, detailHTML) {
    if (ctx.dead) return;
    scanIdle(ctx);
    ctx.cp.finish({ label: 'LOOKSY', value: verdictText, mark: MARK }, lcdOf(verdictText));
    ctx.detail.innerHTML = detailHTML || '';
    ctx.doneText = verdictText;
  }

  function printFail(ctx, msg, detailHTML) {
    if (ctx.dead) return;
    scanIdle(ctx);
    ctx.cp.fail({ label: 'LOOKSY', value: 'SCAN FAILED', mark: MARK });
    ctx.detail.innerHTML = detailHTML || eb(msg);
    ctx.doneText = 'SCAN FAILED';
  }

  /* Back to a fresh idle printer (clears tray, detail and timers). */
  function pReset(ctx, idleContent) {
    var fresh = ctxOf(ctx.el, idleContent || IDLE_CONTENT.url);
    ctx.ws = fresh.ws;
    ctx.cp = fresh.cp;
    ctx.detail = fresh.detail;
    ctx.busy = false;
    ctx.dead = false;
    ctx.doneText = '';
    ctx.timers = fresh.timers;
    /* ctxOf registered `fresh` on the element — re-register this ctx so
       closures keep owning the live printer and future ctxOf() calls mark
       the right object dead. */
    ctx.el._ctx = ctx;
    ctx.el._cp = ctx.cp;
  }

  /* ============================ PAPER ============================ */

  function prow(k, v) {
    return '<div class="ts-prow"><span>' + esc(k) + '</span><span>' + esc(v) + '</span></div>';
  }

  /* ---- A–F report structure helpers ---- */

  function rsec(n, t) {
    return '<div class="ts-rsec"><span class="ts-rnum">' + n + '</span><span class="ts-raz">' + esc(t) + '</span></div>';
  }

  /* A. Scan result header card */
  function resultCard(o) {
    return (
      '<div class="ts-card"><div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start">' +
      '<div style="min-width:0;flex:1"><div class="ts-label">' + esc(o.label || 'Scanned item') + '</div>' +
      '<div style="font-family:ui-monospace,monospace;font-size:13px;word-break:break-all;margin-top:6px">' + (o.value || '') + '</div></div>' +
      (o.sevHTML || '') + '</div>' +
      (o.summary ? '<p style="margin-top:12px;font-size:14px;color:#D6D8DA;line-height:1.7">' + esc(o.summary) + '</p>' : '') +
      (o.meta && o.meta.length ? '<div class="ts-label" style="margin-top:12px">' + o.meta.map(esc).join(' &nbsp;·&nbsp; ') + '</div>' : '') +
      '</div>'
    );
  }

  /* B. Why this verdict — plain-language explanation built from real findings */
  function whyCard(html) {
    return '<div class="ts-why">' + html + '</div>';
  }

  /* C. Evidence — individual findings (heuristic or engine-sourced) */
  function findingHTML(f) {
    var c = f.severity === 'critical' ? 'crit' : f.severity === 'warning' ? 'warn' : '';
    var sv = f.severity === 'critical' ? 'Critical' : f.severity === 'warning' ? 'Warning' : 'Note';
    var src = f.source ? '<div class="l info" style="margin-top:6px">Source: ' + esc(f.source) + '</div>' : '';
    return (
      '<div class="ts-find ' + c + '"><div class="l' + (f.severity === 'info' ? ' info' : '') + '">' + sv + ' · ' + esc(f.label) + '</div>' +
      '<p>' + esc(f.detail) + '</p>' +
      (f.why ? '<div class="why"><strong>What it means:</strong> ' + esc(f.why) + '</div>' : '') +
      (f.action ? '<div class="act"><strong>What to do:</strong> ' + esc(f.action) + '</div>' : '') +
      src +
      '</div>'
    );
  }

  /* Plain-language explanation derived from actual engine statistics.
     `noun` is e.g. 'link', 'file', 'destination'. */
  function engineWhy(stats, noun) {
    if (!stats) return '';
    var mal = stats.malicious || 0;
    var sus = stats.suspicious || 0;
    var t = stats.totalEngines || 0;
    var flagged = (stats.engines || []).filter(function (e) {
      return e.category === 'malicious' || e.category === 'suspicious';
    });
    var malE = flagged.filter(function (e) { return e.category === 'malicious'; });
    var susE = flagged.filter(function (e) { return e.category === 'suspicious'; });
    if (mal > 0) {
      var names = malE.slice(0, 4).map(function (e) { return esc(e.engine); }).join(', ');
      var more = malE.length > 4 ? ' and ' + (malE.length - 4) + ' more' : '';
      var s = '<b>' + mal + ' of ' + t + ' security engines</b> flagged this ' + esc(noun) + ' as malicious' +
        (names ? ' — including ' + names + more : '') + '.';
      if (sus > 0) s += ' Another ' + sus + ' engine' + (sus > 1 ? 's' : '') + ' rated it suspicious.';
      s += ' These are independent vendor detections reported through VirusTotal, not a single opinion — but engines can disagree, and each detection label describes what that engine believes the item does.';
      return s;
    }
    if (sus > 0) {
      var sn = susE.slice(0, 3).map(function (e) { return esc(e.engine); }).join(', ');
      return '<b>' + sus + ' of ' + t + ' engines</b> rated this ' + esc(noun) + ' as suspicious' +
        (sn ? ' (' + sn + ')' : '') +
        ', and none confirmed it malicious. Suspicious ratings are weaker signals — they warrant caution, not proof of wrongdoing.';
    }
    if (t > 0) {
      return 'All ' + t + ' engines that analysed this ' + esc(noun) +
        ' reported no detection. That is the strongest signal currently available — but it is not proof of safety: ' +
        'engines only recognise known-bad patterns, ' + (stats.undetected || 0) +
        ' of them did not flag it rather than affirmatively clearing it, and novel threats can evade detection.';
    }
    return 'No engine analysis was available for this ' + esc(noun) + ' — any verdict rests on other checks only.';
  }

  /* D/E. Engine statistics + expandable engine findings */
  function statsCard(stats, title) {
    if (!stats) return '';
    var t = stats.totalEngines || 1;
    var und = stats.undetected || 0;
    var h =
      '<div class="ts-card"><div class="ts-label">' + esc(title || 'Engine results') + '</div>' +
      '<div class="ts-grid" style="margin-top:14px">' +
      '<div><div class="ts-stat" style="color:#FF2D16">' + stats.malicious + '</div><div class="ts-label">Malicious</div></div>' +
      '<div><div class="ts-stat" style="color:#fcd34d">' + stats.suspicious + '</div><div class="ts-label">Suspicious</div></div>' +
      '<div><div class="ts-stat" style="color:#6ee7b7">' + stats.harmless + '</div><div class="ts-label">Harmless</div></div>' +
      '<div><div class="ts-stat" style="color:#8C9095">' + und + '</div><div class="ts-label">Undetected</div></div></div>' +
      '<div style="margin-top:14px;height:6px;background:rgba(255,255,255,.06);display:flex;overflow:hidden">' +
      '<div style="width:' + (stats.malicious / t) * 100 + '%;background:#FF2D16"></div>' +
      '<div style="width:' + (stats.suspicious / t) * 100 + '%;background:#fbbf24"></div>' +
      '<div style="width:' + (stats.harmless / t) * 100 + '%;background:#34d399"></div>' +
      '<div style="width:' + (und / t) * 100 + '%;background:#3a3d40"></div></div>' +
      '<div class="ts-label" style="margin-top:10px">' + stats.totalEngines + ' security engines analysed' +
      (stats.timeout ? ' · ' + stats.timeout + ' timed out' : '') + '</div>' +
      '<div class="ts-label" style="margin-top:6px;color:#8C9095">"Undetected" means an engine did not flag the item — it is not a positive clearance.</div>';
    var eng = stats.engines || [];
    if (eng.length) {
      h += '<div class="ts-details ts-eng"><summary>Engine detections (' + eng.length + ' flagged)</summary><div style="padding:10px 16px 14px">';
      eng.forEach(function (e) {
        var col = e.category === 'malicious' ? '#FF2D16' : e.category === 'suspicious' ? '#fcd34d' : '#A3A7AA';
        h += '<div class="ts-prow" style="font-size:10px"><span style="color:#8C9095">' + esc(e.engine) + '</span><span style="color:' + col + ';font-weight:700">' + esc(e.result || e.category) + '</span></div>';
      });
      h += '</div></div>';
    }
    return h + '</div>';
  }

  /* E. Recommended actions */
  function recCard(list) {
    if (!list || !list.length) return '';
    return (
      '<div class="ts-card"><div class="ts-label">Recommended actions</div>' +
      '<ul class="ts-rec">' + list.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div>'
    );
  }

  /* F. What we could not verify */
  function limCard(items) {
    var clean = (items || []).filter(Boolean);
    if (!clean.length) return '';
    return (
      '<div class="ts-lim"><strong style="color:#D6D8DA">What we could not verify</strong><ul>' +
      clean.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>'
    );
  }

  function kvCard(title, pairs) {
    var rows = pairs
      .filter(function (p) { return p && p.v != null && p.v !== ''; })
      .map(function (p) { return prow(p.k, p.v); })
      .join('');
    if (!rows) return '';
    return '<div class="ts-card"><div class="ts-label">' + esc(title) + '</div><div style="margin-top:10px">' + rows + '</div></div>';
  }

  /* ---- shared intelligence cards (DNS / RDAP / TLS / VT domain / IP) ---- */

  function fmtDay(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toISOString().slice(0, 10);
  }

  function domainCard(di) {
    if (!di) return '';
    var h = kvCard('Domain intelligence — ' + di.domain, [
      { k: 'A records', v: di.a && di.a.join(', ') },
      { k: 'AAAA records', v: di.aaaa && di.aaaa.join(', ') },
      { k: 'MX records', v: di.mx && di.mx.length ? di.mx.map(function (m) { return m.exchange + ' (pri ' + m.priority + ')'; }).join(', ') : (di.mx ? 'none published' : null) },
      { k: 'NS records', v: di.ns && di.ns.join(', ') },
      { k: 'CNAME', v: di.cname && di.cname.join(', ') },
      { k: 'SPF (DNS config)', v: di.spf || null },
      { k: 'DMARC policy (DNS)', v: di.dmarc ? 'p=' + di.dmarc : null },
      { k: 'Registrar', v: di.rdap && di.rdap.registrar },
      { k: 'Registered', v: fmtDay(di.rdap && di.rdap.registered) },
      { k: 'Expires', v: fmtDay(di.rdap && di.rdap.expires) },
      { k: 'Last changed', v: fmtDay(di.rdap && di.rdap.updated) },
      { k: 'Domain status', v: di.rdap && di.rdap.statuses && di.rdap.statuses.join(', ') },
      { k: 'VT reputation', v: di.vt && di.vt.reputation != null ? String(di.vt.reputation) : null },
      { k: 'VT categories', v: di.vt && di.vt.categories && di.vt.categories.join(', ') },
      { k: 'VT ASN', v: di.vt && di.vt.asn },
      { k: 'VT country', v: di.vt && di.vt.country }
    ]);
    if (di.unavailable && di.unavailable.length) {
      h += '<div class="ts-card"><div class="ts-label">Sources unavailable</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA">' +
        esc(di.unavailable.map(function (u) {
          return { dns: 'DNS records', 'dns-txt': 'DNS TXT records', rdap: 'RDAP registration data', 'virustotal-domain': 'VirusTotal domain lookup' }[u] || u;
        }).join(', ')) + ' — these checks could not be completed.</p></div>';
    }
    return h;
  }

  function tlsCard(t) {
    if (!t) return '';
    if (t.error && !t.issuer) {
      return kvCard('TLS certificate — ' + t.host, [{ k: 'Result', v: 'check failed: ' + t.error }]);
    }
    return kvCard('TLS certificate — ' + t.host + (t.port && t.port !== 443 ? ':' + t.port : ''), [
      { k: 'Protocol', v: t.protocol },
      { k: 'Issuer', v: t.issuer },
      { k: 'Subject', v: t.subject },
      { k: 'Valid from', v: fmtDay(t.validFrom) },
      { k: 'Valid to', v: fmtDay(t.validTo) },
      { k: 'Days to expiry', v: t.daysToExpiry != null ? String(t.daysToExpiry) : null },
      { k: 'Hostname match', v: t.hostnameMatch === true ? 'yes' : t.hostnameMatch === false ? 'NO — mismatch' : null },
      { k: 'Note', v: t.error ? 'handshake issue: ' + t.error : null }
    ]);
  }

  function ipIntelCard(ips) {
    if (!ips || !ips.length) return '';
    return kvCard('IP intelligence', ips.map(function (i) {
      return { k: i.ip, v: [i.asOwner, i.country, i.reputation != null ? 'VT rep ' + i.reputation : null, i.network].filter(Boolean).join(' · ') || 'no additional data' };
    }));
  }

  /* Email-address intelligence summary card */
  function senderIntelCard(si) {
    if (!si) return '';
    var h = kvCard('Sender address investigation', [
      { k: 'Address', v: si.address },
      { k: 'Syntax', v: si.syntaxValid ? 'valid' : 'INVALID' },
      { k: 'Provider type', v: si.isDisposable ? 'disposable/throwaway' : si.isFreeProvider ? 'free webmail' : 'other' },
      { k: 'Lookalike brands', v: si.lookalikeBrands && si.lookalikeBrands.length ? si.lookalikeBrands.join(', ') : null }
    ]);
    if (si.domainIntel) h += domainCard(si.domainIntel);
    return h;
  }

  /* Per-link reputation row inside the extracted-links card */
  function linkIntelLine(l) {
    var bits = [];
    if (l.intel) {
      if (l.intel.vt && l.intel.vt.status === 'complete' && l.intel.vt.severity)
        bits.push('VT: ' + String(l.intel.vt.severity).toUpperCase());
      else if (l.intel.vt)
        bits.push('VT: ' + (l.intel.vt.message || l.intel.vt.status));
      if (l.intel.resolves === false) bits.push('does not resolve');
      if (l.intel.reputation != null) bits.push('domain rep ' + l.intel.reputation);
    }
    return bits.length ? ' · ' + bits.join(' · ') : '';
  }

  /* File magic-byte sniff — mirrors the server-side table. Returns the same
     type labels so client and server cross-checks agree. */
  function sniffFile(buf) {
    var b = new Uint8Array(buf.slice(0, 264));
    function s(n) { var o = ''; for (var i = 0; i < n && i < b.length; i++) o += String.fromCharCode(b[i]); return o; }
    if (b.length >= 4 && b[0] === 0x4d && b[1] === 0x5a) return 'Windows executable (PE)';
    if (b.length >= 5 && s(5) === '%PDF-') return 'PDF document';
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'PNG image';
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'JPEG image';
    if (b.length >= 4 && s(4) === 'PK\x03\x04') return 'ZIP archive';
    if (b.length >= 4 && s(4) === '7z\xbc\xaf') return '7-Zip archive';
    if (b.length >= 12 && s(4) === 'RIFF' && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'WebP image';
    if (b.length >= 6 && (s(6) === 'GIF87a' || s(6) === 'GIF89a')) return 'GIF image';
    if (b.length >= 4 && s(4) === '%!PS') return 'PostScript';
    if (b.length >= 4 && s(4) === '\x7fELF') return 'ELF executable';
    if (b.length >= 8 && b[0] === 0xd0 && b[1] === 0xcf && b[4] === 0x11 && b[5] === 0xe0 && b[6] === 0xa1 && b[7] === 0xb1)
      return 'Microsoft Compound File (OLE)';
    return null;
  }

  /* True when the first bytes look like plain text (no NUL, mostly printable).
     Used only for preview eligibility — never for type claims in reports. */
  function looksLikeText(buf) {
    var n = Math.min(buf.byteLength, 8192);
    if (!n) return false;
    var b = new Uint8Array(buf.slice(0, n));
    var printable = 0;
    for (var i = 0; i < n; i++) {
      var c = b[i];
      if (c === 0) return false;
      if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126)) printable++;
    }
    return printable / n > 0.92;
  }

  function techDetails(title, text) {
    return (
      '<div class="ts-details"><summary>' + esc(title) + '</summary><pre>' + esc(text) + '</pre></div>'
    );
  }

  function actionsRow(ctx, copyText) {
    return (
      '<div class="ts-actions">' +
      '<button class="ts-act" data-a="copy">Copy report</button>' +
      '<button class="ts-act" data-a="replay">Replay printer</button>' +
      '<button class="ts-act" data-a="again">Scan another</button>' +
      '<button class="ts-act" data-a="clear">Clear</button>' +
      '</div>'
    );
  }

  function wireActions(ctx, host, copyText, onAgain, onClear) {
    var d = ctx.detail;
    d.querySelectorAll('.ts-act').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-a');
        if (a === 'copy' && copyText) {
          var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy report'; }, 1600); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyText).then(done, function () { b.textContent = 'Copy failed'; });
          else b.textContent = 'Copy unavailable';
        } else if (a === 'replay') {
          if (ctx.doneText) ctx.cp.replay();
        } else if (a === 'again' && onAgain) onAgain();
        else if (a === 'clear' && onClear) onClear();
      };
    });
  }

  /* Run an API call with printer lifecycle + duplicate-click guard. */
  function runScan(ctx, btn, call, onResult) {
    if (ctx.busy || ctx.dead) return;
    if (!scanStart(ctx)) return;
    if (btn) btn.disabled = true;
    Promise.resolve()
      .then(call)
      .then(function (res) {
        if (ctx.dead) return;
        if (res && res.netError) { printFail(ctx, netFailMsg(res), eb(netFailMsg(res))); return; }
        if (res && res.json === false) {
          var hm = 'The scan service returned an unexpected response (HTTP ' + (res.status || 'error') + ') — the analysis backend may be unavailable. Please try again.';
          printFail(ctx, hm, eb(hm));
          return;
        }
        onResult(res, ctx);
      })
      .catch(function () {
        if (!ctx.dead) printFail(ctx, 'Network error — the scan request could not be completed. Check your connection and try again.');
      })
      .then(function () {
        ctx.busy = false;
        if (btn) btn.disabled = false;
      });
  }

  function httpFail(ctx, res) {
    if (res && res.netError) { var nm = netFailMsg(res); printFail(ctx, nm, eb(nm)); return; }
    var d = res && res.data;
    var msg = (d && d.error) || 'Scan failed.';
    var code = res && res.status;
    var extra = '';
    if (code === 429) extra = ' (rate limited)';
    if (res && res.json === false)
      msg = 'The scan service returned an unexpected response (HTTP ' + (code || 'error') + ') — the analysis backend may be unavailable. Please try again.';
    printFail(ctx, msg + extra, eb(msg + extra));
  }

  /* ============================ URL CHECK ============================ */

  function urlPanel() {
    return (
      '<div class="ts-panel"><form id="fU"><label class="ts-label" for="uU">Suspicious URL</label>' +
      '<input id="uU" class="ts-input" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="example.com or https://suspicious-link.example/page" style="margin-top:10px">' +
      '<div class="ts-btnrow"><button class="ts-btn" type="submit" id="uGo">START SCAN</button>' +
      '<button class="ts-btn ghost" type="button" id="uS">Try a sample</button></div></form>' +
      '<div class="ts-note" style="margin-top:18px">The URL is shared with <strong style="color:#D6D8DA">VirusTotal</strong> for security-engine analysis — you will be asked to confirm before it is submitted. DNS, TLS, redirect and URL-structure checks run on LOOKSY\'s own infrastructure.</div>' +
      '<div id="uO"></div></div>'
    );
  }

  /* Disclosure + acknowledgement before a URL leaves the device: the URL is
     submitted to VirusTotal for analysis, so the user must confirm first. */
  function urlScanConsent(u) {
    return window.confirm(
      'LOOKSY will submit "' + u + '" to VirusTotal (virustotal.com) so its security engines can analyse it.\n\n' +
      'The URL is shared with VirusTotal, an external service — it may be retained or redistributed under their terms. ' +
      'LOOKSY also runs its own DNS, TLS, redirect and URL-structure checks.\n\n' +
      'Proceed?'
    );
  }

  function urlVerdictText(d) {
    if (d.status === 'complete') return d.severity === 'clean' ? 'URL — HARMLESS' : 'URL — ' + sevLabel(d.severity);
    if (d.status === 'pending') return 'URL — PENDING';
    return 'URL — UNVERIFIED';
  }

  function urlWhy(d) {
    if (d.status !== 'complete') {
      return esc(d.message || 'The analysis did not complete, so no evidence-based verdict could be produced.');
    }
    var w = engineWhy(d.stats, 'link');
    var m = d.meta || {};
    var ex = d.extra || {};
    var extra = [];
    if (m.isIpLiteral) extra.push('the destination is a raw IP address rather than a named domain');
    if (m.port && m.port !== '80' && m.port !== '443') extra.push('it uses the non-standard port ' + esc(m.port));
    if (ex.finalUrl && d.normalizedUrl && ex.finalUrl !== d.normalizedUrl)
      extra.push('it redirects to a different address (' + esc(ex.finalUrl) + ')');
    var cats = ex.vtCategories;
    if (Array.isArray(cats) && cats.length) extra.push('VirusTotal categorises the site as: ' + esc(cats.join(', ')));
    if (extra.length) w += (w ? ' ' : '') + 'Additional signals: ' + extra.join('; ') + '.';
    return w || 'No engine analysis was available — the verdict is unverified.';
  }

  function urlRecommendations(d) {
    var rec = [];
    var m = d.meta || {};
    if (d.status === 'pending' || d.status === 'unavailable' || d.status === 'error') {
      rec.push('No verdict is available yet — retry the scan later before trusting this link.');
      return rec;
    }
    if (d.severity === 'malicious') {
      rec.push('Do not visit this URL. Report it and warn anyone who may have received it.');
      rec.push('If you already opened it, do not enter passwords, payment details or personal information.');
      rec.push('If you already entered credentials, change them immediately using the official website or app — not this link — and enable two-factor authentication.');
    } else if (d.severity === 'suspicious') {
      rec.push('Avoid entering credentials, payments or personal information on this page.');
      rec.push('Verify the destination through an independent channel — contact the organisation directly rather than using the link.');
      if (m.isIpLiteral) rec.push('The destination is a raw IP address — legitimate services almost always use named domains. Treat it with extra caution.');
    } else {
      rec.push('No engine flagged this URL within the analysed scope — still stay alert for lookalike domains and unexpected requests.');
      rec.push('Hover over links before clicking and check that the domain matches what you expect.');
    }
    if (m.hasQuery) rec.push('URLs carrying query strings can hide tracking or one-time tokens — be careful what you paste into such pages.');
    return rec;
  }

  function urlLimits(d) {
    var m = d.meta || {};
    var items = [
      'Engine detections reflect known-bad patterns at scan time — a clean result is not a guarantee of safety.',
      'Page content was not fetched or inspected; only URL reputation and metadata were analysed.',
      'Redirect chains and TLS certificates are shown only when the provider reports them — absence of data is not verification.'
    ];
    if (d.status === 'complete' && d.stats && d.stats.timeout) items.push(d.stats.timeout + ' engine(s) timed out and did not contribute a verdict.');
    if (!m.ips || !m.ips.length) items.push('DNS resolution did not return address data — hosting details could not be verified.');
    if (d.status !== 'complete') items.push('The scan did not produce a complete engine report, so the verdict is unverified.');
    var un = d.intel && d.intel.domain && d.intel.domain.unavailable;
    if (un && un.length) items.push('Some intelligence sources were unavailable for this domain: ' + un.join(', ') + '.');
    if (d.intel && d.intel.tls && d.intel.tls.error) items.push('TLS certificate check could not be completed (' + d.intel.tls.error + ').');
    return items;
  }

  function urlDetail(d) {
    var complete = d.status === 'complete';
    var sum = complete && d.stats
      ? d.stats.totalEngines + ' engines analysed — ' + d.stats.malicious + ' malicious, ' + d.stats.suspicious + ' suspicious detections.'
      : (d.message || 'Analysis did not complete — verdict unverified.');
    var h = rsec('A', 'Scan result') + resultCard({
      label: 'URL',
      value: esc(d.normalizedUrl || d.url),
      sevHTML: sev(complete ? (d.severity || 'unknown') : 'unknown'),
      summary: sum,
      meta: ['Scanned ' + (d.scannedAt || 'just now'), d.provider || 'VirusTotal', complete ? sevLabel(d.severity) : 'UNVERIFIED']
    });
    h += rsec('B', 'Why this verdict') + whyCard(urlWhy(d));
    h += rsec('C', 'Evidence & findings');
    ((d.intel && d.intel.indicators) || []).forEach(function (i) {
      h += findingHTML({ label: i.label, detail: i.detail, severity: i.severity, why: i.why, action: i.action, source: i.source });
    });
    if (d.stats && complete) h += statsCard(d.stats, 'VirusTotal engine results');
    if (d.status === 'pending') h += '<div class="ts-card" style="border-color:rgba(251,191,36,.3)">' + esc(d.message || 'Analysis in progress.') + '</div>';
    var m = d.meta || {};
    h += rsec('D', 'Technical analysis') + kvCard('URL breakdown', [
      { k: 'Submitted', v: m.submitted },
      { k: 'Normalised', v: m.normalized && m.normalized !== m.submitted ? m.normalized : null },
      { k: 'Protocol', v: m.protocol },
      { k: 'Hostname', v: m.hostname },
      { k: 'Root domain', v: m.rootDomain },
      { k: 'Subdomain', v: m.subdomain },
      { k: 'Path', v: m.path },
      { k: 'Query string', v: m.hasQuery ? 'present' : null },
      { k: 'Fragment', v: m.hasFragment ? 'present' : null },
      { k: 'Port', v: m.port },
      { k: 'IP literal', v: m.isIpLiteral ? 'yes — higher risk' : null },
      { k: 'IDN / punycode', v: m.isIdn ? 'yes — verify no lookalike characters' : null },
      { k: 'Resolved IPs', v: m.ips && m.ips.length ? m.ips.join(', ') : null }
    ]);
    var ex = d.extra || {};
    h += kvCard('Provider metadata', [
      { k: 'Final URL after redirects', v: ex.finalUrl },
      { k: 'HTTP status', v: ex.httpStatus },
      { k: 'Page title', v: ex.title },
      { k: 'VT reputation', v: ex.reputation },
      { k: 'Times seen', v: ex.timesSeen },
      { k: 'First seen', v: ex.firstSeen },
      { k: 'VT categories', v: Array.isArray(ex.vtCategories) ? ex.vtCategories.join(', ') : null }
    ]);
    if (d.intel && d.intel.domain) h += domainCard(d.intel.domain);
    if (d.intel && d.intel.tls) h += tlsCard(d.intel.tls);
    if (d.intel && d.intel.ipIntel) h += ipIntelCard(d.intel.ipIntel);
    h += rsec('E', 'Recommended actions') + recCard(urlRecommendations(d));
    h += rsec('F', 'What we could not verify') + limCard(urlLimits(d));
    h += nt('VirusTotal aggregates detections from many security engines. A clean result means no engine flagged the URL within its coverage — not a guarantee of safety.');
    h += actionsRow();
    return h;
  }

  function urlScan(u, o) {
    if (!urlScanConsent(u)) {
      var c0 = ctxOf(o, IDLE_CONTENT.url);
      c0.detail.innerHTML = '<div class="ts-warn">Scan not started — VirusTotal submission was not confirmed. The URL was not sent anywhere.</div>';
      return;
    }
    var ctx = ctxOf(o, { label: 'LOOKSY · SCAN REPORT', value: clip(u, 36) });
    var btn = document.getElementById('uGo');
    runScan(ctx, btn, function () { return api('/api/scan/url', { url: u }); }, function (res, c) {
      var d = res.data || {};
      if (!res.ok || d.error) { httpFail(c, res); return; }
      var verdict = urlVerdictText(d);
      var copy = ['URL SCAN', 'Target: ' + (d.normalizedUrl || d.url), 'Verdict: ' + verdict];
      if (d.stats) copy.push('Engines: ' + d.stats.totalEngines + ' (' + d.stats.malicious + ' malicious, ' + d.stats.suspicious + ' suspicious, ' + (d.stats.undetected || 0) + ' undetected)');
      copy.push('Why: ' + String(urlWhy(d)).replace(/<[^>]+>/g, ''));
      copy.push('Limitations: ' + urlLimits(d).join(' '));
      printResult(c, verdict, urlDetail(d));
      wireActions(c, o, copy.join('\n'), function () { document.getElementById('uU').value = ''; pReset(c, IDLE_CONTENT.url); }, function () { document.getElementById('uU').value = ''; pReset(c, IDLE_CONTENT.url); });
    });
  }

  function bindU() {
    var f = document.getElementById('fU');
    if (!f) return;
    var o = document.getElementById('uO');
    if (o && !o.firstElementChild) ctxOf(o, IDLE_CONTENT.url);
    f.onsubmit = function (e) {
      e.preventDefault();
      var u = document.getElementById('uU').value.trim();
      if (!u) { printFail(ctxOf(document.getElementById('uO'), IDLE_CONTENT.url), 'Enter a URL first — e.g. example.com or https://example.com.'); return; }
      urlScan(u, document.getElementById('uO'));
    };
    document.getElementById('uS').onclick = function () {
      var u = 'https://paypa1-secure-login.xyz/verify';
      document.getElementById('uU').value = u;
      urlScan(u, document.getElementById('uO'));
    };
  }

  /* ============================ EMAIL CHECK ============================ */

  var SAMPLE =
    'From: "PayPal Security" <security@paypa1-verify.top>\nReply-To: billing@collection-agency.xyz\nSubject: URGENT: Your account will be suspended\nAuthentication-Results: mx.example.com; spf=fail smtp.mailfrom=paypa1-verify.top; dkim=fail; dmarc=fail\n\nDear Customer, we detected unusual activity. Verify your password and card number at https://bit.ly/x9f2 immediately or your account will be closed.';

  function emailPanel() {
    return (
      '<div class="ts-panel">' +
      '<label class="ts-label" for="eSender">Sender Email Address</label>' +
      '<input id="eSender" class="ts-input" type="email" autocomplete="off" spellcheck="false" placeholder="e.g. support@example.com" style="margin-top:10px">' +
      '<label class="ts-label" for="eSubject" style="margin-top:16px">Email Subject</label>' +
      '<input id="eSubject" class="ts-input" type="text" autocomplete="off" spellcheck="false" placeholder="Enter the email subject" style="margin-top:10px">' +
      '<label class="ts-label" for="eMsg" style="margin-top:16px">Email Message</label>' +
      '<textarea id="eMsg" class="ts-input" rows="8" placeholder="Paste the complete email message here..." style="margin-top:10px;resize:vertical"></textarea>' +
      '<label class="ts-label" for="eHdr" style="margin-top:16px">Email Headers (optional)</label>' +
      '<textarea id="eHdr" class="ts-input" rows="5" placeholder="Paste full raw email headers for SPF, DKIM, DMARC and routing analysis..." style="margin-top:10px;resize:vertical;font-family:ui-monospace,monospace;font-size:12px"></textarea>' +
      '<div class="ts-btnrow"><button class="ts-btn" type="button" id="eGo">START SCAN</button>' +
      '<button class="ts-btn ghost" type="button" id="eSample">Try a sample</button></div>' +
      '<div class="ts-note" style="margin-top:18px">Your email is analysed by LOOKSY\'s own checks — sender, headers, authentication and content. Extracted links and domains are checked against existing VirusTotal reports and domain data only; the email body and headers are never uploaded to VirusTotal.</div>' +
      '<div id="eO"></div></div>'
    );
  }

  function emailVerdict(d) {
    var v = d.verdict || (d.score >= 60 ? 'malicious' : d.score >= 30 ? 'suspicious' : 'unknown');
    if (v === 'malicious') return { v: 'EMAIL — MALICIOUS', c: 'malicious' };
    if (v === 'suspicious') return { v: 'EMAIL — SUSPICIOUS', c: 'suspicious' };
    return { v: 'EMAIL — UNVERIFIED', c: 'unknown' };
  }

  function emailWhy(d) {
    var v = d.verdict || 'unknown';
    var f = d.findings || [];
    var lead =
      v === 'malicious'
        ? 'This email was classified <b>malicious</b> because multiple strong phishing indicators were detected together.'
        : v === 'suspicious'
          ? 'This email was classified <b>suspicious</b> — concerning indicators were found, but the evidence is not strong enough to establish that it is malicious.'
          : 'The heuristic analysis found <b>no strong indicators</b> — but rule-based checks cannot prove an email is legitimate, so this result is <b>unverified</b>.';
    var authNote = '';
    if (!d.hasHeaders) {
      authNote = ' Sender authentication (SPF/DKIM/DMARC) could not be checked because no headers were provided.';
    } else if (d.auth) {
      var fails = ['spf', 'dkim', 'dmarc'].filter(function (k) { return d.auth[k] === 'fail'; });
      authNote = fails.length
        ? ' Authentication results show failures for ' + fails.join(', ').toUpperCase() + '.'
        : ' Authentication results were present and did not show hard failures.';
    } else {
      authNote = ' No Authentication-Results header was found, so sender verification is incomplete.';
    }
    var si = d.senderIntel;
    var intelNote = '';
    if (si && (si.isDisposable || (si.lookalikeBrands || []).length)) {
      intelNote = si.isDisposable
        ? ' The sender domain is a known disposable-email provider.'
        : ' The sender domain resembles ' + si.lookalikeBrands.join(', ') + ' but is a different registered domain.';
    }
    var flagged = (d.links || []).filter(function (l) { return l.intel && l.intel.vt && (l.intel.vt.severity === 'malicious' || l.intel.vt.severity === 'suspicious'); });
    if (flagged.length) intelNote += ' ' + flagged.length + ' extracted link(s) already have malicious/suspicious engine reports.';
    var html = lead + authNote + intelNote;
    var strong = f.filter(function (x) { return x.severity === 'critical' || x.severity === 'warning'; });
    if (strong.length) {
      html += '<br><br>The main evidence:<br>&bull; ' +
        strong.slice(0, 4).map(function (x) { return '<b>' + esc(x.label) + '</b>: ' + esc(x.detail); }).join('<br>&bull; ');
    } else if (f.length) {
      html += '<br><br>Only minor notes were raised: ' + esc(f.slice(0, 3).map(function (x) { return x.label; }).join('; ')) + '.';
    }
    html += '<br><br><i>Content findings are heuristic pattern matches; sender/link/domain findings cite their evidence source.</i>';
    return html;
  }

  function emailLimits(d) {
    var items = [
      'Analysis combines heuristic pattern checks with domain intelligence (DNS, RDAP, VirusTotal) — the sender domain was investigated, but the message itself was not verified against the real mail server.',
      'Display names and message content can be forged — without full headers, sender identity cannot be confirmed.'
    ];
    if (!d.hasHeaders) items.push('No email headers were provided — SPF, DKIM, DMARC, sender and routing could not be verified.');
    else if (!d.auth) items.push('Headers were included but no Authentication-Results header was found — sender authentication is NOT VERIFIED.');
    if (!d.sender || !d.sender.address) items.push('No sender address was provided or found in the headers — sender/domain checks could not run.');
    if (d.senderSource === 'header') items.push('The sender address was taken from the email\'s own From header, not a separate field.');
    if (d.links && d.links.length) items.push(d.links.length + ' link(s) were extracted and checked against existing VirusTotal reports, DNS and domain registration data — links were not submitted for new analysis and destinations were not fetched.');
    if (d.verdict === 'unknown') items.push('A "no strong indicators" result means the checks found nothing concerning — it does not mean the email is safe.');
    return items;
  }

  function emailRecs(d) {
    var seen = {};
    var rec = [];
    (d.findings || []).forEach(function (f) {
      if (f.action && f.severity !== 'info' && !seen[f.action]) {
        seen[f.action] = 1;
        rec.push(f.action);
      }
    });
    var askedCreds = (d.findings || []).some(function (f) { return /sensitive information|password|credential/i.test(f.label); });
    if (d.verdict === 'malicious' || d.verdict === 'suspicious') {
      rec.unshift('Do not reply, click links or open attachments. Verify the request through an independent channel — contact the organisation using a known phone number or website.');
      if (askedCreds) rec.push('If you already shared a password, OTP or card details, change them immediately on the real site and enable two-factor authentication.');
      if ((d.links || []).some(function (l) { return l.intel && l.intel.vt && l.intel.vt.severity === 'malicious'; })) rec.push('Report this email as phishing through your mail provider\'s "report spam/phishing" button.');
    } else {
      rec.push('If anything about the message feels off, contact the sender through a channel you already trust rather than replying.');
    }
    return rec.slice(0, 5);
  }

  function emailDetail(d) {
    var vd = emailVerdict(d);
    var h = rsec('A', 'Scan result') + resultCard({
      label: 'Email',
      value: esc((d.subject ? 'Subject: ' + d.subject + ' — ' : '') + (d.sender && d.sender.address ? 'From: ' + d.sender.address : 'no sender parsed')),
      sevHTML: '<span class="ts-sev ' + vd.c + '"><i></i>' + (d.verdict === 'malicious' ? 'Malicious' : d.verdict === 'suspicious' ? 'Suspicious' : 'Unverified') + '</span>',
      summary: d.summary,
      meta: ['Heuristic score ' + d.score + '/100', 'Headers ' + (d.hasHeaders ? 'included' : 'not included'), 'Scanned ' + (d.scannedAt || 'just now')]
    });
    h += rsec('B', 'Why this verdict') + whyCard(emailWhy(d));
    h += rsec('C', 'Evidence & findings');
    (d.findings || []).forEach(function (f) { h += findingHTML(f); });
    if (d.senderIntel) h += senderIntelCard(d.senderIntel);
    if (d.links && d.links.length) {
      h += '<div class="ts-card"><div class="ts-label">Extracted links (' + d.links.length + ')</div><div style="margin-top:10px;max-height:240px;overflow:auto">';
      d.links.slice(0, 20).forEach(function (l) {
        h += '<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)"><div style="font-family:ui-monospace,monospace;font-size:11px;word-break:break-all;color:#D6D8DA">' + esc(clip(l.url, 110)) + '</div>' +
          '<div style="font-size:10px;color:#8C9095;margin-top:2px">' + esc(l.domain) + (l.flags.length ? ' · flags: ' + esc(l.flags.join(', ')) : '') + esc(linkIntelLine(l)) + '</div></div>';
      });
      h += '</div><div class="ts-label" style="margin-top:8px;color:#8C9095">Link checks used existing VirusTotal reports and domain/DNS lookups — links were not submitted for new analysis or opened.</div></div>';
    }
    if (d.hasHeaders) {
      if (d.auth) {
        h += kvCard('Header authentication', [
          { k: 'SPF', v: d.auth.spf },
          { k: 'DKIM', v: d.auth.dkim },
          { k: 'DMARC', v: d.auth.dmarc },
          { k: 'Received hops', v: d.auth.receivedHops }
        ]);
        if (d.auth.authResultsRaw) h += techDetails('Authentication-Results (raw)', d.auth.authResultsRaw);
      } else {
        h += '<div class="ts-card"><div class="ts-label">Header authentication</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA">Headers were included but no Authentication-Results header was found — SPF/DKIM/DMARC could not be evaluated.</p></div>';
      }
    }
    h += rsec('D', 'Technical analysis') + kvCard('Sender', [
      { k: 'From', v: d.sender && d.sender.address },
      { k: 'Sender source', v: d.senderSource === 'field' ? 'dedicated sender field' : d.senderSource === 'header' ? 'From header' : null },
      { k: 'Display name', v: d.sender && d.sender.displayName },
      { k: 'From domain', v: d.sender && d.sender.domain },
      { k: 'Reply-To', v: d.replyTo && d.replyTo.address },
      { k: 'Reply-To domain', v: d.replyTo && d.replyTo.domain },
      { k: 'Reply-To mismatch', v: d.replyTo && d.replyTo.mismatch ? 'yes — replies go elsewhere' : null },
      { k: 'Return-Path', v: d.returnPath && d.returnPath.address },
      { k: 'Return-Path domain', v: d.returnPath && d.returnPath.domain },
      { k: 'Return-Path mismatch', v: d.returnPath && d.returnPath.mismatch ? 'yes — bounces go elsewhere' : null },
      { k: 'Subject', v: d.subject }
    ]);
    if (d.authNote) h += '<div class="ts-card"><div class="ts-label">Authentication note</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA;line-height:1.6">' + esc(d.authNote) + '</p></div>';
    if (!d.hasHeaders) {
      h += '<div class="ts-card"><div class="ts-label">Header authentication</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA">No email headers were provided — sender authentication (SPF/DKIM/DMARC) and routing checks could not be verified. Paste the full raw message headers for a stronger check.</p></div>';
    }
    h += rsec('E', 'Recommended actions') + recCard(emailRecs(d));
    h += rsec('F', 'What we could not verify') + limCard(emailLimits(d));
    h += nt(d.disclaimer);
    h += actionsRow();
    return h;
  }

  function emailScan(input, o) {
    var ctx = ctxOf(o, { label: 'LOOKSY · SCAN REPORT', value: clip(input.sender || String(input.message || '').replace(/\s+/g, ' '), 36) });
    var btn = document.getElementById('eGo');
    runScan(ctx, btn, function () { return api('/api/scan/email', input); }, function (res, c) {
      var d = res.data || {};
      if (!res.ok || d.error) { httpFail(c, res); return; }
      var vd = emailVerdict(d);
      var copy = ['EMAIL SCAN', 'Score: ' + d.score + '/100', 'Verdict: ' + vd.v];
      if (d.sender && d.sender.address) copy.push('Sender: ' + d.sender.address + (d.senderSource ? ' (from ' + d.senderSource + ')' : ''));
      (d.findings || []).forEach(function (f) { copy.push(' - ' + f.severity.toUpperCase() + ': ' + f.label); });
      copy.push('Why: ' + String(emailWhy(d)).replace(/<[^>]+>/g, ''));
      copy.push('Limitations: ' + emailLimits(d).join(' '));
      printResult(c, vd.v, emailDetail(d));
      wireActions(c, o, copy.join('\n'), function () { emailReset(); pReset(c, IDLE_CONTENT.email); }, function () { emailReset(); pReset(c, IDLE_CONTENT.email); });
    });
  }

  function emailReset() {
    ['eSender', 'eSubject', 'eMsg', 'eHdr'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
  }

  function emailFields() {
    function v(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
    return { sender: v('eSender'), subject: v('eSubject'), message: v('eMsg'), headers: v('eHdr') };
  }

  function fillEmailSample() {
    var he = SAMPLE.indexOf('\n\n');
    var head = he >= 0 ? SAMPLE.slice(0, he) : SAMPLE;
    var body = he >= 0 ? SAMPLE.slice(he + 2) : '';
    document.getElementById('eHdr').value = head;
    document.getElementById('eMsg').value = body;
    var m = /^From:[^\n]*<([^>\s]+@[^>\s]+)>/im.exec(head) || /^From:\s*([^\s]+@[^\s]+)/im.exec(head);
    document.getElementById('eSender').value = m ? m[1] : '';
    m = /^Subject:[ \t]*(.+)$/im.exec(head);
    document.getElementById('eSubject').value = m ? m[1].trim() : '';
    return emailFields();
  }

  function bindE() {
    var g = document.getElementById('eGo');
    if (!g) return;
    var oe = document.getElementById('eO');
    if (oe && !oe.firstElementChild) ctxOf(oe, IDLE_CONTENT.email);
    g.onclick = function () {
      var inp = emailFields();
      if (!inp.sender && !inp.message && !inp.headers) {
        printFail(ctxOf(document.getElementById('eO'), IDLE_CONTENT.email), 'Enter a sender address, paste the message, or supply headers to analyse.');
        return;
      }
      emailScan(inp, document.getElementById('eO'));
    };
    document.getElementById('eSample').onclick = function () {
      emailScan(fillEmailSample(), document.getElementById('eO'));
    };
  }

  /* ============================ FILE SCAN ============================ */

  var FILE_MAX = 32 * 1024 * 1024;

  function filePanel() {
    return (
      '<div class="ts-panel"><label class="ts-drop" id="flD"><div class="ts-label">Upload a file to scan</div>' +
      '<div style="margin-top:10px;font-size:13px;color:#A3A7AA">LOOKSY identifies the file, calculates its SHA-256 fingerprint and checks VirusTotal for an existing threat report. If no report exists, START SCAN asks for your consent and then uploads the file to VirusTotal automatically — analysis and the final verdict print without any further action.</div>' +
      '<div class="ts-label" style="margin-top:8px">Max 32 MB · files are never executed</div>' +
      '<input type="file" id="flF"><span id="flP"></span></label>' +
      '<div id="flInfo"></div>' +
      '<div style="margin-top:16px;font-size:12px;line-height:1.7;color:var(--token-3d844bc2-fbc8-41e2-a737-b4e27b33e0aa);border:1px solid rgba(0,0,0,.1);padding:14px 16px">File analysis is performed exclusively by VirusTotal security engines — no URL, domain, DNS, TLS or other intelligence providers are involved. File analysis depends on VirusTotal\'s engine community. LOOKSY does not run an independent antivirus engine. No detection does not guarantee that a file is safe. Your file stays on this device unless VirusTotal has no report for its hash — START SCAN then asks for explicit consent before uploading it to VirusTotal.</div>' +
      '<div id="flO"></div></div>'
    );
  }

  function sha256Hex(buf) {
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function fmtSize(n) {
    if (n == null) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }

  function fileVerdict(d) {
    if (d.status === 'complete' && d.severity === 'clean') return { v: 'FILE — HARMLESS', c: 'clean' };
    if (d.status === 'complete' && (d.severity === 'malicious' || d.severity === 'suspicious')) return { v: 'FILE — ' + sevLabel(d.severity), c: d.severity };
    if (d.status === 'pending') return { v: 'FILE — ANALYSING', c: 'unknown' };
    if (d.status === 'unavailable' || d.status === 'error') return { v: 'FILE — UNAVAILABLE', c: 'unknown' };
    return { v: 'FILE — UNVERIFIED', c: 'unknown' };
  }

  function fileDetailBase(d) {
    return kvCard('File details', [
      { k: 'Filename', v: d.filename },
      { k: 'Size', v: fmtSize(d.size) },
      { k: 'SHA-256', v: d.sha256 },
      { k: 'Detected type', v: d.fileType },
      { k: 'Magic-byte sniff', v: d.clientSniff || null },
      { k: 'Extension match', v: d.extensionMismatch ? 'MISMATCH — content type differs from the filename extension' : (d.clientSniff ? 'consistent' : null) },
      { k: 'MD5', v: d.meta && d.meta.md5 },
      { k: 'SHA-1', v: d.meta && d.meta.sha1 },
      { k: 'Type (VT)', v: d.meta && d.meta.typeDescription },
      { k: 'Meaningful name', v: d.meta && d.meta.meaningfulName },
      { k: 'Names seen', v: d.meta && d.meta.names ? d.meta.names.join(', ') : null },
      { k: 'Magic', v: d.meta && d.meta.magic },
      { k: 'Times submitted', v: d.meta && d.meta.timesSubmitted },
      { k: 'Reputation', v: d.meta && d.meta.reputation },
      { k: 'Scanned at', v: d.scannedAt },
      { k: 'Provider', v: d.provider }
    ]);
  }

  function fileWhy(d) {
    if (d.status === 'needs_upload') {
      return 'VirusTotal has <b>no existing report</b> for this file\'s SHA-256 hash — the file is unknown to the engine community, which means it has either never been submitted or was never fully analysed. ' +
        'An absent report is not evidence of safety: the file cannot be called harmless until engines actually analyse it. To get a verdict, the file must be uploaded to VirusTotal (with your consent).';
    }
    if (d.status === 'pending') {
      return 'VirusTotal engine analysis is <b>still running</b>. ' +
        'A pending result is not a verdict — LOOKSY keeps checking automatically and the completed report prints here as soon as it is ready.';
    }
    if (d.status === 'complete' && d.stats) {
      var w = engineWhy(d.stats, 'file');
      w += d.uploaded
        ? ' This report comes from a <b>newly uploaded analysis</b> — VirusTotal scanned the actual file contents you consented to share.'
        : ' This verdict comes from an <b>existing VirusTotal report</b> for this exact hash — the file itself was never uploaded.';
      return w;
    }
    if (d.status === 'unavailable' || d.status === 'error') {
      return esc(d.message || 'The threat-intelligence lookup failed.') +
        ' This is a lookup or service failure — it says nothing about the file itself, which remains unverified.';
    }
    return esc(d.message || 'The analysis did not produce a complete report — the verdict is unverified.');
  }

  function fileLimits(d) {
    var items = [
      'VirusTotal engine detections reflect known malware signatures and behaviours — a clean result is not a guarantee of safety.',
      'The file was never executed; behaviour-based threats may not be visible to static engine analysis.',
      'File metadata (type, names, packer hints) is informational only and does not prove a file is safe or malicious.'
    ];
    if (d.status === 'needs_upload') items.push('No engine analysis exists yet — nothing about this file has been verified.');
    if (d.status === 'pending') items.push('Analysis is incomplete — the verdict may change once VirusTotal finishes.');
    if (d.status === 'complete' && d.stats && d.stats.timeout) items.push(d.stats.timeout + ' engine(s) timed out and did not contribute a verdict.');
    if (d.uploaded) items.push('The file was shared with VirusTotal, an external service — it may be retained or redistributed under their terms.');
    return items;
  }

  function fileRecommendations(d) {
    var rec = [];
    if (d.status === 'needs_upload') {
      rec.push('Do not run this file. If you want a verdict, consent to the VirusTotal upload — otherwise treat it as untrusted.');
      return rec;
    }
    if (d.status === 'pending') {
      rec.push('Analysis is still running — LOOKSY checks automatically. Wait for the completed report before deciding whether to keep or delete the file.');
      return rec;
    }
    if (d.status === 'unavailable' || d.status === 'error') {
      rec.push('The scan could not be completed — this is a service failure, not a verdict. Try again later; until a completed report exists, treat the file as unverified.');
      return rec;
    }
    if (d.severity === 'malicious') {
      rec.push('Delete the file and quarantine anything it may have touched. Run a full antivirus scan.');
      rec.push('Do not open, share or forward it — warn whoever sent it if you received it from someone.');
      rec.push('If you already opened or ran it: disconnect the device from networks, change any passwords or payment details entered on it from a clean device, and run a reputable security scan.');
    } else if (d.severity === 'suspicious') {
      rec.push('Treat the file as hostile — do not open or run it; verify its source through another channel.');
      rec.push('If you already ran it, disconnect from the network, change exposed credentials from a clean device, and run a full antivirus scan.');
    } else {
      rec.push('No engine flagged this file within the analysed scope — still avoid running files from untrusted sources.');
      rec.push('Keep your system and antivirus definitions updated.');
    }
    return rec;
  }

  function fileDetail(d, ctx, fileRef) {
    var complete = d.status === 'complete';
    var sum = complete && d.stats
      ? d.stats.totalEngines + ' engines analysed — ' + d.stats.malicious + ' malicious, ' + d.stats.suspicious + ' suspicious detections.'
      : (d.message || 'No complete engine report available — verdict unverified.');
    var h = rsec('A', 'Scan result') + resultCard({
      label: 'File',
      value: esc(d.filename) + '<div style="font-family:ui-monospace,monospace;font-size:11px;color:#8C9095;margin-top:6px;word-break:break-all">' + esc(d.sha256) + '</div>',
      sevHTML: sev(complete ? (d.severity || 'unknown') : 'unknown'),
      summary: sum,
      meta: ['Size ' + fmtSize(d.size), 'Type ' + (d.fileType || 'unknown'), 'Scanned ' + (d.scannedAt || 'just now'), d.provider || 'VirusTotal']
    });
    h += rsec('B', 'Why this verdict') + whyCard(fileWhy(d));
    h += rsec('C', 'Evidence & findings');
    if (d.extensionMismatch) {
      h += findingHTML({
        label: 'Extension/content mismatch',
        detail: 'The file\'s actual content (' + (d.clientSniff || 'detected type') + ') does not match what its filename extension suggests. Disguised file types are a common malware-delivery trick.',
        severity: 'warning',
        why: 'Attackers rename executables or scripts to look like documents or images.',
        action: 'Treat the file with extra caution regardless of its extension.',
        source: 'Magic-byte inspection'
      });
    }
    if (complete && d.stats) h += statsCard(d.stats, 'VirusTotal engine results');
    h += rsec('D', 'Technical analysis') + fileDetailBase(d);
    if (complete && d.stats) {
      var exNames = (d.stats.engines || []).filter(function (e) { return e.category === 'malicious' || e.category === 'suspicious'; });
      if (exNames.length) h += kvCard('Detecting engines', exNames.map(function (e) {
        return { k: e.engine, v: e.result || e.category };
      }));
    }
    h += rsec('E', 'Recommended actions') + recCard(fileRecommendations(d));
    h += rsec('F', 'What we could not verify') + limCard(fileLimits(d));
    h += nt(d.uploaded
      ? 'This file was uploaded to VirusTotal for analysis. VirusTotal is an external service — uploaded content may be shared according to its terms. The file was never executed on your device or ours.'
      : 'This verdict comes from an existing VirusTotal report for this file\'s hash — no upload was needed. VirusTotal is an external service; results reflect its engine community, not a guarantee. Files are never executed.');
    if (d.status === 'pending') {
      h += '<div class="ts-card"><div class="ts-label">Analysis pending</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA">VirusTotal is still analysing this file. You can check again — the hash lookup will return the finished report.</p>' +
        '<div class="ts-btnrow"><button class="ts-btn" id="flAgain" type="button">CHECK AGAIN</button></div></div>';
    }
    h += actionsRow();
    return h;
  }

  function fileNoReportDetail(d, ctx, fileRef) {
    var h = rsec('A', 'Scan result') + resultCard({
      label: 'File',
      value: esc(d.filename) + '<div style="font-family:ui-monospace,monospace;font-size:11px;color:#8C9095;margin-top:6px;word-break:break-all">' + esc(d.sha256) + '</div>',
      sevHTML: sev('unknown'),
      summary: 'No existing VirusTotal report for this hash — the file is unverified, not proven safe.',
      meta: ['Size ' + fmtSize(d.size), 'Type ' + (d.fileType || 'unknown'), 'Provider VirusTotal']
    });
    h += rsec('B', 'Why this verdict') + whyCard(fileWhy(d));
    h += rsec('C', 'Evidence & findings') + '<div class="ts-card"><div class="ts-label">Evidence</div><p style="margin-top:8px;font-size:13px;color:#A3A7AA">Hash lookup only — no engine has analysed this file. There is no detection evidence either way.</p></div>';
    h += rsec('D', 'Technical analysis') + fileDetailBase(d);
    h += rsec('E', 'Recommended actions') + recCard(fileRecommendations(d));
    h += rsec('F', 'What we could not verify') + limCard(fileLimits(d));
    h += consentHTML(ctx, d, fileRef);
    h += actionsRow();
    return h;
  }

  function fileReset(ctx) {
    closePreview();
    pendingFile = null;
    var f = document.getElementById('flF');
    if (f) f.value = '';
    document.getElementById('flP').innerHTML = '';
    var info = document.getElementById('flInfo');
    if (info) info.innerHTML = '';
    pReset(ctx, IDLE_CONTENT.file);
  }

  function fileActions(ctx, d, fileRef) {
    var copy = ['FILE SCAN', 'File: ' + d.filename, 'SHA-256: ' + d.sha256, 'Verdict: ' + fileVerdict(d).v];
    if (d.stats) copy.push('Engines: ' + d.stats.totalEngines + ' (' + d.stats.malicious + ' malicious, ' + d.stats.suspicious + ' suspicious, ' + (d.stats.undetected || 0) + ' undetected)');
    copy.push('Why: ' + String(fileWhy(d)).replace(/<[^>]+>/g, ''));
    copy.push('Limitations: ' + fileLimits(d).join(' '));
    wireActions(ctx, ctx.el, copy.join('\n'), function () {
      var c2 = ctxOf(ctx.el, { label: 'LOOKSY · SCAN REPORT', value: clip(fileRef.file.name, 30) });
      beginFileScan(fileRef.file, fileRef.hashPromise, c2);
    }, function () { fileReset(ctx); });
    var again = ctx.detail.querySelector('#flAgain');
    if (again && fileRef) {
      again.onclick = function () {
        var c2 = ctxOf(ctx.el, { label: 'LOOKSY · SCAN REPORT', value: clip(fileRef.file.name, 30) });
        if (!scanStart(c2)) return;
        fileHashLookup(fileRef)
          .then(function (res) {
            if (c2.dead) return;
            handleFileLookup(res, c2, fileRef, newFilePoll());
          })
          .catch(function () { if (!c2.dead) printFail(c2, FILE_NET_MSG); })
          .then(function () { c2.busy = false; });
      };
    }
  }

  function renderFileResult(ctx, d, fileRef) {
    var vd = fileVerdict(d);
    printResult(ctx, vd.v, fileDetail(d, ctx, fileRef));
    fileActions(ctx, d, fileRef);
  }

  function consentHTML(ctx, d, fileRef) {
    return (
      '<div class="ts-consent"><h4>No existing VirusTotal report</h4>' +
      '<p>This file has not been found in VirusTotal\'s existing analysis database. <strong>This does not mean the file is safe or malicious</strong> — no engine has analysed it yet. Analysing it requires uploading the file to <strong>VirusTotal</strong>, an external service; uploaded content may be retained or shared under its terms. The file is never executed. You can also keep the result unverified and decide later.</p>' +
      '<div class="ts-btnrow"><button class="ts-btn" id="flUp" type="button">ANALYSE THIS FILE WITH VIRUSTOTAL</button>' +
      '<button class="ts-btn ghost" id="flNo" type="button" style="color:#A3A7AA;border-color:rgba(255,255,255,.15)">Cancel — keep unverified</button></div></div>'
    );
  }

  /* ---- VirusTotal-specific failure handling --------------------------------
     The file endpoint only ever talks to VirusTotal — never to URL/domain/DNS
     intelligence providers — so failures get accurate VT wording instead of
     the generic "intelligence providers" timeout message. The server tags
     every failure with `failureKind`; `message` is the fallback. */
  var FILE_NET_TIMEOUT_MSG = 'VirusTotal did not respond in time — the request was aborted. Please try again in a moment.';
  var FILE_NET_MSG = 'Could not reach VirusTotal — check your connection and try again.';
  var FILE_FAILURE_MSG = {
    auth: 'VirusTotal rejected this service\'s API credentials — the file remains unverified. This is a configuration problem on our side, not a verdict on the file.',
    quota: 'The VirusTotal quota for this deployment is exhausted — please try again later. The file remains unverified.',
    rate: 'VirusTotal rate limit reached — please wait a few minutes and scan again. The file remains unverified.',
    rejected: 'VirusTotal refused this file — unsupported type, too large, or invalid content. The file remains unverified.',
    provider: 'VirusTotal returned a server error — please try again later. The file remains unverified.',
    network: 'LOOKSY could not reach VirusTotal — please try again later. The file remains unverified.',
    timeout: 'VirusTotal did not respond in time — please try again later. The file remains unverified.',
    bad_response: 'VirusTotal returned an unreadable response — please try again later. The file remains unverified.'
  };

  function fileNetFailMsg(res) {
    return res && res.timeout ? FILE_NET_TIMEOUT_MSG : FILE_NET_MSG;
  }

  function fileHttpFail(ctx, res) {
    var d = res && res.data;
    var msg;
    if (res && res.netError) msg = fileNetFailMsg(res);
    else if (d && d.failureKind && FILE_FAILURE_MSG[d.failureKind]) msg = FILE_FAILURE_MSG[d.failureKind];
    else if (d && d.error) msg = String(d.error) + (res && res.status === 429 ? ' (rate limited)' : '');
    else if (res && res.json === false)
      msg = 'The scan service returned an unexpected response (HTTP ' + ((res && res.status) || 'error') + ') — the analysis backend may be unavailable. Please try again.';
    else msg = 'Scan failed — the file remains unverified.';
    printFail(ctx, msg, eb(msg));
  }

  /* ---- file scan flow ------------------------------------------------------
     START SCAN → consent disclosure → SHA-256 hash → VirusTotal /files/{sha256}
     → if a report exists it prints immediately; if not, the file is uploaded
     to /files ONCE (guarded by fileRef.uploaded, set before the request), the
     analysis is polled, and the final report is retrieved via the SHA-256
     endpoint — all without a second user action. */

  function fileUploadConsent(file) {
    return window.confirm(
      'LOOKSY will check VirusTotal for an existing report on "' + (file.name || 'this file') + '".\n\n' +
      'If VirusTotal has no report for this file\'s SHA-256 hash, the file itself will be uploaded to VirusTotal (virustotal.com) so its security engines can analyse it. ' +
      'Uploaded content may be retained or shared under VirusTotal\'s terms. The file is never executed.\n\n' +
      'No URL, domain, DNS, TLS or other intelligence lookups are performed — this is a dedicated VirusTotal file scan.\n\n' +
      'Proceed?'
    );
  }

  function fileUploadProgressHTML(fileRef) {
    return (
      '<div class="ts-card"><div class="ts-label">Uploading to VirusTotal</div>' +
      '<p style="margin-top:8px;font-size:13px;color:#A3A7AA;line-height:1.6">' +
      'You confirmed the upload. "' + esc(fileRef.file.name || 'file') + '" is being sent to VirusTotal for engine analysis — this can take a few minutes. ' +
      'The final verdict prints automatically; no further action is needed.</p></div>'
    );
  }

  /* Automatic upload after consent — runs inside the still-scanning printer
     context. fileRef.uploaded is set BEFORE the request leaves so a retry,
     double-click or VT indexing-lag 404 can never cause a second upload. */
  function autoUploadFile(ctx, fileRef) {
    fileRef.uploaded = true;
    if (ctx.detail) ctx.detail.innerHTML = fileUploadProgressHTML(fileRef);
    var fd = new FormData();
    fd.append('file', fileRef.file, fileRef.file.name);
    fd.append('sha256', fileRef.hash);
    fd.append('filename', fileRef.file.name);
    fd.append('sniffed', fileRef.sniffed || '');
    fd.append('consent', 'yes');
    apiForm('/api/scan/file', fd)
      .then(function (res) {
        if (ctx.dead) return;
        // Fresh poll window — the upload itself can consume most of the
        // original deadline, and VT analysis routinely takes minutes.
        handleFileLookup(res, ctx, fileRef, newFilePoll());
      })
      .catch(function () {
        if (!ctx.dead) {
          var m = 'Network error — the upload could not be completed. The file remains unverified.';
          printFail(ctx, m, eb(m));
        }
      });
  }

  /* Consent-gated entry point used by every fresh file scan (START SCAN,
     Scan another). Declining aborts before any network request. */
  function beginFileScan(file, hashPromise, ctx) {
    if (!fileUploadConsent(file)) {
      if (ctx && ctx.detail) {
        ctx.detail.innerHTML = '<div class="ts-warn">Scan not started — VirusTotal upload was not confirmed. Nothing was sent anywhere; the file stays on this device.</div>';
      }
      return;
    }
    startFileScan(file, hashPromise, ctx, true);
  }

  var FILE_POLL_MS = 15000;
  var FILE_POLL_WINDOW = 300000;

  function newFilePoll() {
    return { deadline: Date.now() + FILE_POLL_WINDOW, attempt: 0 };
  }

  function fileHashLookup(fileRef) {
    return api('/api/scan/file', {
      sha256: fileRef.hash,
      filename: fileRef.file.name,
      size: fileRef.file.size,
      sniffed: fileRef.sniffed || null
    });
  }

  function fileProgressHTML(fileRef, poll) {
    var elapsed = Math.max(0, Math.round((Date.now() - (poll.deadline - FILE_POLL_WINDOW)) / 1000));
    return (
      '<div class="ts-card"><div class="ts-label">VirusTotal analysis in progress</div>' +
      '<p style="margin-top:8px;font-size:13px;color:#A3A7AA;line-height:1.6">' +
      (fileRef.uploaded
        ? 'This file was uploaded with your consent and VirusTotal is still running its engines. '
        : 'VirusTotal already has a report queued for this file and its engines are still analysing it. ') +
      'LOOKSY checks automatically every ' + Math.round(FILE_POLL_MS / 1000) + 's — elapsed ' + elapsed +
      's. The final verdict prints here as soon as the analysis completes; no action is needed.</p>' +
      '<div class="ts-label" style="margin-top:10px">Automatic check ' + poll.attempt +
      ' · hash lookup only · no duplicate upload</div></div>'
    );
  }

  function scheduleFilePoll(ctx, fileRef, poll) {
    later(ctx, function () {
      if (ctx.dead) return;
      fileHashLookup(fileRef)
        .then(function (res) {
          if (ctx.dead) return;
          // Transient network failure — keep polling while the window is open.
          if (!res.ok && res.netError) {
            if (Date.now() < poll.deadline) { scheduleFilePoll(ctx, fileRef, poll); return; }
            fileHttpFail(ctx, res);
            return;
          }
          handleFileLookup(res, ctx, fileRef, poll);
        })
        .catch(function () {
          if (ctx.dead) return;
          if (Date.now() < poll.deadline) scheduleFilePoll(ctx, fileRef, poll);
          else printFail(ctx, 'Could not reach VirusTotal — check your connection and try again.');
        });
    }, FILE_POLL_MS);
  }

  function handleFileLookup(res, ctx, fileRef, poll) {
    var d = res.data || {};
    if (!res.ok || d.error) { fileHttpFail(ctx, res); return; }
    if (d.status == null) { printFail(ctx, 'The scan service returned an incomplete response — please try again.'); return; }
    // VT can take a few seconds to index a just-uploaded file — a 404 right
    // after a successful upload is indexing lag, not "no report". Treat it
    // as still-processing and keep polling instead of re-offering consent.
    if (d.status === 'needs_upload' && fileRef && fileRef.uploaded) {
      d = Object.assign({}, d, {
        status: 'pending',
        reportExists: true,
        message: 'VirusTotal accepted this file and is still indexing or analysing it. The report will appear automatically — there is no need to upload it twice.'
      });
    }
    // Still analysing — stay in the scanning state and check again
    // automatically until the window closes, then show the honest pending
    // report with a manual CHECK AGAIN fallback.
    if (d.status === 'pending' && poll && Date.now() < poll.deadline) {
      poll.attempt++;
      if (ctx.detail) ctx.detail.innerHTML = fileProgressHTML(fileRef, poll);
      scheduleFilePoll(ctx, fileRef, poll);
      return;
    }
    if (d.status === 'needs_upload') {
      // Consent was already obtained before the scan started — upload once,
      // automatically, and keep going to a completed verdict. The manual
      // consent card below is only a fallback for scans that somehow reached
      // this state without consent (never the normal path).
      if (fileRef && fileRef.uploadConsent && !fileRef.uploaded) {
        autoUploadFile(ctx, fileRef);
        return;
      }
      var vd = fileVerdict(d);
      printResult(ctx, vd.v, fileNoReportDetail(d, ctx, fileRef));
      var copy = ['FILE SCAN', 'File: ' + d.filename, 'SHA-256: ' + d.sha256, 'Verdict: ' + vd.v,
        'Why: ' + String(fileWhy(d)).replace(/<[^>]+>/g, ''), 'Limitations: ' + fileLimits(d).join(' ')];
      wireActions(ctx, ctx.el, copy.join('\n'), function () {
        var c2 = ctxOf(ctx.el, { label: 'LOOKSY · SCAN REPORT', value: clip(fileRef.file.name, 30) });
        beginFileScan(fileRef.file, fileRef.hashPromise, c2);
      }, function () { fileReset(ctx); });
      var up = ctx.detail.querySelector('#flUp');
      var no = ctx.detail.querySelector('#flNo');
      if (up) up.onclick = function () { uploadFile(ctx, fileRef); };
      if (no) no.onclick = function () { fileReset(ctx); };
      return;
    }
    renderFileResult(ctx, d, fileRef);
  }

  function uploadFile(ctx, fileRef) {
    var c2 = ctxOf(ctx.el, { label: 'LOOKSY · SCAN REPORT', value: clip(fileRef.file.name, 30) + ' · UPLOAD' });
    if (!scanStart(c2)) return;
    if (fileRef.uploading) { c2.busy = false; return; }
    fileRef.uploading = true;
    var fd = new FormData();
    fd.append('file', fileRef.file, fileRef.file.name);
    fd.append('sha256', fileRef.hash);
    fd.append('filename', fileRef.file.name);
    fd.append('sniffed', fileRef.sniffed || '');
    fd.append('consent', 'yes');
    apiForm('/api/scan/file', fd)
      .then(function (res) {
        var d = res.data || {};
        if (!res.ok || d.error) { fileHttpFail(c2, res); return; }
        if (c2.dead) return;
        if (d.uploaded) fileRef.uploaded = true;
        // Route through the normal result handler so a still-running
        // analysis keeps auto-polling instead of dead-ending on PENDING.
        handleFileLookup(res, c2, fileRef, newFilePoll());
      })
      .catch(function () {
        if (!c2.dead) {
          var m = 'Network error — the upload could not be completed. The file remains unverified.';
          printFail(c2, m, eb(m));
        }
      })
      .then(function () { fileRef.uploading = false; c2.busy = false; });
  }

  function startFileScan(file, hashPromise, ctx, uploadConsent) {
    if (ctx.busy || ctx.dead) return;
    if (!scanStart(ctx)) return;
    hashPromise
      .then(function (out) {
        return api('/api/scan/file', {
          sha256: out.hash,
          filename: file.name,
          size: file.size,
          sniffed: out.sniffed || null
        }).then(function (res) {
          return { out: out, res: res };
        });
      })
      .then(function (o) {
        if (ctx.dead) return;
        var fileRef = { file: file, hash: o.out.hash, hashPromise: hashPromise, sniffed: o.out.sniffed, uploadConsent: !!uploadConsent };
        handleFileLookup(o.res, ctx, fileRef, newFilePoll());
      })
      .catch(function () { if (!ctx.dead) printFail(ctx, 'Could not read or hash that file.'); })
      .then(function () { ctx.busy = false; });
  }

  /* ---- local file preview (never uploads, never executes) ---- */

  var pvUrl = null;
  var pvOverlay = null;
  var pvKeyHandler = null;

  function closePreview() {
    if (pvKeyHandler) { document.removeEventListener('keydown', pvKeyHandler); pvKeyHandler = null; }
    if (pvUrl) { try { URL.revokeObjectURL(pvUrl); } catch (e) {} pvUrl = null; }
    if (pvOverlay) { pvOverlay.remove(); pvOverlay = null; }
  }

  var DANGER_EXT = { exe: 1, dll: 1, scr: 1, bat: 1, cmd: 1, ps1: 1, vbs: 1, js: 1, jar: 1, msi: 1, com: 1, pif: 1, app: 1, elf: 1, out: 1, so: 1, dylib: 1, svg: 1, html: 1, htm: 1, sh: 1, php: 1, asp: 1, aspx: 1, jsp: 1 };
  var DANGER_SNIFF = { 'Windows executable (PE)': 1, 'ELF executable': 1, 'Microsoft Compound File (OLE)': 1, 'PostScript': 1, 'ZIP archive': 1, '7-Zip archive': 1 };
  var MEDIA_EXT = { mp3: 'audio', wav: 'audio', ogg: 'audio', oga: 'audio', m4a: 'audio', flac: 'audio', opus: 'audio', mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', avi: 'video', '3gp': 'video', mkv: 'video' };
  var TEXT_EXT = { txt: 1, md: 1, log: 1, csv: 1, json: 1, xml: 1, yaml: 1, yml: 1, ini: 1, cfg: 1, conf: 1, env: 1, gitignore: 1, license: 1, readme: 1 };

  function previewKind(file, sniffed) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (sniffed === 'PNG image' || sniffed === 'JPEG image' || sniffed === 'GIF image' || sniffed === 'WebP image') return 'image';
    if (sniffed === 'PDF document') return 'pdf';
    if (DANGER_SNIFF[sniffed] || DANGER_EXT[ext]) return 'blocked';
    if (MEDIA_EXT[ext]) return MEDIA_EXT[ext];
    return TEXT_EXT[ext] ? 'text' : 'maybe-text';
  }

  function pvBlocked(body, file) {
    body.innerHTML =
      '<div class="ts-pv-msg"><strong>Preview unavailable for this file type.</strong><br>' +
      'You can still inspect its file details and scan it for threats.' +
      (file && file.size > 32 * 1024 * 1024 ? '<br><br>This file is also larger than the 32 MB VirusTotal limit.' : '') +
      '</div>';
  }

  function pvText(body, file) {
    var slice = file.slice(0, 512 * 1024);
    slice.text().then(function (t) {
      var truncated = file.size > slice.size;
      body.innerHTML =
        '<pre class="ts-pv-text">' + esc(t) + '</pre>' +
        (truncated ? '<div class="ts-pv-msg" style="padding:10px 16px">Showing first 512 KB of ' + esc(fmtSize(file.size)) + '.</div>' : '');
    }).catch(function () {
      pvBlocked(body, file);
    });
  }

  function pvMedia(body, file, kind) {
    pvUrl = URL.createObjectURL(file);
    var el = document.createElement(kind === 'video' ? 'video' : 'audio');
    el.controls = true;
    el.preload = 'metadata';
    el.src = pvUrl;
    el.className = 'ts-pv-media';
    body.innerHTML = '';
    body.appendChild(el);
  }

  function openPreview() {
    var pf = pendingFile;
    if (!pf || !pf.file) return;
    closePreview();
    var file = pf.file;
    pvOverlay = document.createElement('div');
    pvOverlay.className = 'ts-pv-overlay';
    pvOverlay.innerHTML =
      '<div class="ts-pv" role="dialog" aria-modal="true" aria-label="File preview">' +
      '<div class="ts-pv-head"><span class="ts-pv-title">' + esc(file.name || 'file') + '</span>' +
      '<button class="ts-pv-x" type="button" aria-label="Close preview">✕</button></div>' +
      '<div class="ts-pv-body"><div class="ts-pv-msg">Loading preview…</div></div></div>';
    document.body.appendChild(pvOverlay);
    var body = pvOverlay.querySelector('.ts-pv-body');
    pvOverlay.querySelector('.ts-pv-x').onclick = closePreview;
    pvOverlay.addEventListener('click', function (e) { if (e.target === pvOverlay) closePreview(); });
    pvKeyHandler = function (e) { if (e.key === 'Escape') closePreview(); };
    document.addEventListener('keydown', pvKeyHandler);

    var kind = previewKind(file, pf.sniffed);
    if (kind === 'image' || kind === 'pdf') {
      pvUrl = URL.createObjectURL(file);
      if (kind === 'image') {
        var img = document.createElement('img');
        img.src = pvUrl;
        img.className = 'ts-pv-img';
        img.alt = file.name || 'preview';
        img.onerror = function () {
          if (pvOverlay) {
            body.innerHTML = '<div class="ts-pv-msg"><strong>This image could not be rendered.</strong><br>The file may be corrupted or use an unsupported encoding.</div>';
          }
        };
        body.innerHTML = '';
        body.appendChild(img);
      } else {
        var fr = document.createElement('iframe');
        fr.src = pvUrl;
        fr.className = 'ts-pv-frame';
        fr.title = 'PDF preview';
        body.innerHTML = '';
        body.appendChild(fr);
      }
    } else if (kind === 'audio' || kind === 'video') {
      pvMedia(body, file, kind);
    } else if (kind === 'blocked') {
      pvBlocked(body, file);
    } else if (kind === 'text') {
      pvText(body, file);
    } else {
      // Unknown signature — check whether the bytes are plain text.
      file.slice(0, 8192).arrayBuffer().then(function (buf) {
        if (pvOverlay && looksLikeText(buf)) pvText(body, file);
        else if (pvOverlay) pvBlocked(body, file);
      }).catch(function () { if (pvOverlay) pvBlocked(body, file); });
    }
  }

  function fileInfoError(msg) {
    var info = document.getElementById('flInfo');
    if (info) info.innerHTML = '<div class="ts-card" style="border-color:rgba(248,113,113,.4)"><p style="font-size:13px;color:#fca5a5">' + esc(msg) + '</p></div>';
  }

  var pendingFile = null;

  function renderFileInfo() {
    var pf = pendingFile;
    var info = document.getElementById('flInfo');
    if (!pf || !pf.hash || !info) return;
    var file = pf.file;
    var detected = pf.sniffed || 'Unknown — no recognised file signature';
    info.innerHTML =
      '<div class="ts-card"><div class="ts-label">Selected file</div>' +
      '<div style="margin-top:10px">' +
      '<div class="ts-prow" style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:#8C9095">Filename</span><span style="text-align:right;word-break:break-all">' + esc(file.name || 'unnamed') + '</span></div>' +
      '<div class="ts-prow" style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:#8C9095">Detected type</span><span style="text-align:right">' + esc(detected) + '</span></div>' +
      '<div class="ts-prow" style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:13px"><span style="color:#8C9095">Size</span><span>' + esc(fmtSize(file.size)) + '</span></div>' +
      '<div class="ts-prow" style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;font-size:11px"><span style="color:#8C9095">SHA-256</span><span style="font-family:ui-monospace,monospace;word-break:break-all;text-align:right">' + esc(pf.hash) + '</span></div>' +
      '</div>' +
      '<div class="ts-btnrow" style="margin-top:14px">' +
      '<button class="ts-btn ghost" type="button" id="flPv">PREVIEW FILE</button>' +
      '<button class="ts-btn" type="button" id="flGo">START SCAN</button>' +
      '</div></div>';
    info.querySelector('#flPv').onclick = openPreview;
    info.querySelector('#flGo').onclick = function () {
      if (pf.busy) return;
      // Disclose the possible VirusTotal upload and get explicit
      // acknowledgement BEFORE the scan starts — declining aborts here,
      // before any network request leaves the device.
      if (!fileUploadConsent(file)) {
        var old = info.querySelector('.ts-warn');
        if (old) old.remove();
        var w = document.createElement('div');
        w.className = 'ts-warn';
        w.textContent = 'Scan not started — VirusTotal upload was not confirmed. Nothing was sent anywhere; the file stays on this device.';
        info.insertBefore(w, info.firstChild);
        return;
      }
      pf.busy = true;
      this.disabled = true;
      this.textContent = 'SCANNING…';
      var o = document.getElementById('flO');
      var ctx = ctxOf(o, { label: 'LOOKSY · SCAN REPORT', value: clip(file.name || 'unnamed', 30) });
      startFileScan(file, pf.hashPromise, ctx, true);
    };
  }

  function bindF() {
    var f = document.getElementById('flF');
    if (!f) return;
    var o = document.getElementById('flO');
    if (o && !o.firstElementChild) ctxOf(o, IDLE_CONTENT.file);
    f.onchange = function () {
      var file = f.files && f.files[0];
      closePreview();
      pendingFile = null;
      var info = document.getElementById('flInfo');
      if (info) info.innerHTML = '';
      document.getElementById('flP').innerHTML = '';
      if (!file) return;
      var name = file.name || 'unnamed';
      if (file.size === 0) { fileInfoError('The file is empty.'); return; }
      if (file.size > FILE_MAX) { fileInfoError('File too large — VirusTotal accepts files up to 32 MB.'); return; }
      if (/[\\/]/.test(name) || name.length > 255) { fileInfoError('Invalid filename.'); return; }
      var infoEl = document.getElementById('flInfo');
      if (infoEl) infoEl.innerHTML = '<div class="ts-card"><p style="font-size:13px;color:#A3A7AA">Identifying ' + esc(name) + ' · ' + esc(fmtSize(file.size)) + ' — hashing…</p></div>';
      var hashPromise = file.arrayBuffer().then(function (buf) {
        var sniffed = sniffFile(buf);
        return sha256Hex(buf).then(function (h) { return { hash: h, sniffed: sniffed }; });
      });
      pendingFile = { file: file, hashPromise: hashPromise, sniffed: null, hash: null, busy: false };
      hashPromise.then(function (out) {
        if (pendingFile && pendingFile.file === file) {
          pendingFile.sniffed = out.sniffed;
          pendingFile.hash = out.hash;
          renderFileInfo();
        }
      }).catch(function () { fileInfoError('Could not read or hash that file.'); });
    };
  }

  /* ============================ TABS ============================ */

  var B = { url: [urlPanel, bindU], email: [emailPanel, bindE], file: [filePanel, bindF] };
  function show(t) {
    document.querySelectorAll('#tsTabs .ts-tab').forEach(function (b) {
      b.classList.toggle('on', b.dataset.t === t);
    });
    var b = B[t];
    if (!b) return;
    P.innerHTML = b[0]();
    b[1]();
  }
  document.querySelectorAll('#tsTabs .ts-tab').forEach(function (b) {
    b.onclick = function () {
      show(b.dataset.t);
    };
  });
  /* Intro tool cards jump straight to their scanner tab. */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-scan-goto]') : null;
    if (!t) return;
    var tab = document.querySelector('#tsTabs .ts-tab[data-t="' + t.getAttribute('data-scan-goto') + '"]');
    if (tab) { tab.click(); document.getElementById('tsTabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  show('url');
})();
