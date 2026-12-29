/* Talks to After Effects and to the user's data folder. No Node, no CSInterface needed. */
window.Bridge = (function () {
  var cep = window.__adobe_cep__;
  var inAE = !!cep;

  function call(cmd, args) {
    return new Promise(function (resolve, reject) {
      if (!inAE) return reject(new Error('NOT_IN_AE'));
      var payload = encodeURIComponent(JSON.stringify(args || {})).replace(/'/g, '%27');
      cep.evalScript("FCL.run('" + cmd + "','" + payload + "')", function (res) {
        var out;
        try { out = JSON.parse(res); } catch (e) { return reject(new Error(res || 'EvalScript error')); }
        if (!out || typeof out !== 'object') return reject(new Error(res || 'EvalScript error'));
        out.ok ? resolve(out.data) : reject(new Error(out.error || 'EvalScript error'));
      });
    });
  }

  /* local storage: a real file in the user's app-data folder, localStorage as a fallback */
  var dir = null;
  if (inAE && window.cep && window.cep.fs) {
    var isWin = navigator.platform.indexOf('Win') >= 0;
    var p = decodeURI(cep.getSystemPath('userData')).replace(/^file:\/{2,3}/, '');
    if (isWin) p = p.replace(/^\/([A-Za-z]:)/, '$1');
    else if (p.charAt(0) !== '/') p = '/' + p;
    dir = p + '/FakheriCodeLab';
    window.cep.fs.makedir(dir);
  }
  function read(name) {
    var raw = null;
    if (dir) { var r = window.cep.fs.readFile(dir + '/' + name + '.json'); if (r.err === 0) raw = r.data; }
    else { try { raw = localStorage.getItem('fcl_' + name); } catch (e) {} }
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch (e) {                          /* never silently overwrite a damaged file: keep a copy */
      if (dir) window.cep.fs.writeFile(dir + '/' + name + '.broken-' + Date.now() + '.json', raw);
      return null;
    }
  }
  function write(name, value) {
    try {
      var raw = JSON.stringify(value);
      if (dir) return window.cep.fs.writeFile(dir + '/' + name + '.json', raw).err === 0;
      localStorage.setItem('fcl_' + name, raw);
      return true;
    } catch (e) { return false; }
  }

  /* keep typing shortcuts inside the panel instead of letting After Effects take them */
  function claimKeys() {
    if (!inAE || !cep.registerKeyEventsInterest) return;
    var mac = navigator.platform.indexOf('Mac') === 0;
    var codes = mac ? { a: 0, s: 1, z: 6, x: 7, c: 8, v: 9, f: 3, slash: 44, enter: 36, space: 49, tab: 48 }
                    : { a: 65, s: 83, z: 90, x: 88, c: 67, v: 86, f: 70, y: 89, slash: 191, enter: 13, space: 32, tab: 9 };
    var list = [];
    Object.keys(codes).forEach(function (k) {
      if (k !== 'tab') {
        var o = { keyCode: codes[k] }; o[mac && k !== 'space' ? 'metaKey' : 'ctrlKey'] = true; list.push(o);
        if (k === 'z') list.push({ keyCode: codes[k], shiftKey: true, metaKey: mac, ctrlKey: !mac });
      }
    });
    (mac ? [0, 35, 1, 15, 17, 31] : [65, 80, 83, 82, 84, 79]).forEach(function (c) { list.push({ keyCode: c }); });   /* wheel keys */
    list.push({ keyCode: codes.slash }, { keyCode: codes.tab }, { keyCode: codes.enter });
    cep.registerKeyEventsInterest(JSON.stringify(list));
  }

  function open(url) {
    if (inAE && window.cep && window.cep.util) window.cep.util.openURLInDefaultBrowser(url);
    else window.open(url, '_blank');
  }

  return { open: open, inAE: inAE, call: call, read: read, write: write, claimKeys: claimKeys };
})();
