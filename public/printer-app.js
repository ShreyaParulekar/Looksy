/* LOOKSY printer — vanilla port of references/printer component code.txt
   (the Framer "Copier" component). Same machine, textures, animation timing,
   dot-matrix display, sound/haptics and reduced-motion handling. Framer/React
   APIs removed; a small programmatic API (begin/finish/fail/replay) drives it
   from the Threat Scanner instead of the drag-and-drop free-play flow. */
(function () {
  'use strict';

  var W = 420, H = 640, TS = 3;

  var MACHINE_HTML =
    '<div class="cp-machine cp-ready cp-shut">' +
    '<div class="cp-tray"><div class="cp-well"></div><div class="cp-lip"></div></div>' +
    '<div class="cp-overhang"></div>' +
    '<div class="cp-front"><div class="cp-slot"></div></div>' +
    '<div class="cp-top cp-noise">' +
    '<div class="cp-recess" aria-hidden="true"><div class="cp-glass">' +
    '<canvas class="cp-scale"></canvas>' +
    '<div class="cp-carriage"><div class="cp-lamp"></div></div>' +
    '<div class="cp-slip"></div>' +
    '<canvas class="cp-dust"></canvas>' +
    '</div>' +
    '<div class="cp-beam"><div class="cp-beam-in">' +
    '<div class="cp-lit-wall"></div><canvas class="cp-lit-slip"></canvas><canvas class="cp-lit-dust"></canvas>' +
    '</div></div>' +
    '<div class="cp-reflect"></div>' +
    '</div>' +
    '<div class="cp-leak" style="top:174px"></div>' +
    '<div class="cp-leak" style="top:12px"></div>' +
    '<div class="cp-lid" aria-hidden="true">' +
    '<div class="cp-lid-face cp-lid-top cp-noise"><span class="cp-mark"></span><span class="cp-grip"></span></div>' +
    '<div class="cp-lid-face cp-lid-under"><div class="cp-pad"></div></div>' +
    '</div>' +
    '<span class="cp-hinge" style="left:84px"></span>' +
    '<span class="cp-hinge" style="right:84px"></span>' +
    '<div class="cp-panel">' +
    '<div class="cp-lcd" aria-hidden="true"><div class="cp-lcd-face"></div><canvas class="cp-matrix"></canvas><div class="cp-glare"></div></div>' +
    '<span class="cp-spacer"></span>' +
    '<span class="cp-micro" aria-hidden="true">SCAN</span>' +
    '<div class="cp-well-key"><span class="cp-ring" aria-hidden="true"></span><button class="cp-start cp-noise" aria-label="Start scan" type="button"></button></div>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<button class="cp-original" type="button"><span class="cp-shadow"></span><span class="cp-face"></span><span class="cp-back"></span></button>' +
    '<p class="cp-sr" aria-live="polite"></p>';

  var CSS = [
    '.cp-desk { position: absolute; left: 0; top: 0; width: ' + W + 'px; height: ' + H + 'px; transform-origin: 0 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }',
    '.cp-desk * { box-sizing: border-box; }',
    '.cp-noise::before { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background-image: var(--cp-grain); background-size: 128px 128px; mix-blend-mode: soft-light; opacity: var(--cp-grain-o, 0.3); }',

    '.cp-original { all: unset; position: absolute; left: 0; top: 0; width: 250px; height: 92px; z-index: 80; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; }',
    '.cp-original.cp-flying { transform-style: preserve-3d; }',
    '.cp-original .cp-face, .cp-original .cp-back { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }',
    '.cp-original .cp-back { transform: rotateY(180deg); }',
    '.cp-original canvas { display: block; }',
    '.cp-original .cp-shadow { position: absolute; inset: 0; transform: translateZ(-1px); box-shadow: var(--cp-ps); transition: box-shadow 0.25s; }',
    '.cp-original.cp-lifted { cursor: grabbing; }',
    '.cp-original.cp-lifted .cp-shadow { box-shadow: var(--cp-ps-lift); }',
    '.cp-original:focus-visible { outline: 2px solid var(--cp-a); outline-offset: 6px; }',
    '.cp-original.cp-inside { visibility: hidden; pointer-events: none; }',

    '.cp-machine { position: absolute; left: 0; top: 146px; width: ' + W + 'px; height: 404px; }',
    '.cp-tray { position: absolute; left: 38px; right: 38px; top: 226px; height: 168px; z-index: 0; border-radius: 6px 6px 22px 22px;',
    '  background: linear-gradient(180deg, color-mix(in srgb, var(--cp-t) 72%, black) 0%, color-mix(in srgb, var(--cp-t) 92%, black) 30%, var(--cp-t) 100%);',
    '  box-shadow: inset 0 -4px 0 color-mix(in srgb, var(--cp-t) 90%, black), inset 1px 0 0 rgba(255,255,255,0.05), inset -1px 0 0 rgba(255,255,255,0.05), 0 1px 1px var(--cp-s1), 0 8px 12px -4px var(--cp-s2), 0 34px 44px -22px var(--cp-s3); }',
    '.cp-well { position: absolute; left: 9px; right: 9px; top: 0; bottom: 15px; border-radius: 4px 4px 13px 13px;',
    '  background: linear-gradient(180deg, color-mix(in srgb, var(--cp-t) 80%, black), color-mix(in srgb, var(--cp-t) 96%, black) 45%, var(--cp-t));',
    '  box-shadow: inset 0 2px 6px var(--cp-wi1), inset 0 -1px 1px var(--cp-wi2), inset 2px 0 4px var(--cp-wi2), inset -2px 0 4px var(--cp-wi2); }',
    '.cp-lip { display: none; position: absolute; left: 0; right: 0; bottom: 0; height: 16px; border-radius: 0 0 22px 22px;',
    '  background: linear-gradient(180deg, color-mix(in srgb, var(--cp-t) 100%, white 8%) 0%, var(--cp-t) 30%, color-mix(in srgb, var(--cp-t) 72%, black) 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,0.09); }',

    '.cp-page { position: absolute; left: 70px; top: 236px; width: 280px; height: 108px; z-index: 1; cursor: grab; touch-action: none; }',
    '.cp-page canvas { display: block; }',
    '.cp-page::after { content: ""; position: absolute; inset: 0; z-index: -1; box-shadow: 0 0.5px 0.5px rgba(0,0,0,0.5), 0 2px 3px rgba(0,0,0,0.28), 0 6px 10px -4px rgba(0,0,0,0.3); transition: box-shadow 0.25s; }',
    '.cp-page.cp-held { z-index: 90; cursor: grabbing; }',
    '.cp-page.cp-held::after { box-shadow: var(--cp-ps-lift); }',
    '.cp-page.cp-out { z-index: 50; }',
    '.cp-page.cp-out::after { box-shadow: var(--cp-ps); }',
    '.cp-page:focus-visible { outline: 2px solid var(--cp-a); outline-offset: 4px; }',
    '.cp-overhang { position: absolute; left: 38px; right: 38px; top: 250px; height: 34px; z-index: 2; pointer-events: none;',
    '  background: linear-gradient(180deg, var(--cp-oh1) 0%, var(--cp-oh2) 30%, var(--cp-oh3) 65%, rgba(0,0,0,0) 100%); }',
    '.cp-front { position: absolute; left: 0; right: 0; top: 16px; height: 238px; z-index: 3; border-radius: 30px;',
    '  background: linear-gradient(180deg, color-mix(in srgb, var(--cp-b) 66%, black) 78%, color-mix(in srgb, var(--cp-b) 54%, black) 92%, color-mix(in srgb, var(--cp-b) 44%, black) 100%);',
    '  box-shadow: 0 1px 0.5px var(--cp-s1), 0 3px 4px var(--cp-s1), 0 16px 22px -8px var(--cp-s2), 0 44px 60px -26px var(--cp-s3); }',
    '.cp-slot { position: absolute; left: 66px; right: 66px; bottom: 6px; height: 6px; border-radius: 3px; background: #050506; box-shadow: inset 0 2px 2px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.07), 0 -1px 0 rgba(0,0,0,0.5); }',
    '.cp-top { position: absolute; left: 0; right: 0; top: 0; height: 238px; z-index: 4; border-radius: 30px; perspective: 1150px; perspective-origin: 50% 45%;',
    '  background: radial-gradient(110% 80% at 15% -10%, rgba(255,255,255,0.075), rgba(255,255,255,0) 55%), radial-gradient(80% 60% at 100% 100%, rgba(0,0,0,0.14), rgba(0,0,0,0) 70%),',
    '    linear-gradient(180deg, color-mix(in srgb, var(--cp-b) 100%, white 3%) 0%, var(--cp-b) 55%, color-mix(in srgb, var(--cp-b) 88%, black) 100%);',
    '  box-shadow: inset 0 1.5px 0 rgba(255,255,255,0.11), inset 0 -1.5px 0 rgba(255,255,255,0.05), inset 1px 0 0 rgba(255,255,255,0.03), inset -1px 0 0 rgba(255,255,255,0.03); }',

    '.cp-recess { position: absolute; left: 18px; right: 18px; top: 22px; height: 146px; border-radius: 15px; overflow: hidden; background: #121213;',
    '  box-shadow: inset 0 3px 4px rgba(0,0,0,0.75), inset 0 -1px 0 rgba(255,255,255,0.06), 0 1px 0 rgba(255,255,255,0.07), 0 -1px 0 rgba(0,0,0,0.35); }',
    '.cp-glass { position: absolute; inset: 5px; border-radius: 10px; overflow: hidden; background: radial-gradient(130% 120% at 40% 0%, #12171a 0%, #0a0c0d 55%, #060707 100%); box-shadow: inset 0 0 0 0.5px rgba(255,255,255,0.05); }',
    '.cp-scale { position: absolute; left: 0; top: 0; z-index: 2; pointer-events: none; }',
    '.cp-carriage { position: absolute; top: -10px; bottom: -10px; left: 0; width: 40px; z-index: 1; will-change: transform;',
    '  background: linear-gradient(90deg, rgba(20,22,23,0) 0%, rgba(26,29,31,0.95) 25%, #24282a 50%, rgba(26,29,31,0.95) 75%, rgba(20,22,23,0) 100%); }',
    '.cp-lamp { position: absolute; top: 0; bottom: 0; left: 18px; width: 4px; border-radius: 2px; background: linear-gradient(90deg, #2a2d2f, #3b3f41, #2a2d2f); transition: background 0.1s, box-shadow 0.18s; }',
    '.cp-scanning .cp-lamp { background: color-mix(in srgb, var(--cp-a) 10%, white);',
    '  box-shadow: 0 0 2px 1px color-mix(in srgb, var(--cp-a) 30%, white), 0 0 9px 3px color-mix(in srgb, var(--cp-a) 65%, transparent), 0 0 32px 12px color-mix(in srgb, var(--cp-a) 28%, transparent), 0 0 90px 40px color-mix(in srgb, var(--cp-a) 12%, transparent); }',
    '.cp-slip { position: absolute; left: 12px; top: 13px; z-index: 2; width: 250px; height: 92px; pointer-events: none; visibility: hidden; }',
    '.cp-slip canvas, .cp-lit-slip { display: block; }',
    '.cp-loaded .cp-slip { visibility: visible; }',
    '.cp-dust { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; }',
    '.cp-beam { position: absolute; top: 0; bottom: 0; left: 0; width: 170px; z-index: 4; overflow: hidden; pointer-events: none; opacity: 0; will-change: transform;',
    '  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 38%, #000 62%, transparent 100%); mask-image: linear-gradient(90deg, transparent 0%, #000 38%, #000 62%, transparent 100%); transition: opacity 0.16s; }',
    '.cp-scanning .cp-beam { opacity: 1; }',
    '.cp-beam-in { position: absolute; top: 0; left: 0; width: 384px; height: 146px; will-change: transform; }',
    '.cp-lit-slip { position: absolute; left: 17px; top: 18px; visibility: hidden; }',
    '.cp-loaded .cp-lit-slip { visibility: visible; }',
    '.cp-lit-dust { position: absolute; left: 5px; top: 5px; mix-blend-mode: screen; }',
    '.cp-lit-wall { position: absolute; inset: 0; border-radius: 15px; mix-blend-mode: screen; box-shadow: inset 0 0 0 5px color-mix(in srgb, var(--cp-a) 12%, transparent), inset 0 0 14px 4px color-mix(in srgb, var(--cp-a) 12%, transparent); }',
    '.cp-reflect { position: absolute; inset: 5px; z-index: 5; border-radius: 10px; pointer-events: none;',
    '  background: linear-gradient(104deg, rgba(255,255,255,0) 52%, rgba(255,255,255,0.055) 60%, rgba(255,255,255,0.02) 70%, rgba(255,255,255,0) 71%),',
    '    linear-gradient(104deg, rgba(255,255,255,0) 73.5%, rgba(255,255,255,0.03) 74.5%, rgba(255,255,255,0) 77%),',
    '    radial-gradient(60% 50% at 85% 10%, rgba(255,255,255,0.035), rgba(255,255,255,0) 70%);',
    '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), inset 1px 0 0 rgba(255,255,255,0.025); }',

    '.cp-lid { position: absolute; left: 11px; right: 11px; top: 13px; height: 162px; z-index: 6; transform-origin: 50% 0; transform-style: preserve-3d; transition: transform 0.62s cubic-bezier(.3,.75,.25,1); }',
    '.cp-open .cp-lid { transform: rotateX(104deg); }',
    '.cp-lid-face { position: absolute; inset: 0; border-radius: 19px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }',
    '.cp-lid-top { transition: filter 0.62s;',
    '  background: radial-gradient(110% 90% at 12% -10%, rgba(255,255,255,0.085), rgba(255,255,255,0) 55%), linear-gradient(180deg, color-mix(in srgb, var(--cp-b) 100%, white 5%) 0%, var(--cp-b) 60%, color-mix(in srgb, var(--cp-b) 92%, black) 100%);',
    '  box-shadow: 0 0 0 1px color-mix(in srgb, var(--cp-b) 25%, black), inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.2), 0 1.5px 0 0.5px rgba(255,255,255,0.03); }',
    '.cp-open .cp-lid-top { filter: brightness(0.6); }',
    '.cp-grip { position: absolute; left: 50%; bottom: -1px; width: 64px; height: 6px; margin-left: -32px; border-radius: 6px 6px 0 0; background: color-mix(in srgb, var(--cp-b) 40%, black); box-shadow: inset 0 1.5px 2px rgba(0,0,0,0.75), 0 -1px 0 rgba(255,255,255,0.05); }',
    '.cp-mark { position: absolute; left: 22px; bottom: 14px; font: 500 7.5px/1 var(--cp-vf); letter-spacing: 0.16em; color: var(--cp-eng); text-shadow: var(--cp-engs); white-space: pre; }',
    '.cp-lid-under { transform: rotateX(180deg); background: color-mix(in srgb, var(--cp-b) 92%, black); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.04); }',
    '.cp-lid-under::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(0deg, rgba(0,0,0,0.25), rgba(0,0,0,0) 60%); }',
    '.cp-pad { position: absolute; inset: 7px; border-radius: 13px; background-color: #dedcd6; background-image: var(--cp-foam); background-size: 120px 120px; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.12), inset 0 2px 6px rgba(0,0,0,0.12); }',
    '.cp-hinge { position: absolute; top: 8px; width: 44px; height: 6px; z-index: 7; border-radius: 3px; background: linear-gradient(180deg, color-mix(in srgb, var(--cp-b) 45%, black), color-mix(in srgb, var(--cp-b) 30%, black)); box-shadow: inset 0 1px 1.5px rgba(0,0,0,0.85), 0 1px 0 rgba(255,255,255,0.06); }',
    '.cp-leak { position: absolute; left: 0; width: 70px; height: 3px; z-index: 7; border-radius: 2px; opacity: 0; pointer-events: none; will-change: transform; transition: opacity 0.15s;',
    '  background: radial-gradient(50% 50% at 50% 50%, color-mix(in srgb, var(--cp-a) 55%, white), color-mix(in srgb, var(--cp-a) 0%, transparent) 100%); filter: blur(0.6px); }',
    '.cp-scanning.cp-shut .cp-leak { opacity: 1; }',

    '.cp-panel { position: absolute; left: 24px; right: 26px; top: 184px; height: 44px; display: flex; align-items: center; gap: 12px; }',
    '.cp-lcd { position: relative; width: 168px; height: 38px; border-radius: 9px; background: #0c0c0d; box-shadow: inset 0 1px 1.5px rgba(0,0,0,0.95), 0 1px 0 rgba(255,255,255,0.07), 0 -0.5px 0 rgba(0,0,0,0.4); }',
    '.cp-lcd-face { position: absolute; inset: 3px; border-radius: 6px; overflow: hidden; background: radial-gradient(120% 140% at 50% 120%, color-mix(in srgb, var(--cp-a) 9%, #070606) 0%, #0b0807 60%, #070606 100%); box-shadow: inset 0 1px 2px rgba(0,0,0,0.9), inset 0 0 0 0.5px rgba(255,255,255,0.04); }',
    '.cp-matrix { position: absolute; left: 3px; top: 3px; }',
    '.cp-glare { position: absolute; inset: 3px; border-radius: 6px; pointer-events: none; background: linear-gradient(172deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 46%, rgba(255,255,255,0) 47%); }',
    '.cp-spacer { flex: 1; }',
    '.cp-micro { font: 500 7.5px/1 var(--cp-vf); letter-spacing: 0.18em; color: var(--cp-eng); text-shadow: var(--cp-engs); margin-right: 2px; }',
    '.cp-well-key { position: relative; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; background: #0f0f10; box-shadow: inset 0 2px 3px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.07); }',
    '.cp-ring { position: absolute; inset: 1.5px; border-radius: 50%; pointer-events: none; transition: box-shadow 0.4s; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--cp-a) 18%, transparent); }',
    '.cp-ready .cp-ring { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--cp-a) 75%, transparent), 0 0 10px color-mix(in srgb, var(--cp-a) 18%, transparent), inset 0 0 6px color-mix(in srgb, var(--cp-a) 25%, transparent); }',
    '.cp-scanning .cp-ring { animation: cp-breathe 0.9s ease-in-out infinite; }',
    '.cp-flash .cp-ring { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--cp-a) 80%, white), 0 0 14px color-mix(in srgb, var(--cp-a) 40%, transparent), inset 0 0 8px color-mix(in srgb, var(--cp-a) 45%, transparent); }',
    '@keyframes cp-breathe { 50% { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--cp-a) 90%, transparent), 0 0 12px color-mix(in srgb, var(--cp-a) 30%, transparent), inset 0 0 7px color-mix(in srgb, var(--cp-a) 35%, transparent); } }',
    '.cp-start { all: unset; position: relative; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; -webkit-tap-highlight-color: transparent;',
    '  background: radial-gradient(60% 45% at 40% 18%, rgba(255,235,225,0.42), rgba(255,235,225,0) 70%), radial-gradient(120% 120% at 50% 85%, rgba(0,0,0,0.22), rgba(0,0,0,0) 55%),',
    '    radial-gradient(100% 100% at 50% 40%, color-mix(in srgb, var(--cp-a) 75%, white) 0%, var(--cp-a) 55%, color-mix(in srgb, var(--cp-a) 70%, black) 100%);',
    '  box-shadow: inset 0 1px 0.5px rgba(255,240,232,0.45), inset 0 -2.5px 4px rgba(60,15,4,0.35), 0 2px 1px rgba(0,0,0,0.55), 0 4px 7px rgba(0,0,0,0.35); transition: transform 0.07s, box-shadow 0.07s; }',
    '.cp-start::after { content: ""; position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; border-radius: 1.5px; transform: translate(-50%, -50%) rotate(45deg);',
    '  box-shadow: inset 0 0 0 1.3px color-mix(in srgb, var(--cp-a) 40%, black), 0 0.8px 0 rgba(255,225,210,0.35); }',
    '.cp-start.cp-down, .cp-start:active { transform: translateY(1.5px) scale(0.985); box-shadow: inset 0 1px 0.5px rgba(255,240,232,0.22), inset 0 -2px 3px rgba(0,0,0,0.25), 0 0.5px 0.5px rgba(0,0,0,0.6), 0 1px 2px rgba(0,0,0,0.3); }',
    '.cp-start:focus-visible { outline: 2px solid var(--cp-a); outline-offset: 7px; }',
    '.cp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }',
    '.cp-embed .cp-original { cursor: default; }',
    '.cp-embed .cp-start { cursor: default; }'
  ].join('\n');

  // ─── Colour helpers ──────────────────────────────────────────────────────

  function parseColor(input, fallback) {
    if (!input) return fallback;
    var s = String(input).trim();
    var v = s.match(/^var\([^,]+,\s*(.+)\)$/);
    if (v) s = v[1];
    var m = s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (m) return [+m[1], +m[2], +m[3]];
    var h = s.match(/^#([0-9a-f]{3,8})$/i);
    if (h) {
      var x = h[1];
      if (x.length < 6)
        x = x.split('').map(function (c) { return c + c; }).join('');
      return [
        parseInt(x.slice(0, 2), 16),
        parseInt(x.slice(2, 4), 16),
        parseInt(x.slice(4, 6), 16)
      ];
    }
    return fallback;
  }
  var mix = function (a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  var css = function (c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')';
  };
  var lum = function (c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  var WHITE = [255, 255, 255], BLACK = [0, 0, 0];

  // ─── Random + noise ──────────────────────────────────────────────────────

  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return c;
  }
  function sized(c, w, h) {
    c.style.width = w + 'px';
    c.style.height = h + 'px';
    return c;
  }
  function into(el, src, w, h) {
    el.width = src.width;
    el.height = src.height;
    sized(el, w, h);
    el.getContext('2d').drawImage(src, 0, 0);
  }
  function bleed(c, w, h, px) {
    px = px === undefined ? 2 : px;
    var o = cv(c.width + px * 2 * TS, c.height + px * 2 * TS);
    o.getContext('2d').drawImage(c, px * TS, px * TS);
    o.style.cssText = 'position:absolute;left:' + (-px) + 'px;top:' + (-px) + 'px;width:' + (w + px * 2) + 'px;height:' + (h + px * 2) + 'px;max-width:none';
    return o;
  }
  function valueNoise(w, h, cell, R) {
    var gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
    var g = new Float32Array(gw * gh);
    for (var i = 0; i < g.length; i++) g[i] = R();
    var out = new Float32Array(w * h);
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++) {
        var fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
        var tx = fx - ix, ty = fy - iy;
        var sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        var a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
        out[y * w + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
      }
    return out;
  }
  function formation(w, h, seed) {
    var R = rng(seed), Wd = w * TS, Hd = h * TS;
    var a = valueNoise(Wd, Hd, 26 * TS, R), b = valueNoise(Wd, Hd, 8 * TS, R), c = valueNoise(Wd, Hd, 2.5 * TS, R);
    var f = new Float32Array(Wd * Hd);
    for (var i = 0; i < f.length; i++) f[i] = a[i] * 0.45 + b[i] * 0.35 + c[i] * 0.2;
    return f;
  }
  var toothCache = {};
  function toothShade(Wd, Hd) {
    var key = Wd + 'x' + Hd;
    var hit = toothCache[key];
    if (hit) return hit;
    var R = rng(991), a = valueNoise(Wd, Hd, 1.3 * TS, R), b = valueNoise(Wd, Hd, 4.5 * TS, R);
    var hgt = new Float32Array(Wd * Hd), out = new Float32Array(Wd * Hd);
    for (var i = 0; i < hgt.length; i++) hgt[i] = a[i] * 0.62 + b[i] * 0.38;
    for (var y = 0, p = 0; y < Hd; y++)
      for (var x = 0; x < Wd; x++, p++) {
        var dx = hgt[p + (x < Wd - 1 ? 1 : 0)] - hgt[p - (x > 0 ? 1 : 0)];
        var dy = hgt[p + (y < Hd - 1 ? Wd : 0)] - hgt[p - (y > 0 ? Wd : 0)];
        out[p] = -(dx * 0.6 + dy * 0.8) * 70;
      }
    toothCache[key] = out;
    return out;
  }
  function paperCanvas(w, h, rgb, form, amt, seed, fibre, relief) {
    fibre = fibre === undefined ? true : fibre;
    relief = relief === undefined ? 1 : relief;
    var R = rng(seed), Wd = w * TS, Hd = h * TS, c = cv(Wd, Hd), g = c.getContext('2d');
    var id = g.createImageData(Wd, Hd), d = id.data;
    var shade = toothShade(Wd, Hd);
    for (var y = 0, i = 0, p = 0; y < Hd; y++)
      for (var x = 0; x < Wd; x++, p++, i += 4) {
        var n = (form[p] - 0.5) * amt + shade[p] * relief + (R() - 0.5) * 6;
        d[i] = rgb[0] + n; d[i + 1] = rgb[1] + n; d[i + 2] = rgb[2] + n * 0.95; d[i + 3] = 255;
      }
    g.putImageData(id, 0, 0);
    if (fibre) {
      g.lineCap = 'round';
      for (var k = 0; k < (w * h) / 60; k++) {
        var fx = R() * Wd, fy = R() * Hd, len = (1.5 + R() * 5) * TS, an = R() * 6.28, bend = (R() - 0.5) * len * 0.6;
        var ex = fx + Math.cos(an) * len, ey = fy + Math.sin(an) * len;
        g.strokeStyle = R() < 0.6 ? 'rgba(90,82,66,' + (0.025 + R() * 0.045) + ')' : 'rgba(255,255,252,' + (0.1 + R() * 0.14) + ')';
        g.lineWidth = (0.2 + R() * 0.35) * TS;
        g.beginPath();
        g.moveTo(fx, fy);
        g.quadraticCurveTo((fx + ex) / 2 - Math.sin(an) * bend, (fy + ey) / 2 + Math.cos(an) * bend, ex, ey);
        g.stroke();
      }
    }
    return c;
  }
  function noiseURL(size, amp, seed) {
    var R = rng(seed), c = cv(size, size), g = c.getContext('2d'), id = g.createImageData(size, size);
    for (var i = 0; i < id.data.length; i += 4) {
      var v = 128 + (R() - 0.5) * amp;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    return c.toDataURL();
  }
  function foamURL() {
    var R = rng(8), s = 240, c = cv(s, s), g = c.getContext('2d');
    g.fillStyle = '#dedcd6';
    g.fillRect(0, 0, s, s);
    for (var i = 0; i < 2600; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,' + (0.03 + R() * 0.05) + ')' : 'rgba(255,255,255,' + (0.15 + R() * 0.2) + ')';
      g.beginPath();
      g.arc(R() * s, R() * s, 0.4 + R() * 1.4, 0, 7);
      g.fill();
    }
    return c.toDataURL();
  }

  // ─── Dot matrix font (5×7) ────────────────────────────────────────────────

  var FONT = {
    A: '01110 10001 10001 11111 10001 10001 10001',
    B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11110 10001 10001 10001 10001 10001 11110',
    E: '11111 10000 10000 11110 10000 10000 11111',
    F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111',
    H: '10001 10001 10001 11111 10001 10001 10001',
    I: '01110 00100 00100 00100 00100 00100 01110',
    K: '10001 10010 10100 11000 10100 10010 10001',
    L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001',
    N: '10001 10001 11001 10101 10011 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000',
    R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110',
    T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110',
    W: '10001 10001 10001 10101 10101 10101 01010',
    Y: '10001 10001 01010 00100 00100 00100 00100',
    '✓': '00000 00001 00001 00010 10100 01000 00000',
    ' ': '00000 00000 00000 00000 00000 00000 00000'
  };
  var MX = { cols: 63, rows: 7, pitch: 2.5, w: 162, h: 32 };
  function matrixColumns(text) {
    var cols = [];
    for (var ci = 0; ci < text.length; ci++) {
      var ch = text[ci];
      var g = (FONT[ch] || FONT[' ']).split(' ');
      for (var x = 0; x < 5; x++) {
        var col = [];
        for (var r = 0; r < 7; r++) col.push(g[r][x] === '1');
        cols.push(col);
      }
      cols.push([false, false, false, false, false, false, false]);
    }
    return cols;
  }

  var SW = 250, SH = 92, PW = 280, PH = 108, OX = 15, OY = 8, GW = 374, GH = 136;

  function tracked(g, text, x, y, track) {
    var cx = x;
    for (var i = 0; i < text.length; i++) {
      g.fillText(text[i], cx, y);
      cx += g.measureText(text[i]).width + track;
    }
  }

  // ─── Mount ───────────────────────────────────────────────────────────────

  function mount(desk, o) {
    function q(s) { return desk.querySelector(s); }
    var machine = q('.cp-machine'),
      carriage = q('.cp-carriage'),
      beam = q('.cp-beam'),
      beamIn = q('.cp-beam-in'),
      orig = q('.cp-original');
    var startBtn = q('.cp-start'),
      live = q('.cp-sr'),
      matrix = q('.cp-matrix');
    var timers = {};
    var timerId = 0;
    function later(f, ms) {
      var id = ++timerId;
      timers[id] = setTimeout(function () {
        delete timers[id];
        f();
      }, ms);
      return id;
    }
    function clearTimer(id) { clearTimeout(id); delete timers[id]; }
    var cleanups = [];
    function on(el, ev, fn) {
      el.addEventListener(ev, fn);
      cleanups.push(function () { el.removeEventListener(ev, fn); });
    }
    function reduce() { return o.reduced(); }
    var MY = 146;
    var REST = { x: 85, y: 22, r: -1.6 };
    var GLASS_SPOT = { x: 35, y: MY + 40 };
    var VF = function (size) { return o.valueFont.style + ' ' + o.valueFont.weight + ' ' + size + 'px ' + o.valueFont.family; };
    var W100 = (function () {
      var g = cv(1, 1).getContext('2d');
      g.font = VF(100);
      return g.measureText(o.value || ' ').width || 1;
    })();
    var FS = Math.max(12, Math.min(19, ((SW - 40) * 100) / W100));
    var HS = Math.min(1, (SW - 40) / ((W100 * FS) / 100));
    var accentHi = mix(o.accent, WHITE, 0.3);
    var litPaper = mix(o.accent, WHITE, 0.86);
    var litDust = mix(o.accent, WHITE, 0.62);
    var labelInk = mix(o.ink, o.paper, 0.55);

    function fitText() {
      var g = cv(1, 1).getContext('2d');
      g.font = VF(100);
      var w100 = g.measureText(o.value || ' ').width || 1;
      FS = Math.max(12, Math.min(19, ((SW - 40) * 100) / w100));
      HS = Math.min(1, (SW - 40) / ((w100 * FS) / 100));
    }

    function slipText(g, s) {
      var R = rng(11);
      g.save();
      g.textBaseline = 'alphabetic';
      g.globalAlpha = s.alpha;
      g.fillStyle = s.label;
      g.font = o.labelFont.style + ' ' + o.labelFont.weight + ' 9.4px ' + o.labelFont.family;
      tracked(g, String(o.label).toUpperCase(), 18, 27, 1.3);
      g.font = VF(FS);
      var chars = Array.prototype.slice.call(String(o.value));
      var xs = chars.map(function (_, i) {
        return g.measureText(chars.slice(0, i).join('')).width;
      });
      g.translate(18, 0);
      g.scale(HS, 1);
      chars.forEach(function (ch, i) {
        var dx = (R() - 0.5) * 0.35, dy = (R() - 0.5) * 0.4, p = 0.86 + R() * 0.14;
        g.globalAlpha = s.alpha * p;
        g.fillStyle = s.ink;
        g.fillText(ch, xs[i] + dx, 62 + dy);
        if (s.spread) {
          g.globalAlpha = s.alpha * 0.35;
          g.fillText(ch, xs[i] + dx + 0.35, 62 + dy + 0.2);
        }
      });
      g.restore();
    }
    function mirroredText(blur, alpha) {
      var c = cv(SW * TS, SH * TS), g = c.getContext('2d');
      g.filter = blur ? 'blur(' + blur * TS + 'px)' : 'none';
      g.setTransform(-TS, 0, 0, TS, SW * TS, 0);
      slipText(g, { label: '#000', ink: '#000', alpha: alpha });
      return c;
    }
    function edges(g) {
      function e(x0, y0, x1, y1, k) {
        var gg = g.createLinearGradient(x0, y0, x1, y1);
        gg.addColorStop(0, 'rgba(30,30,30,' + k + ')');
        gg.addColorStop(1, 'rgba(30,30,30,0)');
        g.fillStyle = gg;
        g.fillRect(0, 0, SW, SH);
      }
      e(SW, 0, SW - 7, 0, 0.12);
      e(0, SH, 0, SH - 6, 0.14);
      e(0, 0, 5, 0, 0.06);
    }
    function makeFront(form) {
      var c = paperCanvas(SW, SH, o.paper, form, 14, 4, true, 0.6), g = c.getContext('2d');
      var t = cv(c.width, c.height), tg = t.getContext('2d');
      tg.scale(TS, TS);
      slipText(tg, { label: css(labelInk), ink: css(o.ink), alpha: 1 });
      var m = cv(c.width, c.height), mg = m.getContext('2d'), id = mg.createImageData(m.width, m.height), R = rng(9);
      for (var i = 0; i < id.data.length; i += 4) id.data[i + 3] = (0.8 + R() * 0.2) * 255;
      mg.putImageData(id, 0, 0);
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.globalCompositeOperation = 'destination-in';
      tg.drawImage(m, 0, 0);
      g.drawImage(t, 0, 0);
      g.scale(TS, TS);
      var lg = g.createLinearGradient(0, 0, SW, SH);
      lg.addColorStop(0, 'rgba(255,255,255,0.08)');
      lg.addColorStop(1, 'rgba(0,0,0,0.05)');
      g.fillStyle = lg;
      g.fillRect(0, 0, SW, SH);
      return c;
    }
    function makeBack(form) {
      var c = paperCanvas(SW, SH, mix(o.paper, BLACK, 0.075), form, 14, 5, true, 0.6), g = c.getContext('2d');
      g.drawImage(mirroredText(0.6, 0.035), 0, 0);
      g.scale(TS, TS);
      var lg = g.createLinearGradient(0, 0, SW, SH);
      lg.addColorStop(0, 'rgba(255,255,255,0.10)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0)');
      lg.addColorStop(1, 'rgba(0,0,0,0.10)');
      g.fillStyle = lg;
      g.fillRect(0, 0, SW, SH);
      edges(g);
      return c;
    }
    function makeLit(form) {
      var c = paperCanvas(SW, SH, litPaper, form, 46, 6, false, 0.3), g = c.getContext('2d');
      g.globalCompositeOperation = 'multiply';
      g.drawImage(mirroredText(0.55, 0.62), 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.5;
      g.drawImage(mirroredText(0, 0.25), 0, 0);
      return c;
    }
    var baseSheet = null, toner = null;
    function copyBase() {
      if (!baseSheet)
        baseSheet = paperCanvas(PW, PH, mix(o.paper, [242, 242, 238], 0.6), formation(PW, PH, 301), 10, 401, false, 0.7);
      return baseSheet;
    }
    function tonerField() {
      if (toner) return toner;
      var R = rng(555), Wd = PW * TS, Hd = PH * TS;
      var f = cv(Wd, Hd), fg = f.getContext('2d'), fid = fg.createImageData(Wd, Hd), d = fid.data;
      var mott = valueNoise(Wd, Hd, 9 * TS, R), band = R() * 6.28;
      for (var y = 0; y < Hd; y++) {
        var row = 0.8 + 0.05 * Math.sin(y / TS / 6 + band);
        for (var x = 0; x < Wd; x++) {
          if (x >= OX * TS && x < (OX + SW) * TS && y >= OY * TS && y < (OY + SH) * TS) continue;
          var i = (y * Wd + x) * 4;
          var a = row + (mott[y * Wd + x] - 0.5) * 0.18 + (R() - 0.5) * 0.3;
          d[i] = 22; d[i + 1] = 22; d[i + 2] = 24;
          d[i + 3] = Math.max(0, Math.min(1, a)) * 255;
        }
      }
      fg.putImageData(fid, 0, 0);
      return (toner = f);
    }
    function makeCopy(n, lidOpen) {
      var R = rng(1000 + n * 17), Wd = PW * TS, Hd = PH * TS;
      var c = cv(Wd, Hd), g = c.getContext('2d');
      g.drawImage(copyBase(), 0, 0);
      if (lidOpen) {
        g.save();
        g.translate(n % 2 ? Wd : 0, n % 3 === 0 ? Hd : 0);
        g.scale(n % 2 ? -1 : 1, n % 3 === 0 ? -1 : 1);
        g.drawImage(tonerField(), 0, 0);
        g.restore();
      }
      g.save();
      g.scale(TS, TS);
      g.strokeStyle = lidOpen ? 'rgba(35,35,37,0.4)' : 'rgba(60,60,62,0.22)';
      g.lineWidth = lidOpen ? 0.7 : 0.5;
      g.strokeRect(OX + 0.35, OY + 0.35, SW - 0.7, SH - 0.7);
      if (!lidOpen) {
        g.fillStyle = 'rgba(60,60,62,0.10)';
        g.fillRect(OX + SW - 1, OY + 2, 1.4, SH);
        g.fillRect(OX + 2, OY + SH - 0.6, SW, 1.2);
      }
      var sh = g.createLinearGradient(OX, OY, OX + SW, OY);
      sh.addColorStop(0, 'rgba(0,0,0,0.06)');
      sh.addColorStop(0.25, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(0,0,0,0.04)');
      g.fillStyle = sh;
      g.fillRect(OX, OY, SW, SH);
      g.restore();
      var t = cv(SW * TS, SH * TS), tg = t.getContext('2d');
      tg.scale(TS, TS);
      slipText(tg, { label: '#1d1d1f', ink: '#121214', alpha: 1, spread: true });
      var m = cv(t.width, t.height), mg = m.getContext('2d'), mid = mg.createImageData(m.width, m.height);
      for (var i = 0; i < mid.data.length; i += 4)
        mid.data[i + 3] = (R() < 0.05 ? 0.5 : 0.88 + R() * 0.12) * 255;
      mg.putImageData(mid, 0, 0);
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.globalCompositeOperation = 'destination-in';
      tg.drawImage(m, 0, 0);
      g.save();
      g.translate(OX * TS, OY * TS);
      g.rotate((R() - 0.5) * 0.004);
      g.drawImage(t, 0, 0);
      g.restore();
      g.save();
      g.scale(TS, TS);
      for (var j = 0; j < (lidOpen ? 46 : 26); j++) {
        var near = R() < 0.6;
        var x = near ? OX + 16 + R() * 215 : R() * PW;
        var y = near ? OY + 44 + R() * 26 : R() * PH;
        g.fillStyle = 'rgba(18,18,20,' + (0.2 + R() * 0.5) + ')';
        g.beginPath();
        g.arc(x, y, 0.2 + R() * (near ? 0.3 : 0.5), 0, 7);
        g.fill();
      }
      if (R() < 0.6) {
        var sx = OX + 20 + R() * (SW - 40);
        g.fillStyle = 'rgba(30,30,32,' + (0.06 + R() * 0.07) + ')';
        g.fillRect(sx, 0, 0.6, PH);
      }
      var wv = g.createLinearGradient(0, 0, PW, 0), ph = R();
      for (var k2 = 0; k2 <= 6; k2++)
        wv.addColorStop(k2 / 6, 'rgba(' + (k2 % 2 ? '255,255,255' : '0,0,0') + ',' + (0.025 + 0.02 * Math.sin(k2 + ph * 6)) + ')');
      g.fillStyle = wv;
      g.fillRect(0, 0, PW, PH);
      g.restore();
      return c;
    }
    function makeDust(lit) {
      var R = rng(77), c = cv(GW * TS, GH * TS), g = c.getContext('2d');
      g.scale(TS, TS);
      for (var i = 0; i < 70; i++) {
        var x = R() * GW, y = R() * GH, r = 0.25 + R() * R() * 0.9;
        g.fillStyle = lit ? css(litDust, 0.35 + R() * 0.6) : 'rgba(255,255,255,' + (0.04 + R() * 0.07) + ')';
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      for (var j = 0; j < 5; j++) {
        var x2 = R() * GW, y2 = R() * GH, a = R() * 6.28, l = 3 + R() * 7;
        g.strokeStyle = lit ? css(litDust, 0.45) : 'rgba(255,255,255,0.05)';
        g.lineWidth = 0.35;
        g.beginPath();
        g.moveTo(x2, y2);
        g.quadraticCurveTo(x2 + Math.cos(a) * l * 0.5 + 1.5, y2 + Math.sin(a) * l * 0.5, x2 + Math.cos(a) * l, y2 + Math.sin(a) * l);
        g.stroke();
      }
      g.save();
      g.translate(300, 96);
      g.rotate(-0.5);
      g.lineWidth = 0.5;
      for (var k = 0; k < 11; k++) {
        g.strokeStyle = lit ? css(litDust, 0.16 - k * 0.01) : 'rgba(255,255,255,' + (0.028 - k * 0.002) + ')';
        g.beginPath();
        g.ellipse(0, 0, 2 + k * 1.2, 3 + k * 1.55, 0, 0.2, Math.PI * 1.85);
        g.stroke();
      }
      g.restore();
      return c;
    }
    function drawScale() {
      var s = q('.cp-scale');
      s.width = GW * TS;
      s.height = GH * TS;
      sized(s, GW, GH);
      var g = s.getContext('2d');
      g.scale(TS, TS);
      var tick = css(accentHi, 0.3), major = css(accentHi, 0.42);
      for (var x = 6, i = 1; x < GW - 4; x += 6, i++) {
        g.fillStyle = i % 5 === 0 ? major : tick;
        g.fillRect(x, 0, 0.55, i % 5 === 0 ? 5 : 2.5);
      }
      for (var y = 6, j = 1; y < GH - 4; y += 6, j++) {
        g.fillStyle = j % 5 === 0 ? major : tick;
        g.fillRect(0, y, j % 5 === 0 ? 5 : 2.5, 0.55);
      }
      g.font = '600 5px "Geist", "Inter", sans-serif';
      g.fillStyle = css(accentHi, 0.38);
      g.fillText('SCAN', 246, 10);
      g.fillText('A5', 330, 10);
      g.save();
      g.translate(10, 112);
      g.rotate(-Math.PI / 2);
      g.fillText('A6', 0, 0);
      g.restore();
    }

    // ── dot matrix display ──
    matrix.width = MX.w * TS;
    matrix.height = MX.h * TS;
    sized(matrix, MX.w, MX.h);
    var msg = { cols: [], scroll: false, t0: 0, blink: false };
    var mxRaf = 0, onScreen = true;
    function show(text, opt) {
      opt = opt || {};
      var cols = matrixColumns(String(text).toUpperCase().replace(/[^A-Z✓ ]/g, ''));
      msg = { cols: cols, scroll: cols.length > MX.cols, t0: performance.now(), blink: !!opt.blink && !reduce() };
      if (!mxRaf) mxRaf = requestAnimationFrame(drawMatrix);
    }
    function drawMatrix(now) {
      var g = matrix.getContext('2d');
      g.setTransform(TS, 0, 0, TS, 0, 0);
      g.clearRect(0, 0, MX.w, MX.h);
      var oy = (MX.h - MX.rows * MX.pitch) / 2 + 0.3, ox = (MX.w - MX.cols * MX.pitch) / 2 + 0.3, d = MX.pitch - 0.55;
      var cols = msg.cols;
      var start = 0;
      if (msg.scroll) start = (Math.floor((now - msg.t0) / 70) % (cols.length + 14)) - 4;
      else start = -Math.floor((MX.cols - cols.length) / 2);
      var lit = !msg.blink || Math.floor((now - msg.t0) / 420) % 2 === 0;
      for (var x = 0; x < MX.cols; x++) {
        var col = cols[x + start];
        for (var y = 0; y < MX.rows; y++) {
          var onDot = lit && col && col[y];
          if (onDot) {
            g.shadowColor = css(o.accent, 0.6);
            g.shadowBlur = 1.6 * TS;
            g.fillStyle = css(accentHi);
          } else {
            g.shadowBlur = 0;
            g.fillStyle = css(accentHi, 0.055);
          }
          g.beginPath();
          g.arc(ox + x * MX.pitch + d / 2, oy + y * MX.pitch + d / 2, d * 0.46, 0, 7);
          g.fill();
        }
      }
      mxRaf = onScreen && ((msg.scroll && !reduce()) || msg.blink) ? requestAnimationFrame(drawMatrix) : 0;
    }

    // ── sound and haptics ──
    var actx = null, nbuf = null;
    function audio() {
      if (!o.sound()) return null;
      try {
        if (!actx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          actx = new AC();
          nbuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
          var d = nbuf.getChannelData(0);
          for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (actx.state === 'suspended') actx.resume();
        return actx;
      } catch (e) { return null; }
    }
    function noise(opts) {
      opts = opts || {};
      var a = audio();
      if (!a || !nbuf) return;
      var type = opts.type || 'bandpass', f = opts.f || 1000, f2 = opts.f2 || 0, Q = opts.q || 1,
        gain = opts.gain === undefined ? 0.05 : opts.gain, attack = opts.attack === undefined ? 0.005 : opts.attack,
        hold = opts.hold || 0, dur = opts.dur === undefined ? 0.05 : opts.dur, delay = opts.delay || 0;
      var t = a.currentTime + delay, src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      src.buffer = nbuf;
      fl.type = type;
      fl.frequency.setValueAtTime(f, t);
      if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + attack + hold + dur);
      fl.Q.value = Q;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.setValueAtTime(gain, t + attack + hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + dur);
      src.connect(fl); fl.connect(g); g.connect(a.destination);
      src.start(t, Math.random());
      src.stop(t + attack + hold + dur + 0.05);
    }
    function tone(f, dur, gain, delay) {
      delay = delay || 0;
      var a = audio();
      if (!a) return;
      var t = a.currentTime + delay, osc = a.createOscillator(), g = a.createGain();
      osc.type = 'square';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(a.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    function hum(dur) {
      var a = audio();
      if (!a) return;
      var t = a.currentTime, osc = a.createOscillator(), fl = a.createBiquadFilter(), g = a.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(46, t);
      osc.frequency.linearRampToValueAtTime(60, t + 0.25);
      osc.frequency.setValueAtTime(60, t + dur - 0.2);
      osc.frequency.linearRampToValueAtTime(42, t + dur);
      fl.type = 'lowpass';
      fl.frequency.value = 240;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.15);
      g.gain.setValueAtTime(0.05, t + dur - 0.2);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      osc.connect(fl); fl.connect(g); g.connect(a.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
    function buzz(ms) {
      if (!o.haptics()) return;
      try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
    }
    var sfx = {
      key: function () {
        noise({ type: 'lowpass', f: 800, gain: 0.09, dur: 0.05 });
        noise({ f: 3000, q: 1.5, gain: 0.025, dur: 0.02 });
        buzz(8);
      },
      scan: function (d) {
        hum(d);
        noise({ f: 650, q: 0.7, gain: 0.016, attack: 0.15, hold: d - 0.35, dur: 0.2 });
        noise({ type: 'lowpass', f: 480, gain: 0.07, dur: 0.06, delay: d - 0.05 });
      },
      feed: function () {
        noise({ f: 1700, f2: 4000, q: 0.6, gain: 0.04, attack: 0.04, hold: 0.25, dur: 0.18 });
        noise({ type: 'lowpass', f: 1100, gain: 0.05, dur: 0.06, delay: 0.55 });
      },
      lidUp: function () {
        noise({ type: 'lowpass', f: 600, gain: 0.05, dur: 0.05 });
        noise({ f: 900, f2: 500, q: 0.6, gain: 0.015, attack: 0.1, dur: 0.3 });
      },
      lidDown: function () {
        noise({ f: 600, f2: 1400, q: 0.6, gain: 0.012, attack: 0.15, dur: 0.15 });
        noise({ type: 'lowpass', f: 380, gain: 0.12, dur: 0.09, delay: 0.42 });
        later(function () { buzz(12); }, 420);
      },
      paper: function () { noise({ f: 2600, q: 0.8, gain: 0.025, dur: 0.08 }); },
      settle: function () {
        noise({ f: 1900, f2: 900, q: 0.7, gain: 0.03, attack: 0.02, dur: 0.16 });
        buzz(6);
      },
      copied: function () {
        tone(1568, 0.09, 0.035);
        tone(2093, 0.14, 0.03, 0.09);
        buzz(14);
      }
    };

    // ── lid and lamp ──
    var lidOpen = false, loaded = false, busy = false, made = 0;
    var phase = 'idle'; // idle | load | scan | await | eject | done
    var pending = null, sweepTimer = 0;
    function setLid(open, quiet) {
      if (open === lidOpen) return;
      lidOpen = open;
      machine.classList.toggle('cp-open', open);
      machine.classList.toggle('cp-shut', !open);
      if (!quiet) open ? sfx.lidUp() : sfx.lidDown();
    }
    var LAMP0 = 5, LAMP1 = 5 + GW + 20;
    var leaks = Array.prototype.slice.call(desk.querySelectorAll('.cp-leak'));
    function sweep(from, to, duration, easing) {
      var op = { duration: duration, easing: easing, fill: 'forwards' };
      var k = function (x) { return 'translateX(' + x + 'px)'; };
      carriage.animate([{ transform: k(from - 25) }, { transform: k(to - 25) }], op);
      beam.animate([{ transform: k(from - 85) }, { transform: k(to - 85) }], op);
      beamIn.animate([{ transform: k(85 - from) }, { transform: k(85 - to) }], op);
      for (var i = 0; i < leaks.length; i++)
        leaks[i].animate([{ transform: k(18 + from - 35) }, { transform: k(18 + to - 35) }], op);
    }

    // ── content (mutable: setContent repaints the slip textures) ──
    var form = formation(SW, SH, 21);
    function paintSheet() {
      drain();
      var face = q('.cp-face');
      face.innerHTML = '';
      face.appendChild(bleed(makeFront(form), SW, SH));
      var back = makeBack(form);
      var bk = q('.cp-back');
      bk.innerHTML = '';
      bk.appendChild(bleed(back, SW, SH));
      var sl = q('.cp-slip');
      sl.innerHTML = '';
      sl.appendChild(sized(back, SW, SH));
      into(q('.cp-lit-slip'), makeLit(form), SW, SH);
    }
    function setContent(c) {
      if (!c) return;
      if (c.label !== undefined) o.label = c.label;
      if (c.value !== undefined) o.value = c.value;
      if (c.mark !== undefined) {
        o.mark = c.mark;
        var mk = q('.cp-mark');
        if (mk) mk.textContent = o.mark;
      }
      fitText();
      // Ejected copies always draw slipText() live from o.*, so only the idle
      // sheets on the desk/glass need repainting — and only before a scan starts.
      if (phase === 'idle') paintSheet();
    }

    // ── load: feed the original slip onto the glass ──
    function place(x, y, r, extra) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + r + 'deg) ' + (extra || ''); }
    function deskScale() { var r = desk.getBoundingClientRect(); return r.width / W || 1; }
    function overGlass(x, y) {
      var cx = x + SW / 2, cy = y + SH / 2;
      return cx > 18 && cx < 402 && cy > MY + 10 && cy < MY + 190;
    }
    orig.setAttribute('aria-label', 'Scan input loaded');

    function load(x, y, r, s) {
      s = s === undefined ? 1 : s;
      drain();
      busy = true;
      phase = 'load';
      audio();
      setLid(true);
      orig.classList.add('cp-lifted', 'cp-flying');
      show('SCANNING');
      var T = reduce() ? 1 : 820, delay = reduce() ? 0 : 160;
      var mx = (x + GLASS_SPOT.x) / 2, my = Math.min(y, GLASS_SPOT.y) - 26;
      orig.animate([
        { transform: place(x, y, r, 'scale(' + s + ') rotateY(0deg)') },
        { transform: place(mx, my, r * 0.5, 'scale(1.07) rotateY(90deg)'), offset: 0.5 },
        { transform: place(GLASS_SPOT.x, GLASS_SPOT.y, 0, 'scale(1.01) rotateY(180deg)'), offset: 0.88 },
        { transform: place(GLASS_SPOT.x, GLASS_SPOT.y, 0, 'scale(1) rotateY(180deg)') }
      ], { duration: T, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards', delay: delay });
      later(function () { sfx.paper(); }, reduce() ? 0 : 300);
      later(function () {
        sfx.settle();
        loaded = true;
        machine.classList.add('cp-loaded');
        orig.classList.add('cp-inside');
        orig.classList.remove('cp-lifted');
        later(run, reduce() ? 0 : 380);
      }, T + delay + 20);
    }

    // ── scanning ──
    function run() {
      busy = true;
      phase = 'scan';
      machine.classList.remove('cp-ready');
      startBtn.classList.add('cp-down');
      later(function () { startBtn.classList.remove('cp-down'); }, 150);
      sfx.key();
      var scanT = reduce() ? 200 : 1250, backT = reduce() ? 100 : 560;
      show('SCANNING', { blink: true });
      later(function () {
        machine.classList.add('cp-scanning');
        sfx.scan(scanT / 1000);
        sweep(LAMP0, LAMP1, scanT, 'cubic-bezier(.45,.05,.4,1)');
        later(function () {
          machine.classList.remove('cp-scanning');
          sweep(LAMP1, LAMP0, backT, 'cubic-bezier(.5,0,.2,1)');
          if (pending) {
            var res = pending;
            pending = null;
            ejectResult(res);
          } else {
            phase = 'await';
            show('SCANNING', { blink: true });
            armSweep();
          }
        }, scanT);
      }, 170);
    }

    // While awaiting the real result, keep the lamp sweeping gently.
    function armSweep() {
      if (sweepTimer || reduce()) return;
      sweepTimer = later(function () {
        sweepTimer = 0;
        if (phase !== 'await') return;
        machine.classList.add('cp-scanning');
        noise({ f: 900, q: 0.8, gain: 0.012, attack: 0.1, dur: 0.5 });
        sweep(LAMP0, LAMP1, 850, 'cubic-bezier(.45,.05,.4,1)');
        later(function () {
          if (phase !== 'await') { machine.classList.remove('cp-scanning'); return; }
          machine.classList.remove('cp-scanning');
          sweep(LAMP1, LAMP0, 480, 'cubic-bezier(.5,0,.2,1)');
          armSweep();
        }, 900);
      }, 2400);
    }
    function disarmSweep() {
      if (sweepTimer) { clearTimer(sweepTimer); sweepTimer = 0; }
      machine.classList.remove('cp-scanning');
    }

    // ── ejection ──
    function eject(open, animate, doneText) {
      made++;
      var n = made, el = document.createElement('div');
      el.className = 'cp-page';
      var c = bleed(makeCopy(n, open), PW, PH);
      c.setAttribute('aria-hidden', 'true');
      el.appendChild(c);
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.setAttribute('aria-label', 'Printed scan result: ' + o.value);
      pages.push({ el: el, x: 0, y: 0, r: 0, out: false });
      var p = pages[pages.length - 1];
      var R = rng(n * 91), rot = (R() - 0.5) * 4, dx = (R() - 0.5) * 12;
      var inTrayCount = pages.filter(function (x) { return !x.out; }).length;
      var dy = Math.min(inTrayCount, 4) * 2.4;
      p.x = dx; p.y = dy; p.r = rot;
      machine.insertBefore(el, q('.cp-overhang'));
      bindPage(p);
      el.style.transform = pageT(p);
      var T = animate && !reduce() ? 820 : 0;
      if (T) {
        sfx.feed();
        el.animate([
          { transform: 'translate(0px, -112px) rotate(0deg)' },
          { transform: 'translate(' + dx * 0.7 + 'px,' + (dy + 5) + 'px) rotate(' + rot * 0.5 + 'deg)', offset: 0.64, easing: 'cubic-bezier(.25,.6,.3,1)' },
          { transform: pageT(p) }
        ], { duration: T, easing: 'cubic-bezier(.25,.7,.3,1)' });
      }
      later(function () {
        busy = false;
        phase = 'done';
        machine.classList.add('cp-ready');
        show(doneText || 'SCAN DONE');
      }, T);
    }
    var pages = [];
    function pageT(p, extra) { return 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg) ' + (extra || ''); }
    var TRAY = { l: 38 - 70, r: 382 - 70, t: 226 - 236, b: 394 - 236 };
    function inTray(p) {
      var cx = p.x + PW / 2, cy = p.y + PH / 2;
      return cx > TRAY.l && cx < TRAY.r && cy > TRAY.t && cy < TRAY.b + 20;
    }

    // Programmatic finish: repaint the slip with the real result, then eject.
    function ejectResult(res) {
      phase = 'eject';
      busy = true;
      disarmSweep();
      setContent(res.content);
      var lcd = res.lcd || lcdFor(res.content && res.content.value);
      eject(lidOpen, true, lcd);
      later(function () { setLid(false); }, reduce() ? 0 : 900);
      live.textContent = '';
      live.textContent = 'Scan complete: ' + (res.content && res.content.value ? res.content.value : '');
    }
    function lcdFor(value) {
      var v = String(value || '').replace(/[^A-Z ]/g, '');
      if (/^[A-Z ]{2,14}$/.test(v) && v.trim()) return v.trim();
      return 'SCAN DONE';
    }

    // ── copy to clipboard (click/tap an ejected copy) ──
    var copiedT, flashT;
    function copyToClipboard() {
      var text = [o.label, o.value].filter(Boolean).join(' — ');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(fallbackCopy);
        else fallbackCopy();
      } catch (e) { fallbackCopy(); }
      sfx.copied();
      show('COPIED');
      machine.classList.add('cp-flash');
      clearTimeout(flashT);
      flashT = later(function () { machine.classList.remove('cp-flash'); }, 900);
      live.textContent = '';
      live.textContent = 'Copied ' + text + ' to the clipboard.';
      clearTimeout(copiedT);
      copiedT = later(function () { show(loaded ? (phase === 'done' ? lastLcd : 'READY') : 'READY'); }, 2600);
    }
    function fallbackCopy() {
      var text = [o.label, o.value].filter(Boolean).join(' — ');
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    function retire(p) {
      if (o.keepCopies !== false) return;
      later(function () {
        p.el.animate([
          { transform: pageT(p), opacity: 1 },
          { transform: pageT(p, 'translateY(24px)'), opacity: 0 }
        ], { duration: reduce() ? 1 : 420, easing: 'ease-in', fill: 'forwards' });
        later(function () {
          p.el.remove();
          var ix = pages.indexOf(p);
          if (ix >= 0) pages.splice(ix, 1);
        }, reduce() ? 10 : 440);
      }, 1600);
    }
    function bindPage(p) {
      var el = p.el;
      var s = null;
      on(el, 'pointerdown', function (e) {
        if (!p.out && pages.filter(function (x) { return !x.out; }).slice(-1)[0] !== p) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        audio();
        el.getAnimations().forEach(function (a) { a.cancel(); });
        s = { sx: e.clientX, sy: e.clientY, x0: p.x, y0: p.y, lx: e.clientX, vx: 0, tilt: 0, k: deskScale(), moved: false };
      });
      on(el, 'pointermove', function (e) {
        if (!s) return;
        var dx = (e.clientX - s.sx) / s.k, dy = (e.clientY - s.sy) / s.k;
        if (!s.moved && Math.hypot(dx, dy) > 4) {
          s.moved = true;
          el.classList.add('cp-held');
          sfx.paper();
        }
        if (!s.moved) return;
        s.vx = s.vx * 0.7 + (e.clientX - s.lx) * 0.3;
        s.lx = e.clientX;
        s.tilt += (Math.max(-7, Math.min(7, s.vx * 0.5)) - s.tilt) * 0.3;
        p.x = s.x0 + dx;
        p.y = s.y0 + dy;
        el.style.transform = pageT(p, 'rotate(' + s.tilt + 'deg) scale(1.035)');
      });
      function up() {
        if (!s) return;
        var st = s;
        s = null;
        el.classList.remove('cp-held');
        if (!st.moved) {
          copyToClipboard();
          el.animate([
            { transform: pageT(p) },
            { transform: pageT(p, 'translateY(-2px) scale(1.012)') },
            { transform: pageT(p) }
          ], { duration: 260, easing: 'ease-out' });
          return;
        }
        sfx.settle();
        var from = el.style.transform;
        if (!p.out && !inTray(p)) {
          p.out = true;
          el.classList.add('cp-out');
          p.r += st.tilt * 0.4;
          copyToClipboard();
          retire(p);
        } else if (!p.out) {
          p.x = st.x0;
          p.y = st.y0;
        }
        el.style.transform = pageT(p);
        el.animate([{ transform: from }, { transform: pageT(p) }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
      on(el, 'pointerup', up);
      on(el, 'pointercancel', up);
      on(el, 'keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          copyToClipboard();
        }
      });
    }

    // ── build ──
    desk.style.setProperty('--cp-grain', 'url(' + noiseURL(128, 70, 3) + ')');
    desk.style.setProperty('--cp-foam', 'url(' + foamURL() + ')');
    var markEl = q('.cp-mark');
    if (markEl) markEl.textContent = o.mark;
    drawScale();
    var queue = [
      function () {
        var back = makeBack(form);
        q('.cp-back').appendChild(bleed(back, SW, SH));
        q('.cp-slip').appendChild(sized(back, SW, SH));
      },
      function () { into(q('.cp-lit-slip'), makeLit(form), SW, SH); },
      function () { into(q('.cp-dust'), makeDust(false), GW, GH); },
      function () { into(q('.cp-lit-dust'), makeDust(true), GW, GH); },
      copyBase,
      tonerField
    ];
    var idleId = 0, ric = window.requestIdleCallback, cic = window.cancelIdleCallback;
    function idle(cb) { return ric ? ric.call(window, cb) : window.setTimeout(cb, 16); }
    function cancelIdle(id) { return cic ? cic.call(window, id) : window.clearTimeout(id); }
    function pump() {
      idleId = 0;
      var fn = queue.shift();
      if (fn) fn();
      if (queue.length) idleId = idle(pump);
    }
    function drain() {
      while (queue.length) queue.shift()();
    }
    idleId = idle(pump);
    // The original slip face is drawn up front (it's the visible sheet on the desk).
    (function () {
      var face = q('.cp-face');
      face.appendChild(bleed(makeFront(form), SW, SH));
    })();
    carriage.style.transform = 'translateX(' + (LAMP0 - 25) + 'px)';
    orig.style.transform = place(REST.x, REST.y, REST.r);

    var mounted = true;
    var lastLcd = o.idleText || 'READY';

    // Display only animates while on screen and the tab is visible.
    var inView = true;
    function wake() {
      onScreen = inView && !document.hidden;
      if (onScreen && !mxRaf) mxRaf = requestAnimationFrame(drawMatrix);
    }
    var io = new IntersectionObserver(function (entries) {
      inView = entries[0] ? entries[0].isIntersecting : true;
      wake();
    });
    io.observe(desk);
    on(document, 'visibilitychange', wake);

    show(lastLcd);

    // ── public api ──
    var api = {
      begin: function () {
        if (phase !== 'idle') return false;
        pending = null;
        load(REST.x, REST.y, REST.r);
        return true;
      },
      finish: function (content, lcd) {
        // From idle, feed the sheet in first so even early failures animate.
        if (phase === 'idle') {
          pending = { content: content, lcd: lcd };
          load(REST.x, REST.y, REST.r);
          return true;
        }
        if (phase === 'await' || phase === 'scan' || phase === 'load') {
          pending = { content: content, lcd: lcd };
          if (phase === 'await') {
            var res = pending;
            pending = null;
            ejectResult(res);
          }
          return true;
        }
        return false;
      },
      fail: function (content) {
        return api.finish(content, 'SCAN FAILED');
      },
      replay: function () {
        if (busy || phase !== 'done' || !made) return false;
        busy = true;
        phase = 'eject';
        eject(lidOpen, true, lastLcd);
        return true;
      },
      setContent: setContent,
      get busy() { return busy; },
      get phase() { return phase; }
    };
    // Track the last lcd shown after a finish for replay/copy-restore.
    var _ejectResult = ejectResult;
    ejectResult = function (res) {
      lastLcd = res.lcd || lcdFor(res.content && res.content.value);
      _ejectResult(res);
    };

    function cleanup() {
      cleanups.forEach(function (f) { f(); });
      Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); });
      cancelAnimationFrame(mxRaf);
      cancelIdle(idleId);
      io.disconnect();
      try { if (actx) actx.close(); } catch (e) {}
    }

    return { api: api, cleanup: cleanup };
  }

  // ─── Component wrapper ───────────────────────────────────────────────────

  window.LOOKSYPrinter = {
    W: W,
    H: H,
    create: function (host, opts) {
      opts = opts || {};
      var root = document.createElement('div');
      root.className = 'cp-fit';
      root.style.cssText = 'position:relative;width:100%;aspect-ratio:' + W + '/' + H + ';box-sizing:border-box;overflow:visible';
      var styleEl = document.createElement('style');
      styleEl.textContent = CSS;
      root.appendChild(styleEl);
      var desk = document.createElement('div');
      desk.className = 'cp-desk cp-embed';
      desk.innerHTML = MACHINE_HTML;
      root.appendChild(desk);
      host.appendChild(root);

      var pal = {
        body: opts.body || [44, 44, 46],
        tray: opts.tray || [44, 44, 46],
        accent: opts.accent || [226, 72, 31],
        paper: opts.paper || [244, 242, 236],
        ink: opts.ink || [35, 35, 39],
        shadow: opts.shadow || [0, 0, 0],
        strength: opts.strength === undefined ? 100 : opts.strength
      };
      var body = parseColor(pal.body, [44, 44, 46]);
      var tray = parseColor(pal.tray, body);
      var accent = parseColor(pal.accent, [226, 72, 31]);
      var paper = parseColor(pal.paper, [244, 242, 236]);
      var ink = parseColor(pal.ink, [35, 35, 39]);
      var shadow = parseColor(pal.shadow, [0, 0, 0]);
      var s = Math.max(0, Math.min(2, pal.strength / 100));
      var lightBody = lum(body) > 0.5;
      var tk = 1 - 0.62 * Math.max(0, Math.min(1, (lum(tray) - 0.25) / 0.6));
      var vars = {
        '--cp-b': css(body),
        '--cp-t': css(tray),
        '--cp-wi1': css(shadow, 0.5 * tk),
        '--cp-wi2': css(shadow, 0.24 * tk),
        '--cp-oh1': css(shadow, 0.6 * tk),
        '--cp-oh2': css(shadow, 0.26 * tk),
        '--cp-oh3': css(shadow, 0.07 * tk),
        '--cp-a': css(accent),
        '--cp-s1': css(shadow, 0.45 * s),
        '--cp-s2': css(shadow, 0.3 * s),
        '--cp-s3': css(shadow, 0.5 * s),
        '--cp-ps': '0 0.5px 1px ' + css(shadow, 0.16 * s) + ', 0 2px 5px -1px ' + css(shadow, 0.12 * s) + ', 0 14px 28px -12px ' + css(shadow, 0.25 * s),
        '--cp-ps-lift': '0 2px 4px ' + css(shadow, 0.1 * s) + ', 0 18px 30px -12px ' + css(shadow, 0.3 * s) + ', 0 44px 60px -26px ' + css(shadow, 0.36 * s),
        '--cp-eng': lightBody ? 'rgba(0,0,0,0.36)' : 'rgba(255,255,255,0.28)',
        '--cp-engs': lightBody ? '0 0.5px 0 rgba(255,255,255,0.7)' : '0 -0.5px 0 rgba(0,0,0,0.6)',
        '--cp-vf': (opts.valueFont && opts.valueFont.fontFamily) || '"Geist Mono", ui-monospace, monospace',
        '--cp-grain-o': '0.3'
      };
      Object.keys(vars).forEach(function (k) { desk.style.setProperty(k, vars[k]); });

      var content = {
        label: opts.label || '',
        value: opts.value || '',
        mark: opts.mark || ''
      };
      var valueFont = {
        family: (opts.valueFont && opts.valueFont.fontFamily) || '"Geist Mono", ui-monospace, monospace',
        weight: (opts.valueFont && opts.valueFont.fontWeight) || 500,
        style: (opts.valueFont && opts.valueFont.fontStyle) || 'normal'
      };
      var labelFont = {
        family: (opts.labelFont && opts.labelFont.fontFamily) || '"Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
        weight: (opts.labelFont && opts.labelFont.fontWeight) || 600,
        style: (opts.labelFont && opts.labelFont.fontStyle) || 'normal'
      };

      var reducedRef = { current: false };
      try {
        var rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
        reducedRef.current = rmq.matches;
        rmq.addEventListener('change', function () { reducedRef.current = rmq.matches; });
      } catch (e) {}

      // Fit the 420×640 desk into the frame.
      var fit = { k: 1, x: 0, y: 0 };
      function measure() {
        var w = root.offsetWidth || W, h = root.offsetHeight || H;
        var k = Math.min(w / W, h / H);
        fit = { k: k, x: (w - W * k) / 2, y: (h - H * k) / 2 };
        desk.style.transform = 'translate(' + fit.x + 'px,' + fit.y + 'px) scale(' + fit.k + ')';
      }
      measure();
      var ro = new ResizeObserver(measure);
      ro.observe(root);

      var mountedApi = null, destroyed = false, pendingCalls = [];
      function whenMounted(fn) {
        if (mountedApi) fn(mountedApi);
        else pendingCalls.push(fn);
      }

      var fontsReady = document.fonts
        ? Promise.all([
            document.fonts.load(valueFont.style + ' ' + valueFont.weight + ' 19px ' + valueFont.family),
            document.fonts.load(labelFont.style + ' ' + labelFont.weight + ' 9px ' + labelFont.family)
          ]).catch(function () {})
        : Promise.resolve();
      Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
        if (destroyed) return;
        var res = mount(desk, {
          label: content.label,
          value: content.value,
          mark: content.mark,
          accent: accent,
          paper: paper,
          ink: ink,
          live: true,
          canvasState: 'rest',
          keepCopies: opts.keepCopies !== false,
          reduced: function () { return reducedRef.current; },
          sound: function () { return opts.sound !== false; },
          haptics: function () { return opts.haptics !== false; },
          onCopy: function () {},
          valueFont: valueFont,
          labelFont: labelFont,
          idleText: opts.idleText || 'READY'
        });
        mountedApi = res.api;
        var cleanup = res.cleanup;
        pendingCalls.splice(0).forEach(function (fn) { fn(mountedApi); });
        api._cleanup = cleanup;
      });

      var api = {
        setContent: function (c) {
          if (!c) return;
          content.label = c.label !== undefined ? c.label : content.label;
          content.value = c.value !== undefined ? c.value : content.value;
          content.mark = c.mark !== undefined ? c.mark : content.mark;
          whenMounted(function (m) { m.setContent(c); });
        },
        begin: function () {
          var out = false;
          whenMounted(function (m) { out = m.begin(); });
          return mountedApi ? out : true;
        },
        finish: function (c, lcd) {
          var out = false;
          whenMounted(function (m) { out = m.finish(c, lcd); });
          return mountedApi ? out : true;
        },
        fail: function (c) {
          return api.finish(c, 'SCAN FAILED');
        },
        replay: function () {
          var out = false;
          whenMounted(function (m) { out = m.replay(); });
          return !!out;
        },
        destroy: function () {
          if (destroyed) return;
          destroyed = true;
          ro.disconnect();
          root.remove();
          if (api._cleanup) api._cleanup();
        }
      };
      return api;
    }
  };
})();
