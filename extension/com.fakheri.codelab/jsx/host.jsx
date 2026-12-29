/* After Effects side (ExtendScript, ES3). The panel calls FCL.run(command, encodedJSON). */
var FCL = (function () {
  var hasOwn = Object.prototype.hasOwnProperty;
  function quote(s) {
    return '"' + String(s).replace(/[\\"\u0000-\u001f\u2028\u2029]/g, function (c) {
      var h = c.charCodeAt(0).toString(16); while (h.length < 4) h = '0' + h; return '\\u' + h;
    }) + '"';
  }
  function json(v) {
    var i, a = [], k;
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'number') return isFinite(v) ? String(v) : 'null';
    if (typeof v === 'boolean') return String(v);
    if (typeof v === 'string') return quote(v);
    if (v instanceof Array) { for (i = 0; i < v.length; i++) a.push(json(v[i])); return '[' + a.join(',') + ']'; }
    for (k in v) if (hasOwn.call(v, k)) a.push(quote(k) + ':' + json(v[k]));
    return '{' + a.join(',') + '}';
  }
  function fail(code) { throw { fcl: code }; }
  function comp() {
    var c = app.project ? app.project.activeItem : null;
    if (!(c instanceof CompItem)) fail('NO_COMP');
    return c;
  }
  var TARGETS = {
    position: ['ADBE Transform Group', 'ADBE Position'],
    scale: ['ADBE Transform Group', 'ADBE Scale'],
    rotation: ['ADBE Transform Group', 'ADBE Rotate Z'],
    opacity: ['ADBE Transform Group', 'ADBE Opacity'],
    anchor: ['ADBE Transform Group', 'ADBE Anchor Point'],
    sourceText: ['ADBE Text Properties', 'ADBE Text Document']
  };
  /* A property is remembered as layer + index path, because adding an effect
     invalidates property references that were taken before it. */
  function ref(p) {
    var path = [], layer = p.propertyGroup(p.propertyDepth), q = p;
    while (q.propertyDepth > 0) { path.unshift(q.propertyIndex); q = q.parentProperty; }
    return { layer: layer, path: path };
  }
  function resolve(r) {
    var p = r.layer;
    for (var i = 0; i < r.path.length; i++) p = p.property(r.path[i]);
    return p;
  }
  /* Whatever property is selected gets the expression. Only when nothing is
     selected, a snippet that knows where it belongs goes onto the selected layers. */
  function targets(fallback) {
    var c = comp(), out = [], i, p, sel = c.selectedProperties;
    for (i = 0; i < sel.length; i++) {
      p = sel[i];
      if (p.propertyType === PropertyType.PROPERTY && p.canSetExpression) out.push(ref(p));
    }
    if (out.length) return out;
    var t = TARGETS[fallback], layers = c.selectedLayers;
    if (!t || !layers.length) fail('NO_PROP');
    for (i = 0; i < layers.length; i++) {
      var g = layers[i].property(t[0]);
      p = g ? g.property(t[1]) : null;
      if (fallback === 'position' && p && p.dimensionsSeparated) {
        var axes = layers[i].threeDLayer ? ['ADBE Position_0', 'ADBE Position_1', 'ADBE Position_2'] : ['ADBE Position_0', 'ADBE Position_1'];
        for (var j = 0; j < axes.length; j++) {
          var ap = g.property(axes[j]);
          if (ap && ap.canSetExpression) out.push(ref(ap));
        }
      } else if (p && p.canSetExpression) {
        out.push(ref(p));
      }
    }
    if (!out.length) fail('NO_PROP');
    return out;
  }
  var CONTROLS = {
    slider: 'ADBE Slider Control', checkbox: 'ADBE Checkbox Control', color: 'ADBE Color Control',
    angle: 'ADBE Angle Control', point: 'ADBE Point Control'
  };
  function addControls(layer, list) {
    var fx = layer.property('ADBE Effect Parade');
    if (!fx) fail('NO_EFFECTS');
    for (var i = 0; i < list.length; i++) {
      var c = list[i], match = CONTROLS[c.type];
      if (!match || fx.property(c.name)) continue;   /* keep the user's existing value */
      if (fx.canAddProperty && !fx.canAddProperty(match)) fail('NO_EFFECTS');
      var e = fx.addProperty(match);
      if (!e) continue;
      e.name = c.name;
      fx = layer.property('ADBE Effect Parade');
      if (c.value !== undefined && c.value !== null) {
        try {
          var val = c.value;
          if (c.type === 'checkbox') val = val ? 1 : 0;
          else if (c.type === 'slider' || c.type === 'angle') val = Number(val);
          if (typeof val !== 'number' || isFinite(val)) {
            fx.property(fx.numProperties).property(1).setValue(val);
          }
        } catch (err) {}
      }
    }
  }
  var commands = {
    context: function () {
      var c = comp(), layers = [], sel = [], props = [], fx = [], fxSeen = {}, i, j;
      for (i = 1; i <= c.numLayers && i <= 200; i++) layers.push(c.layer(i).name);
      var sl = c.selectedLayers;
      for (i = 0; i < sl.length; i++) {
        sel.push(sl[i].name);
        var e = sl[i].property('ADBE Effect Parade');
        if (e) {
          for (j = 1; j <= e.numProperties; j++) {
            var en = e.property(j).name;
            if (!fxSeen[en]) { fxSeen[en] = true; fx.push(en); }
          }
        }
      }
      var sp = c.selectedProperties;
      for (i = 0; i < sp.length; i++) if (sp[i].propertyType === PropertyType.PROPERTY && sp[i].canSetExpression) props.push(sp[i].name);
      return { comp: c.name, layers: layers, selected: sel, props: props, effects: fx };
    },
    apply: function (a) {
      var list = targets(a.fallback), i, done = 0, names = [], errors = [], seen = {};
      app.beginUndoGroup('XGraph: apply expression');
      try {
        if (a.controls && a.controls.length) {
          for (i = 0; i < list.length; i++) {
            var key = list[i].layer.index;
            if (!seen[key]) { addControls(list[i].layer, a.controls); seen[key] = true; }
          }
        }
        for (i = 0; i < list.length; i++) {
          var p = resolve(list[i]);
          try {
            p.expression = a.code;
            p.expressionEnabled = true;
            if (p.expressionError) errors.push(list[i].layer.name + ' / ' + p.name + ': ' + p.expressionError);
            else { done++; names.push(p.name); }
          } catch (err) { errors.push(list[i].layer.name + ' / ' + p.name + ': ' + String(err)); }
        }
      } finally { app.endUndoGroup(); }
      return { done: done, names: names, errors: errors };
    },
    pull: function () {
      var list = targets();
      for (var i = 0; i < list.length; i++) {
        var p = resolve(list[i]);
        if (p.expression) return { code: p.expression, name: p.name, layer: list[i].layer.name };
      }
      fail('NO_EXPR');
    },
    remove: function (a) { return each(a, 'XGraph: remove expression', function (p) { p.expression = ''; }); },
    toggle: function (a) { return each(a, 'XGraph: toggle expression', function (p) { p.expressionEnabled = !p.expressionEnabled; }); },
    script: function (a) {
      app.beginUndoGroup('XGraph: run script');
      try { (function () { eval(arguments[0]); })(a.code); } finally { app.endUndoGroup(); }
      return { done: 1 };
    }
  };
  function each(a, label, fn) {
    var list = targets(), done = 0;
    app.beginUndoGroup(label);
    try {
      for (var i = 0; i < list.length; i++) {
        var p = resolve(list[i]);
        if (p.expression) { fn(p); done++; }
      }
    } finally { app.endUndoGroup(); }
    if (!done) fail('NO_EXPR');
    return { done: done };
  }
  return {
    run: function (cmd, payload) {
      try {
        if (!hasOwn.call(commands, cmd)) fail('UNKNOWN_CMD');
        /* payload is JSON.stringify output from our own panel, so it is a plain literal */
        var s = payload ? decodeURIComponent(payload).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') : '{}';
        return json({ ok: true, data: commands[cmd](eval('(' + s + ')')) });
      } catch (e) {
        return json({ ok: false, error: (e && e.fcl) ? e.fcl : String(e) });
      }
    }
  };
})();
