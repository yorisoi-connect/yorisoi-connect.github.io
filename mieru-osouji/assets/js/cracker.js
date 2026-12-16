/* キャンペーンのポップ：画面に入ったら、左右のクラッカーがパンと鳴って紙吹雪とテープが飛ぶ（1回だけ）。
   ポップのあと、[data-cracker-step]（出張料無料 → 最大23%OFF → チケット）を上から順に出す。形と動きの見た目は style.css の .camp-pop / .coupon-card-big
   端末が「動きを減らす」設定のときは動かさず、飛び出した瞬間の絵を止まったまま描く（drawStill） */
(function () {
  'use strict';

  var pop = document.querySelector('[data-cracker]');
  var steps = Array.prototype.slice.call(document.querySelectorAll('[data-cracker-step]'));
  if (!pop) return;

  var BANG_DELAY = 300;     // 出てきてからパンと鳴るまで（CSS の camp-burst の遅れとそろえる）
  var STEP_DELAY = 900;     // 鳴り始めてから、次（出張料無料）が出るまで
  var STEP_GAP = 400;       // そのあと1つずつ出す間隔
  var COLORS = ['#F2C95F', '#F8D47C', '#3A86B8', '#9DBBD6', '#E58A6B', '#F2B8A2', '#3A9E64', '#FFFFFF'];
  var firedAt = 0;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setupStill();
    return;
  }
  if (!('IntersectionObserver' in window)) return;

  pop.classList.add('is-armed');
  steps.forEach(function (el) { el.classList.add('is-armed'); });

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function show(el) {
    el.classList.remove('is-armed');
    el.classList.add('is-fired');
  }

  function firePop() {
    if (firedAt) return;
    firedAt = Date.now();
    show(pop);
    setTimeout(bang, BANG_DELAY);
  }

  var popObserver = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    popObserver.disconnect();
    firePop();
  }, { threshold: 0.7 });

  var stepObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      stepObserver.unobserve(el);
      firePop();   // ページ内リンクなどで通り過ぎたときも、ポップを隠れたままにしない
      var at = firedAt + STEP_DELAY + STEP_GAP * steps.indexOf(el);
      setTimeout(function () { show(el); }, Math.max(0, at - Date.now()));
    });
  }, { threshold: 0.25 });

  popObserver.observe(pop);
  steps.forEach(function (el) { stepObserver.observe(el); });

  /* --- 紙吹雪 --- */
  function bang() {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var w = window.innerWidth;
    var h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.className = 'cracker-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    document.body.appendChild(canvas);

    var small = w <= 600;
    var power = small ? 0.72 : 1;
    var papers = [];
    var mouths = [];

    pop.querySelectorAll('[data-cracker-mouth]').forEach(function (mouth, i) {
      var r = mouth.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var y = r.top + r.height / 2;
      var dir = i === 0 ? 1 : -1;   // 左は右上へ、右は左上へ
      mouths.push({ x: x, y: y, dir: dir });

      for (var n = 0; n < (small ? 65 : 130); n++) {
        var tape = n % 11 === 0;
        var angle = rand(48, 112) * Math.PI / 180;
        var speed = rand(500, 2100) * power;
        papers.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed * dir,
          vy: -Math.sin(angle) * speed,
          size: rand(7, 14) * (small ? 0.8 : 1),
          round: n % 4 === 0,
          tape: tape,
          trail: [],
          color: COLORS[tape ? n % 7 : n % COLORS.length],
          spin: rand(0, 6.28),
          spinSpeed: rand(-9, 9),
          flip: rand(0, 6.28),
          flipSpeed: rand(6, 14),
          sway: rand(20, 60),
          life: rand(2.4, 3.6)
        });
      }
    });

    var startScroll = window.scrollY;
    var start = performance.now();
    var last = start;

    function drawFlash(t) {
      // 鳴った瞬間の「パン」の線
      var k = t / 0.22;
      if (k >= 1) return;
      ctx.lineWidth = small ? 3 : 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#E6B54A';
      ctx.globalAlpha = 1 - k;
      mouths.forEach(function (m) {
        for (var i = 0; i < 7; i++) {
          var a = (20 + i * 22) * Math.PI / 180;
          var r1 = (20 + 50 * k) * power;
          var r2 = (45 + 75 * k) * power;
          ctx.beginPath();
          ctx.moveTo(m.x + Math.cos(a) * r1 * m.dir, m.y - Math.sin(a) * r1);
          ctx.lineTo(m.x + Math.cos(a) * r2 * m.dir, m.y - Math.sin(a) * r2);
          ctx.stroke();
        }
      });
    }

    function frame(now) {
      var t = (now - start) / 1000;
      var dt = Math.min((now - last) / 1000, 0.04);
      var alive = false;
      last = now;

      // スクロールしたら紙吹雪もページと一緒に動かす
      ctx.setTransform(dpr, 0, 0, dpr, 0, (startScroll - window.scrollY) * dpr);
      ctx.clearRect(0, window.scrollY - startScroll, w, h);
      drawFlash(t);

      papers.forEach(function (p) {
        if (t > p.life) return;
        alive = true;
        // 勢いよく飛び出して空気で止まり、ひらひら落ちる
        var drag = Math.exp(-2.6 * dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 620 * dt;
        p.flip += p.flipSpeed * dt;
        p.spin += p.spinSpeed * dt;
        p.x += (p.vx + Math.sin(p.flip * 0.5) * p.sway) * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, (p.life - t) / 0.6);

        if (p.tape) {
          p.trail.push([p.x + Math.sin(p.flip) * 7, p.y]);
          if (p.trail.length > 22) p.trail.shift();
        }
        drawPaper(ctx, p, small);
      });

      if (alive) requestAnimationFrame(frame);
      else canvas.remove();
    }

    requestAnimationFrame(frame);
  }

  /* 紙1枚（テープか紙吹雪）を描く。動く版と止まった版で共通 */
  function drawPaper(ctx, p, small) {
    if (p.tape) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = small ? 3 : 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      p.trail.forEach(function (q, i) {
        if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
      });
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin);
    ctx.scale(1, Math.cos(p.flip));
    ctx.fillStyle = p.color;
    if (p.round) {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, 6.283);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    }
    ctx.restore();
  }

  /* --- 動きを減らす設定のとき：飛び出した瞬間の絵（止まったまま） ---
     ずっと表示されるので、文字に重なる紙は描かない */
  function setupStill() {
    var section = pop.closest('section');
    var canvas = document.createElement('canvas');
    if (!section || !canvas.getContext('2d')) return;
    canvas.className = 'cracker-still';
    canvas.setAttribute('aria-hidden', 'true');
    section.appendChild(canvas);
    drawStill(section, canvas);
    // 画面の幅や文字の大きさが変わったら描き直す
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { drawStill(section, canvas); }).observe(section);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { drawStill(section, canvas); });
    }
  }

  function drawStill(section, canvas) {
    var ctx = canvas.getContext('2d');
    var base = section.getBoundingClientRect();
    var w = section.clientWidth;
    var h = pop.getBoundingClientRect().bottom - base.top;
    var small = window.innerWidth <= 600;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var seed = 7;

    // 描き直しても同じ絵になるよう、決まった順の乱数を使う
    function rnd(min, max) {
      seed = (seed * 16807) % 2147483647;
      return min + (seed / 2147483647) * (max - min);
    }

    // 文字のある場所（1行ずつ）
    var texts = [];
    section.querySelectorAll('.section-eyebrow, .section-title, .section-lead, .camp-pop-text').forEach(function (el) {
      var range = document.createRange();
      range.selectNodeContents(el);
      Array.prototype.forEach.call(range.getClientRects(), function (r) {
        texts.push({ l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top });
      });
    });
    function onText(x, y, gap) {
      return texts.some(function (r) {
        return x > r.l - gap && x < r.r + gap && y > r.t - gap && y < r.b + gap;
      });
    }

    canvas.style.height = h + 'px';
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';

    pop.querySelectorAll('[data-cracker-mouth]').forEach(function (mouth, side) {
      var r = mouth.getBoundingClientRect();
      var mx = r.left + r.width / 2 - base.left;
      var my = r.top + r.height / 2 - base.top;
      var dir = side === 0 ? 1 : -1;
      var i;

      // テープ：口から弧をえがいて伸び、先がくるくるする
      var tapes = small ? 5 : 8;
      for (i = 0; i < tapes; i++) {
        var ta = (60 + i * (75 / (tapes - 1)) + rnd(-4, 4)) * Math.PI / 180;
        var len = rnd(0.65, 1) * (small ? 120 : 240);
        var wave = rnd(5, 9) * (small ? 0.7 : 1);
        var trail = [];
        for (var k = 0; k <= 40; k++) {
          var d = k / 40;
          var curl = Math.sin(d * 13 + i) * wave * d;
          var x = mx + dir * (Math.cos(ta) * len * d - Math.sin(ta) * curl);
          var y = my - Math.sin(ta) * len * d - Math.cos(ta) * curl + len * 0.22 * d * d;
          if (onText(x, y, 8)) break;   // 文字の手前で止める
          trail.push([x, y]);
        }
        if (trail.length > 8) drawPaper(ctx, { tape: true, trail: trail, color: COLORS[(i + side * 3) % 7] }, small);
      }

      // 紙吹雪：口から扇形に散らばる
      for (i = 0; i < (small ? 70 : 130); i++) {
        var a = rnd(40, 150) * Math.PI / 180;
        var dist = Math.sqrt(rnd(0.03, 1)) * (small ? 170 : 330);
        var paper = {
          x: mx + dir * Math.cos(a) * dist,
          y: my - Math.sin(a) * dist + rnd(0, 30),
          size: rnd(7, 14) * (small ? 0.8 : 1),
          round: i % 4 === 0,
          color: COLORS[i % 7],
          spin: rnd(0, 6.28),
          flip: rnd(-1, 1)
        };
        if (!onText(paper.x, paper.y, 12)) drawPaper(ctx, paper, small);
      }
    });
  }
})();
