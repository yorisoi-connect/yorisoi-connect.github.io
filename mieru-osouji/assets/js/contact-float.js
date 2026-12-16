/* 右下に追従する連絡先（アイ君の吹き出し。PC・タブレットだけ。スマホは画面下のLINE・電話バーがある）。
   ・少しスクロールしたら出て、一番下のお問い合わせに来たら隠れる
   ・アイ君か×を押すと開閉する。選んだ状態は次に開いたときも覚えておく
   ・まだ選んでいない人には、広い画面（料金カードに重ならない幅）では開いて、それ以外は閉じて（番号だけ）出す
   見た目は style.css の22章 */
(function () {
  'use strict';

  var float = document.querySelector('[data-contact-float]');
  if (!float) return;

  var KEY = 'mieru-contact-float';
  var panel = float.querySelector('.cf-panel');
  var toggle = float.querySelector('.cf-toggle');
  var close = float.querySelector('.cf-close');
  var contact = document.getElementById('contact');
  var wide = window.matchMedia('(min-width: 1760px)');
  var saved = null;

  try { saved = localStorage.getItem(KEY); } catch (e) { /* 覚えられなくても開閉はできる */ }

  // 「上にもどる」ボタンを、この部品の上によける
  function liftToTop() {
    var shown = float.classList.contains('is-shown') && float.offsetHeight > 0;
    document.documentElement.style.setProperty('--float-lift', (shown ? toggle.offsetHeight + 8 : 0) + 'px');
  }

  function setOpen(open) {
    float.classList.toggle('is-open', open);
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? '連絡先を閉じる' : 'ご相談はこちら 080-2968-5824 連絡先を開く');
    liftToTop();
  }

  function choose(open) {
    saved = open ? 'open' : 'closed';
    try { localStorage.setItem(KEY, saved); } catch (e) { /* 同上 */ }
    setOpen(open);
  }

  function byDefault() {
    setOpen(saved ? saved === 'open' : wide.matches);
  }

  function update() {
    var atContact = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.75;
    float.classList.toggle('is-shown', window.scrollY > 400 && !atContact);
    liftToTop();
  }

  toggle.addEventListener('click', function () { choose(panel.hidden); });
  close.addEventListener('click', function () {
    choose(false);
    toggle.focus({ preventScroll: true });
  });
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', function () { byDefault(); update(); });

  byDefault();
  update();
})();
