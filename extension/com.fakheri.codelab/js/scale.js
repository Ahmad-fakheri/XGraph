/* interface scale; the code editor cancels the zoom (so clicks land exactly) and scales its font instead */
(function () {
  var seg = document.querySelector('#zoomSeg'), all = [0.7, 0.8, 0.9, 1, 1.15];
  function set(z) {
    var s = document.documentElement.style;
    window.FCL_ZOOM = z; s.setProperty('--z', z); s.setProperty('--uz', 1 / z);
    [].forEach.call(seg.children, function (b) { b.classList.toggle('on', +b.dataset.v === z); });
    window.dispatchEvent(new Event('resize'));
  }
  seg.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; Bridge.write('zoom', +b.dataset.v); set(+b.dataset.v); };
  var saved = +Bridge.read('zoom');
  set(all.indexOf(saved) >= 0 ? saved : 1);
})();
