/* LOOKSY Emergency Response Centre — scenario list, response guide,
   timeline, evidence guidance, risk decision flow, plus the standalone
   Women's Safety resource hub. All state stays in this browser
   (localStorage); nothing is sent anywhere. */
(function () {
  var list = document.getElementById('egList');
  var det = document.getElementById('egDetail');
  var riskBox = document.getElementById('egRisk');
  var chan = document.getElementById('egChan');
  var wnav = document.getElementById('wsNav');
  var wbody = document.getElementById('wsBody');
  if (!list || !det || !riskBox || !chan) return;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* Only the risk-flow position is persisted — it is not checklist state. */
  var STORE_KEY = 'looksy-eg-state';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  function riskState(g) {
    if (!store[g.id] || typeof store[g.id] !== 'object') store[g.id] = {};
    var s = store[g.id];
    if (!g.risk[s.r]) s.r = 'start';
    return s;
  }

  var active = 0;

  function pad(n) { return String(n).padStart(2, '0'); }

  function stepsHTML(steps) {
    return steps.map(function (s, j) {
      return '<div class="eg-step"><div class="eg-num">' + pad(j + 1) + '</div><div><h4>' + esc(s.h) + '</h4><ul>' +
        s.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div></div>';
    }).join('');
  }

  function timelinePanel(g) {
    return '<section class="erc-panel"><div class="erc-panel__head"><span class="erc-panel__k">Response timeline</span></div>' +
      '<ol class="erc-tl">' + g.timeline.map(function (s) {
        return '<li><span class="erc-tl__when">' + esc(s.t) + '</span><span class="erc-tl__dot" aria-hidden="true"></span><span class="erc-tl__what">' + esc(s.d) + '</span></li>';
      }).join('') + '</ol></section>';
  }

  function evidencePanel(g) {
    return '<section class="erc-panel"><div class="erc-panel__head"><span class="erc-panel__k">Evidence to preserve</span></div>' +
      '<ul class="erc-plain">' + g.evidence.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></section>';
  }

  function riskHTML(g, st) {
    var node = g.risk[st.r] || g.risk.start;
    var inner;
    if (node.q) {
      inner = '<p class="erc-risk__q">' + esc(node.q) + '</p><div class="erc-risk__btns">' +
        '<button type="button" class="erc-yes" data-r="yes">YES</button>' +
        '<button type="button" class="erc-no" data-r="no">NO</button></div>';
    } else {
      inner = '<div class="erc-outcome erc-outcome--' + (/critical/i.test(node.t) ? 'high' : /high/i.test(node.t) ? 'mid' : 'low') + '">' +
        '<p class="erc-outcome__t">' + esc(node.t) + '</p><p class="erc-outcome__d">' + esc(node.d) + '</p></div>' +
        '<button type="button" class="erc-restart" data-r="restart">START OVER</button>';
    }
    return '<section class="erc-risk"><div class="erc-panel__head"><span class="erc-panel__k">Am I still at risk?</span><span class="erc-tag">Decision flow</span></div>' +
      '<div class="erc-risk__body" data-node="' + esc(st.r) + '">' + inner + '</div></section>';
  }

  function render(i) {
    active = i;
    var g = GUIDES[i];
    list.innerHTML = GUIDES.map(function (x, j) {
      return '<button class="' + (j === i ? 'on' : '') + '" data-i="' + j + '"><span><span class="tt">' + esc(x.title) + '</span><span class="ss">' + esc(x.summary) + '</span></span></button>';
    }).join('');

    var st = riskState(g);
    det.innerHTML =
      '<div class="eg-card erc-card"><header><div class="k">Incident response · ' + pad(i + 1) + ' / ' + pad(GUIDES.length) + '</div><h3>' + esc(g.title) + '</h3><p>' + esc(g.summary) + '</p></header>' +
      '<div class="erc-steps">' + stepsHTML(g.steps) + '</div>' +
      '<div class="erc-duo">' + timelinePanel(g) + evidencePanel(g) + '</div></div>';
    riskBox.innerHTML = riskHTML(g, st);
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var i = +b.dataset.i;
    if (GUIDES[i]) {
      render(i);
      /* The cinematic carousel only covers the first 7 scenarios — do not
         forward out-of-range indices to its goToIndex handler. */
      if (i < 7) window.dispatchEvent(new CustomEvent('looksy:scenario', { detail: i }));
    }
  });

  document.getElementById('egRail').addEventListener('click', function (e) {
    var rb = e.target.closest('[data-r]');
    if (!rb) return;
    var g = GUIDES[active];
    if (!g || !g.risk) return;
    var st = riskState(g);
    var key = rb.dataset.r;
    if (key === 'restart') st.r = 'start';
    else {
      var node = g.risk[st.r] || g.risk.start;
      st.r = node[key] || 'start';
    }
    riskBox.innerHTML = riskHTML(g, st);
    save();
  });

  window.addEventListener('looksy:scenario', function (e) {
    var i = e.detail;
    if (typeof i === 'number' && i !== active && GUIDES[i]) render(i);
  });

  function chanHTML(c) {
    return '<div><h4>' + esc(c.name) + '</h4><p>' + esc(c.detail) + '</p>' +
      (c.href ? '<a href="' + esc(c.href) + '"' + (c.href.indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '') + '>' + esc(c.cta || 'Open') + ' →</a>' : '<span class="erc-nohref">Contact directly</span>') + '</div>';
  }

  chan.innerHTML = CHANNELS.map(chanHTML).join('');

  /* Women's Safety resource hub — local navigation only, no data leaves
     the browser and no personal details are requested or stored. */
  var WS = window.WS_DATA || { sections: [], helplines: [], intro: '' };
  var wsActive = 0;

  function wsListHTML(items) {
    return '<ul class="erc-plain">' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  }

  function wsSectionHTML(s) {
    var h = '<div class="ws-head"><p class="ws-eyebrow">' + esc(s.eyebrow) + '</p><h3 class="ws-title">' + esc(s.title) + '</h3><p class="ws-sub">' + esc(s.sub) + '</p></div>';
    if (s.urgent) h += '<div class="ws-urgent" role="note"><strong>In immediate danger?</strong> ' + esc(s.urgent) + '</div>';
    if (s.helplines) {
      h += '<div class="ws-panel"><p class="erc-panel__k ws-panel__k">Verified helplines — India</p><div class="ws-fones">' +
        WS.helplines.map(function (f) {
          return '<div><span class="ws-fones__num">' + esc(f.num) + '</span><h4>' + esc(f.name) + '</h4><p>' + esc(f.detail) + '</p>' +
            (f.href ? '<a href="' + esc(f.href) + '">' + esc(f.cta || 'Call') + ' →</a>' : '') + '</div>';
        }).join('') + '</div></div>';
    }
    if (s.steps && s.steps.length) {
      h += '<div class="ws-panel ws-steps"><p class="erc-panel__k ws-panel__k">Prioritised steps</p>' + stepsHTML(s.steps) + '</div>';
    }
    (s.lists || []).forEach(function (l) {
      h += '<section class="ws-panel"><div class="erc-panel__head"><span class="erc-panel__k">' + esc(l.k) + '</span></div>' + wsListHTML(l.items) + '</section>';
    });
    if (s.links && s.links.length) {
      h += '<div class="ws-panel"><p class="erc-panel__k ws-panel__k">Support &amp; reporting</p><div class="eg-chan">' + s.links.map(chanHTML).join('') + '</div></div>';
    }
    return h;
  }

  function wsRender(i) {
    wsActive = i;
    var secs = WS.sections;
    if (wnav) {
      wnav.innerHTML = secs.map(function (s, j) {
        return '<button class="' + (j === i ? 'on' : '') + '" data-i="' + j + '" aria-pressed="' + (j === i) + '"><span class="tt">' + esc(s.nav) + '</span></button>';
      }).join('');
    }
    if (wbody) wbody.innerHTML = secs[i] ? wsSectionHTML(secs[i]) : '';
  }

  var wsIntro = document.getElementById('wsIntro');
  if (wsIntro) wsIntro.textContent = WS.intro;

  if (wnav) {
    wnav.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var i = +b.dataset.i;
      if (WS.sections[i]) wsRender(i);
    });
    wsRender(0);
  }

  /* Tab bar — Incidents / Women's Safety. Panels toggle in place; the URL
     hash (?tab= or #women-safety) keeps direct links working. */
  var egTabs = document.getElementById('egTabs');
  var panelInc = document.getElementById('panel-incidents');
  var panelSafe = document.getElementById('panel-safety');
  var tabBtns = egTabs ? egTabs.querySelectorAll('.eg-tab') : [];

  function showTab(which, updateHash) {
    var safety = which === 'safety';
    tabBtns.forEach(function (b) {
      var on = (b.dataset.tab === which);
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (panelInc) { panelInc.classList.toggle('on', !safety); panelInc.hidden = safety; }
    if (panelSafe) { panelSafe.classList.toggle('on', safety); panelSafe.hidden = !safety; }
    if (updateHash && window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', safety ? '#women-safety' : '#incidents'); } catch (e) {}
    }
  }

  if (egTabs && tabBtns.length && panelInc && panelSafe) {
    egTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.eg-tab');
      if (b && b.dataset.tab) showTab(b.dataset.tab, true);
    });
    var want = '';
    try {
      var q = new URLSearchParams(window.location ? window.location.search : '').get('tab');
      var h = (window.location && window.location.hash ? window.location.hash.replace('#', '') : '');
      want = q || h;
    } catch (e) {}
    if (want === 'safety' || want === 'women' || want === 'women-safety' || want === 'womens-safety') {
      showTab('safety', false);
      var wsId = '';
      try { wsId = new URLSearchParams(window.location ? window.location.search : '').get('ws') || ''; } catch (e) {}
      if (wsId) {
        var si = -1;
        for (var k = 0; k < WS.sections.length; k++) if (WS.sections[k].id === wsId) { si = k; break; }
        if (si >= 0) wsRender(si);
      }
      var bar = document.querySelector('.eg-tabsbar');
      if (bar && bar.scrollIntoView) bar.scrollIntoView();
    }
  }

  render(0);
})();
