/* 対応地域の地図：市区町村を押す（マウスを乗せる）と、地図の下に名前とお伺いできるかを出す */
(function () {
  var map = document.querySelector('.area-map');
  var out = document.getElementById('area-pick');
  if (!map || !out) return;
  var text = { 'am-in': 'お伺いできます', 'am-part': '一部の地域のみお伺いできます', 'am-out': '承っていません' };
  var current = null;
  out.hidden = false;
  out.textContent = '地図の市区町村を押すと、名前が出ます';

  function pick(e) {
    var p = e.target.closest ? e.target.closest('path[data-n]') : null;
    if (!p || p === current) return;
    if (current) current.classList.remove('is-picked');
    current = p;
    p.classList.add('is-picked');
    out.textContent = p.getAttribute('data-n') + '：' + text[p.parentNode.getAttribute('class')];
  }
  map.addEventListener('click', pick);
  map.addEventListener('mouseover', pick);
})();
