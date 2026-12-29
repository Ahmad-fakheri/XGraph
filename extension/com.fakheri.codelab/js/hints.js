/* Autocomplete for After Effects expressions, aware of the open comp. */
window.Hints = (function () {
  var live = { layers: [], effects: [] };
  function T(en, fa) { return { en: en, fa: fa }; }
  var lang = 'en';

  function e(text, info, insert) { return { t: text, i: info, x: insert || text }; }
  var ROOT = [
    e('value', T('current value', 'مقدار فعلی پراپرتی')), e('time', T('comp time (s)', 'زمان کامپ (ثانیه)')), e('index', T('layer number', 'شماره‌ی لایه')),
    e('thisComp', T('this comp', 'کامپ فعلی')), e('thisLayer', T('this layer', 'لایه‌ی فعلی')), e('thisProperty', T('this property', 'پراپرتی فعلی')),
    e('transform', T('layer transform', 'ترنسفورم لایه')), e('effect', T('effect control', 'کنترل افکت'), 'effect("|")(1)'), e('comp', T('another comp', 'کامپ دیگر'), 'comp("|")'),
    e('wiggle', 'wiggle(freq, amp)', 'wiggle(|2, 30)'),
    e('linear', 'linear(t, tMin, tMax, v1, v2)', 'linear(|time, 0, 1, 0, 100)'),
    e('ease', 'ease(t, tMin, tMax, v1, v2)', 'ease(|time, 0, 1, 0, 100)'),
    e('easeIn', 'easeIn(...)', 'easeIn(|time, 0, 1, 0, 100)'), e('easeOut', 'easeOut(...)', 'easeOut(|time, 0, 1, 0, 100)'),
    e('clamp', 'clamp(value, min, max)', 'clamp(|value, 0, 100)'),
    e('random', 'random(min, max)', 'random(|0, 100)'), e('gaussRandom', T('gaussian random', 'تصادفی گاوسی'), 'gaussRandom(|0, 100)'),
    e('seedRandom', 'seedRandom(seed, timeless)', 'seedRandom(|index, true)'), e('noise', T('Perlin noise', 'نویز پرلین'), 'noise(|time)'),
    e('loopOut', T('loop after last key', 'تکرار بعد از کی‌فریم آخر'), 'loopOut("|cycle")'), e('loopIn', T('loop before first key', 'تکرار قبل از کی‌فریم اول'), 'loopIn("|cycle")'),
    e('valueAtTime', T('value at time', 'مقدار در زمان t'), 'valueAtTime(|time - 1)'), e('velocityAtTime', T('velocity at time', 'سرعت در زمان t'), 'velocityAtTime(|time)'),
    e('posterizeTime', T('lower frame rate', 'کاهش فریم‌ریت'), 'posterizeTime(|12)'), e('nearestKey', T('nearest keyframe', 'نزدیک‌ترین کی‌فریم'), 'nearestKey(|time)'),
    e('key', T('keyframe n', 'کی‌فریم شماره‌ی n'), 'key(|1)'), e('numKeys', T('number of keys', 'تعداد کی‌فریم‌ها')),
    e('inPoint', T('layer in point', 'شروع لایه')), e('outPoint', T('layer out point', 'پایان لایه')), e('hasParent', T('has a parent', 'آیا Parent دارد')), e('parent', T('parent layer', 'لایه‌ی والد')),
    e('sourceRectAtTime', T('content bounds', 'ابعاد محتوای لایه'), 'sourceRectAtTime(|time, false)'),
    e('timeToFrames', T('time to frames', 'زمان به فریم'), 'timeToFrames(|time)'), e('framesToTime', T('frames to time', 'فریم به زمان'), 'framesToTime(|1)'),
    e('degreesToRadians', '', 'degreesToRadians(|)'), e('radiansToDegrees', '', 'radiansToDegrees(|)'),
    e('length', T('length / distance', 'طول بردار / فاصله'), 'length(|a, b)'), e('normalize', T('unit vector', 'بردار یکه'), 'normalize(|)'),
    e('add', '', 'add(|a, b)'), e('sub', '', 'sub(|a, b)'), e('mul', '', 'mul(|a, b)'), e('div', '', 'div(|a, b)'),
    e('rgbToHsl', '', 'rgbToHsl(|)'), e('hslToRgb', '', 'hslToRgb(|)'), e('hexToRgb', '', 'hexToRgb("|#0062ff")'),
    e('lookAt', T('3D look at', 'چرخش سه‌بعدی به سمت هدف'), 'lookAt(|a, b)'), e('toComp', T('layer to comp space', 'مختصات لایه به کامپ'), 'toComp(|anchorPoint)'), e('fromComp', '', 'fromComp(|)'),
    e('var', T('variable', 'متغیر')), e('if', T('condition', 'شرط'), 'if (|) {\n  \n}'), e('else', ''), e('for', T('loop', 'حلقه'), 'for (var i = 0; i < |; i++) {\n  \n}'),
    e('while', '', 'while (|) {\n  \n}'), e('function', '', 'function |() {\n  \n}'), e('return', '')
  ];
  var TRANSFORM = [e('position', ''), e('scale', ''), e('rotation', ''), e('opacity', ''), e('anchorPoint', ''), e('xRotation', ''), e('yRotation', ''), e('zRotation', '')];
  var MEMBERS = {
    thisComp: [e('layer', T('layer by name or number', 'لایه با نام یا شماره'), 'layer("|")'), e('numLayers', ''), e('width', ''), e('height', ''), e('duration', ''), e('frameDuration', ''), e('marker', ''), e('name', ''), e('pixelAspect', ''), e('activeCamera', '')],
    layer: [e('transform', ''), e('effect', '', 'effect("|")(1)'), e('text', ''), e('inPoint', ''), e('outPoint', ''), e('startTime', ''), e('name', ''), e('index', ''), e('hasParent', ''), e('parent', ''), e('width', ''), e('height', ''), e('marker', ''), e('toComp', '', 'toComp(|anchorPoint)'), e('sourceRectAtTime', '', 'sourceRectAtTime(|time, false)')].concat(TRANSFORM),
    transform: TRANSFORM,
    Math: ['PI', 'sin', 'cos', 'tan', 'atan2', 'abs', 'floor', 'ceil', 'round', 'min', 'max', 'pow', 'sqrt', 'exp', 'log'].map(function (n) { return e(n, 'Math', n === 'PI' ? n : n + '(|)'); }),
    text: [e('sourceText', T('layer text', 'متن لایه'))],
    any: [e('value', ''), e('valueAtTime', '', 'valueAtTime(|time)'), e('velocity', ''), e('speed', ''), e('numKeys', ''), e('key', '', 'key(|1)'), e('length', ''), e('toString', '', 'toString()'), e('substr', '', 'substr(|0, 1)'), e('slice', '', 'slice(|0)'), e('split', '', 'split("|")'), e('toFixed', '', 'toFixed(|2)')]
  };

  function uniq(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (v) { if (typeof v === 'string' && !seen[v]) { seen[v] = true; out.push(v); } });
    return out;
  }

  function insert(cm, data, item) {
    var x = item.x, at = x.indexOf('|');
    cm.replaceRange(x.replace('|', ''), data.from, data.to, 'complete');
    if (at >= 0) {
      var before = x.slice(0, at).split('\n');
      var line = data.from.line + before.length - 1;
      var ch = before.length === 1 ? data.from.ch + before[0].length : before[before.length - 1].length;
      cm.setCursor({ line: line, ch: ch });
    }
  }
  function render(el, data, item) {
    var b = document.createElement('b'); b.textContent = item.t; el.appendChild(b);
    var s = document.createElement('span'); s.textContent = item.i ? (item.i.en ? (item.i[lang] || item.i.en) : item.i) : ''; s.dir = 'auto'; el.appendChild(s);
  }
  function result(cm, items, start, cur, typed) {
    var low = typed.toLowerCase();
    var list = items.filter(function (it) { return it.t.toLowerCase().indexOf(low) === 0 && !(it.t === typed && it.x === typed); })
      .map(function (it) { return { t: it.t, i: it.i, x: it.x, render: render, hint: insert }; });
    return { list: list, from: CodeMirror.Pos(cur.line, start), to: cur };
  }

  function hint(cm) {
    var cur = cm.getCursor(), line = cm.getLine(cur.line).slice(0, cur.ch), m;
    /* inside layer("…") or effect("…"): suggest real names from the open comp */
    if ((m = line.match(/\b(layer|effect)\(\s*(["'])([^"']*)$/))) {
      var q = m[2];
      var names = (m[1] === 'layer' ? live.layers : live.effects).map(function (n) {
        return e(n, m[1] === 'layer' ? 'layer' : 'effect', n.replace(/\\/g, '\\\\').split(q).join('\\' + q));
      });
      return result(cm, names, cur.ch - m[3].length, cur, m[3]);
    }
    var word = line.match(/[A-Za-z_$][\w$]*$/), typed = word ? word[0] : '', start = cur.ch - typed.length;
    var head = line.slice(0, start);
    if (head.charAt(head.length - 1) === '.') {
      var obj = head.slice(0, -1);
      var key = /\)$/.test(obj) ? (/layer\([^()]*\)$/.test(obj) ? 'layer' : 'any')
        : (obj.match(/([A-Za-z_$][\w$]*)$/) || [])[1];
      if (/^\d$/.test(obj.slice(-1)) && !key) return null;
      if (key === 'thisLayer' || key === 'parent') key = 'layer';
      return result(cm, MEMBERS[key] || MEMBERS.any, start, cur, typed);
    }
    return result(cm, ROOT, start, cur, typed);
  }

  return {
    hint: hint,
    setLang: function (l) { lang = l; },
    setLive: function (d) { live.layers = uniq(d && d.layers); live.effects = uniq(d && d.effects); }
  };
})();
