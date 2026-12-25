// Cookie & Millie — pets pixel art para o VS Code
(function () {
  // ---------- Sprites (gerados por tools/gen.js) ----------
  const SP = window.CAT_SPRITES;
  const mk = (c) => ({ sit: c.sit, blink: c.blink, walk: c.walk, sleep: c.sleep, w: SP.w, h: SP.h });
  const SPR_COOKIE = mk(SP.cookie);
  const SPR_MILLIE = mk(SP.millie);

  const PAL_COOKIE = {
    o: '#1c1310', R: '#3a2a22', I: '#6b4a3e', H: '#3d2c24', E: '#9fd4f5', G: '#4f86b0', K: '#a08068', N: '#22160f',
    M: '#f7f2ea', C: '#f7f2ea', B: '#b0845a', S: '#94693f', F: '#8a6242', T: '#3d2c24', L: '#b0845a', P: '#f7f2ea',
  };
  const PAL_MILLIE = {
    o: '#1c1310', R: '#33241d', I: '#6b4a3e', H: '#3a2a22', E: '#9fd4f5', G: '#4f86b0', K: '#a08068', N: '#22160f',
    M: '#3a2a22', C: '#e3cda9', B: '#c29d76', S: '#a17c58', F: '#2e211b', T: '#3a2a22', L: '#4a362b', P: '#3a2a22',
  };

  // ---------- Canvas ----------
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let W = 300, Hc = 150, scale = 3, G = 0.36;
  function resize() {
    W = canvas.width = window.innerWidth;
    Hc = canvas.height = window.innerHeight;
    scale = Math.max(2, Math.min(4, Math.floor(Hc / 40)));
    G = scale * 0.12;
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();
  const ground = () => Hc - 4;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  // ---------- Gatos ----------
  class Cat {
    constructor(o) {
      Object.assign(this, o);
      this.dir = 1;
      this.y = 0;
      this.vy = 0;
      this.tick = Math.floor(Math.random() * 100);
      this.state = 'sit';
      this.timer = 60;
      this.target = null;
      this.onArrive = null;
      this.bubble = null;
      this.visiting = false;
    }
    get w() { return this.spr.w * scale; }
    get h() { return this.spr.h * scale; }
    get cx() { return this.x + this.w / 2; }
    get top() { return ground() - this.h + this.y; }
    get busy() { return this.target != null; }
    say(t, life = 120) { this.bubble = { text: t, life }; }
    set(state, dur) {
      this.state = state;
      this.target = null;
      this.onArrive = null;
      this.visiting = false;
      const d = this.dur[state] || [100, 200];
      this.timer = dur != null ? dur : rnd(d[0], d[1]);
    }
    goTo(x, run, cb) {
      this.target = clamp(x, 0, Math.max(0, W - this.w));
      this.state = run ? 'run' : 'walk';
      this.onArrive = cb || null;
    }
    jump(power = 1) {
      if (this.y === 0 && this.vy === 0) this.vy = -scale * 1.6 * power;
    }
    update() {
      this.tick++;
      if (this.y < 0 || this.vy < 0) {
        this.vy += G;
        this.y += this.vy;
        if (this.y >= 0) { this.y = 0; this.vy = 0; }
      }
      const maxX = Math.max(0, W - this.w);
      if (this.state === 'walk' || this.state === 'run') {
        const sp = (this.state === 'run' ? this.runSpeed : this.walkSpeed) * scale;
        if (this.target != null) {
          const diff = this.target - this.x;
          if (Math.abs(diff) <= sp) {
            this.x = this.target;
            this.target = null;
            const cb = this.onArrive;
            this.onArrive = null;
            if (cb) cb(); else this.set('sit');
          } else {
            this.dir = diff > 0 ? 1 : -1;
            this.x += sp * this.dir;
          }
        } else {
          this.x += sp * this.dir;
          if (this.x <= 0) { this.x = 0; this.dir = 1; }
          if (this.x >= maxX) { this.x = maxX; this.dir = -1; }
          if (Math.random() < 0.003) this.dir *= -1;
        }
      }
      this.x = clamp(this.x, 0, maxX);

      if (this.target == null && this.y === 0 && !this.controlled) {
        this.timer--;
        if (this.timer <= 0) this.brain();
      }
      if (this.state === 'sleep' && this.tick % 55 === 0) {
        zs.push({ x: this.x + (this.dir > 0 ? this.w * 0.72 : this.w * 0.2), y: this.top + this.h * 0.45, life: 90, size: 9 + Math.random() * 4 });
      }
      if (this.bubble && --this.bubble.life <= 0) this.bubble = null;
    }
    frame() {
      const s = this.spr;
      if (this.y < 0) return s.walk[2];
      if (this.state === 'walk') return s.walk[Math.floor(this.tick / 8) % 4];
      if (this.state === 'run') return s.walk[Math.floor(this.tick / 4) % 4];
      if (this.state === 'sleep') return s.sleep[Math.floor(this.tick / 50) % 2];
      return this.tick % 200 < 8 ? s.blink : s.sit;
    }
    draw() {
      const rows = this.frame();
      const x0 = this.x, y0 = this.top;
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        for (let c = 0; c < row.length; c++) {
          const col = this.pal[row[c]];
          if (!col) continue;
          const cx = this.dir < 0 ? this.spr.w - 1 - c : c;
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(x0 + cx * scale), Math.round(y0 + r * scale), scale, scale);
        }
      }
    }
    hit(mx, my) {
      return mx >= this.x && mx <= this.x + this.w && my >= this.top - 6 && my <= ground() + 2;
    }
  }

  const cookie = new Cat({
    name: 'Cookie', spr: SPR_COOKIE, pal: PAL_COOKIE, x: 30,
    walkSpeed: 0.45, runSpeed: 1.0,
    dur: { walk: [120, 300], run: [60, 140], sit: [80, 200], sleep: [300, 600] },
  });
  const millie = new Cat({
    name: 'Millie', spr: SPR_MILLIE, pal: PAL_MILLIE, x: 160,
    walkSpeed: 0.22, runSpeed: 0.5,
    dur: { walk: [100, 220], run: [40, 80], sit: [120, 260], sleep: [900, 2000] },
  });
  const cats = [millie, cookie];
  millie.set('sleep', 400);
  cookie.set('walk');

  // ---------- Efeitos ----------
  var hearts = [];
  var zs = [];
  let ball = null;

  function heartsAt(x, y, n = 4) {
    for (let i = 0; i < n; i++) hearts.push({ x: x + rnd(-14, 14), y: y - i * 8, life: 70 + i * 10 });
  }
  function heartsBetween(a, b, n = 3) {
    heartsAt((a.cx + b.cx) / 2 - 8, Math.min(a.top, b.top) - 2, n);
  }

  // ---------- Interações entre os dois ----------
  function visit(a, b, run, cb) {
    const left = b.x - a.w + 3 * scale;
    const right = b.x + b.w - 3 * scale;
    let tx;
    if (left < 0) tx = right;
    else if (right > W - a.w) tx = left;
    else tx = Math.abs(a.x - left) < Math.abs(a.x - right) ? left : right;
    a.goTo(tx, run, () => {
      a.dir = b.cx > a.cx ? 1 : -1;
      cb();
    });
    a.visiting = true;
  }

  function cookieVisitsMillie() {
    visit(cookie, millie, Math.random() < 0.5, () => {
      const r = Math.random();
      if (millie.state === 'sleep') {
        if (r < 0.4) {
          // dorme agarradinho
          cookie.set('sleep', rnd(400, 800));
          heartsBetween(cookie, millie);
          millie.say(Math.random() < 0.15 ? WHISPER : 'prrr...', 160);
        } else if (r < 0.8) {
          // cutuca
          cookie.set('sit', 90);
          cookie.jump(0.5);
          millie.say(pick(['mrrr...', 'zzz... hmpf', '...']));
        } else {
          cookie.set('sit', 80);
          cookie.say('miau!');
          millie.set('sit', 140);
          millie.say('hmpf!');
        }
      } else {
        if (r < 0.5) {
          // lambidinha
          cookie.set('sit', 140);
          millie.set('sit', 140);
          heartsBetween(cookie, millie, 4);
          cookie.say('prrr');
        } else {
          // pula por cima dela
          cookie.say('mrrp!');
          cookie.jump(1.1);
          cookie.set('run', 60);
          cookie.dir = millie.cx > cookie.cx ? 1 : -1;
          millie.say(pick(['hmpf!', 'ai, Cookie...']));
          millie.set('sleep');
        }
      }
    });
  }

  function millieVisitsCookie() {
    visit(millie, cookie, false, () => {
      if (cookie.state === 'sleep') {
        millie.set('sleep', rnd(900, 1600));
        heartsBetween(cookie, millie);
        if (Math.random() < 0.15) cookie.say(WHISPER, 160);
      } else {
        millie.set('sit', 150);
        cookie.set('sit', 150);
        millie.say('prrr');
        cookie.say('mrrp!');
        heartsBetween(cookie, millie, 4);
      }
    });
  }

  cookie.brain = function () {
    const r = Math.random();
    if (this.state === 'sleep') { this.set('sit'); if (Math.random() < 0.5) this.say('*espreguiça*'); return; }
    if (r < 0.25) this.set('walk');
    else if (r < 0.40) { this.set('run'); }
    else if (r < 0.62) cookieVisitsMillie();
    else if (r < 0.78) this.set('sit');
    else if (r < 0.90) { this.set('sit', 60); this.jump(0.8); }
    else this.set('sleep');
  };

  millie.brain = function () {
    const r = Math.random();
    if (this.state === 'sleep') {
      if (r < 0.65) this.set('sleep');
      else { this.set('sit'); this.say('*bocejo*'); }
    } else if (this.state === 'sit') {
      if (r < 0.65) this.set('sleep');
      else if (r < 0.85) millieVisitsCookie();
      else this.set('walk');
    } else {
      this.set(r < 0.7 ? 'sleep' : 'sit');
    }
  };

  // ---------- Bolinha e cursor ----------
  const mouse = { x: 0, y: 0, inside: false };
  let cursorFollow = 0;
  let cursorCooldown = 0;
  let chase = null; // { bats, cooldown }

  function throwBall(x, y) {
    ball = { x, by: Math.min(0, y - ground()), vx: rnd(-1.5, 1.5) * scale * 0.5, vy: 0, life: 900 };
    chase = { bats: 0, max: Math.floor(rnd(3, 7)), cooldown: 0 };
    cookie.controlled = true;
    cookie.visiting = false;
    cursorFollow = 0;
    if (cookie.state === 'sleep') cookie.say('!');
    else cookie.say(pick(['!', 'mrrp!', 'miau!']));
    cookie.state = 'run';
  }

  function updateBall() {
    if (!ball) return;
    const r = 2 * scale;
    ball.vy += G * 0.8;
    ball.by += ball.vy;
    if (ball.by >= 0) {
      ball.by = 0;
      ball.vy = Math.abs(ball.vy) > 1 ? -ball.vy * 0.5 : 0;
      ball.vx *= 0.97;
    }
    ball.x += ball.vx;
    if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > W - r) { ball.x = W - r; ball.vx = -Math.abs(ball.vx) * 0.7; }
    ball.life--;

    if (chase) {
      if (chase.cooldown > 0) chase.cooldown--;
      const near = Math.abs(cookie.cx - ball.x) < cookie.w / 2 + r && ball.by > -6 * scale;
      if (near && chase.cooldown === 0) {
        chase.bats++;
        chase.cooldown = 25;
        const d = ball.x >= cookie.cx ? 1 : -1;
        cookie.dir = d;
        ball.vx = d * rnd(1.5, 3.2) * scale * 0.6;
        ball.vy = -rnd(1, 2.4) * scale * 0.6;
        if (Math.random() < 0.4) cookie.jump(0.6);
        if (chase.bats >= chase.max) {
          chase = null;
          cookie.controlled = false;
          cookie.set('sit', 120);
          cookie.say(pick(['prrr', 'mrrp!', '=^.^=']));
        }
      } else if (cookie.y === 0) {
        const tx = clamp(ball.x - cookie.w / 2, 0, Math.max(0, W - cookie.w));
        if (Math.abs(tx - cookie.x) > scale * 1.5) cookie.goTo(tx, true, () => {});
      }
    }
    if (ball.life <= 0) {
      ball = null;
      if (chase) { chase = null; cookie.controlled = false; cookie.set('sit'); }
    }
  }

  function updateCursorFollow() {
    if (cursorCooldown > 0) cursorCooldown--;
    if (cursorFollow <= 0 || chase) return;
    cursorFollow--;
    if (!mouse.inside || cursorFollow === 0) {
      cursorFollow = 0;
      cookie.controlled = false;
      cookie.set('sit', 100);
      return;
    }
    const tx = clamp(mouse.x - cookie.w / 2, 0, Math.max(0, W - cookie.w));
    if (Math.abs(tx - cookie.x) > scale * 2) cookie.goTo(tx, true, () => {});
    else if (cookie.state !== 'sit') {
      cookie.target = null;
      cookie.state = 'sit';
      cookie.dir = mouse.x > cookie.cx ? 1 : -1;
      if (mouse.y < cookie.top && Math.random() < 0.5) cookie.jump(0.9);
    }
  }

  // Cookie pula por cima da Millie quando passa correndo
  function hopOver() {
    if (cookie.state !== 'run' || cookie.y !== 0 || cookie.visiting) return;
    if (millie.state === 'sleep' && cookie.state === 'sleep') return;
    const ahead = cookie.dir > 0 ? millie.x - (cookie.x + cookie.w) : cookie.x - (millie.x + millie.w);
    if (ahead > -scale * 2 && ahead < scale * 3) {
      if (cookie.target != null) {
        const tc = cookie.target + cookie.w / 2;
        const beyond = cookie.dir > 0 ? tc > millie.cx : tc < millie.cx;
        if (!beyond) return;
      }
      cookie.jump(1.15);
    }
  }

  // ---------- Segredo ----------
  const SECRET = 'te amo 💝';
  const WHISPER = 'zzz... te amo';
  const SECRET_HEART = [
    '.oo...oo.',
    'oppo.oppo',
    'oppppwppo',
    'opppppppo',
    '.opppppo.',
    '..opppo..',
    '...opo...',
    '....o....',
  ];
  let secret = null; // { life }
  let petTimes = [];

  function startSecret() {
    if (secret) return;
    ball = null; chase = null; cursorFollow = 0;
    const mid = W / 2;
    const gap = Math.round(SECRET_HEART[0].length * Math.max(3, scale) / 2) + scale * 2;
    let arrived = 0;
    const both = () => {
      if (++arrived < 2) return;
      cookie.state = 'sit'; millie.state = 'sit';
      cookie.dir = 1; millie.dir = -1;
      secret = { life: 480, t: 0 };
    };
    for (const c of cats) { c.controlled = true; c.visiting = true; c.bubble = null; }
    cookie.goTo(mid - cookie.w - gap, true, both);
    millie.goTo(mid + gap, true, both);
  }

  function updateSecret() {
    if (!secret) return;
    secret.t++;
    if (secret.t % 18 === 0) heartsAt(W / 2 - 8 + rnd(-40, 40), ground() - 30 - rnd(0, 20), 1);
    if (--secret.life <= 0) {
      secret = null;
      for (const c of cats) { c.controlled = false; c.visiting = false; }
      cookie.set('sleep', rnd(400, 700));
      millie.set('sleep', rnd(900, 1500));
      heartsBetween(cookie, millie, 5);
    }
  }

  function drawSecret() {
    if (!secret) return;
    const fade = Math.min(1, secret.t / 30, secret.life / 40);
    const s = Math.max(3, scale) + (Math.floor(secret.t / 20) % 2);
    const hw = SECRET_HEART[0].length * s;
    const top = Math.min(cookie.top, millie.top);
    const x0 = Math.round(W / 2 - hw / 2);
    const y0 = Math.round(top + cookie.h * 0.15);
    const col = { o: '#7a1030', p: '#ff4d7d', w: '#ffd0dc' };
    ctx.globalAlpha = fade;
    for (let r = 0; r < SECRET_HEART.length; r++)
      for (let c = 0; c < SECRET_HEART[r].length; c++) {
        const k = SECRET_HEART[r][c];
        if (col[k]) { ctx.fillStyle = col[k]; ctx.fillRect(x0 + c * s, y0 + r * s, s, s); }
      }
    ctx.font = 'bold 14px sans-serif';
    const tw = ctx.measureText(SECRET).width;
    const ty = Math.max(15, top - 4);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1c1310';
    ctx.strokeText(SECRET, W / 2 - tw / 2, ty);
    ctx.fillStyle = '#fff';
    ctx.fillText(SECRET, W / 2 - tw / 2, ty);
    ctx.globalAlpha = 1;
  }

  // ---------- Desenho ----------
  function drawHeart(x, y, s, alpha) {
    const H = ['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ff5c8a';
    for (let r = 0; r < H.length; r++)
      for (let c = 0; c < H[r].length; c++)
        if (H[r][c] !== '.') ctx.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
    ctx.globalAlpha = 1;
  }

  function drawBall() {
    if (!ball) return;
    const r = 2 * scale;
    const cx = ball.x, cy = ground() - r + ball.by;
    ctx.globalAlpha = Math.min(1, ball.life / 60);
    ctx.fillStyle = '#e8475f';
    ctx.fillRect(Math.round(cx - r), Math.round(cy - r + scale), r * 2, r * 2 - scale * 2);
    ctx.fillRect(Math.round(cx - r + scale), Math.round(cy - r), r * 2 - scale * 2, r * 2);
    ctx.fillStyle = '#ffb3c0';
    ctx.fillRect(Math.round(cx - scale), Math.round(cy - r + scale), scale, scale);
    ctx.globalAlpha = 1;
  }

  function drawBubble(cat, text, yOff) {
    ctx.font = '12px sans-serif';
    const tw = ctx.measureText(text).width;
    const bx = clamp(cat.cx - tw / 2 - 6, 2, Math.max(2, W - tw - 14));
    const by = cat.top - 22 - yOff;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1c1310';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.rect(Math.round(bx) + 0.5, Math.round(by) + 0.5, tw + 12, 17);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c1310';
    ctx.fillText(text, bx + 6, by + 13);
  }

  function render() {
    ctx.clearRect(0, 0, W, Hc);
    ctx.fillStyle = 'rgba(128,128,128,0.18)';
    ctx.fillRect(0, Hc - 4, W, 4);

    const order = cats.slice().sort((a, b) => (a.state === 'sleep' ? -1 : 0) - (b.state === 'sleep' ? -1 : 0) || (a.y < 0) - (b.y < 0));
    for (const c of order) c.draw();
    drawBall();
    drawSecret();

    const fg = getComputedStyle(document.body).color || '#ccc';
    for (const z of zs) {
      ctx.globalAlpha = Math.min(1, z.life / 40);
      ctx.fillStyle = fg;
      ctx.font = `bold ${z.size}px monospace`;
      ctx.fillText('z', z.x, z.y);
      ctx.globalAlpha = 1;
    }
    const hs = Math.max(2, scale - 1);
    for (const h of hearts) drawHeart(h.x, h.y, hs, Math.min(1, h.life / 30));

    // nome ao passar o mouse
    if (mouse.inside) {
      for (const c of cats) {
        if (c.hit(mouse.x, mouse.y) && !c.bubble) {
          ctx.font = 'bold 11px sans-serif';
          const tw = ctx.measureText(c.name).width;
          ctx.fillStyle = fg;
          ctx.fillText(c.name, clamp(c.cx - tw / 2, 2, W - tw - 2), c.top - 6);
        }
      }
    }
    // balões (se os dois falarem ao mesmo tempo e estiverem perto, um sobe)
    const talking = cats.filter((c) => c.bubble);
    talking.forEach((c, i) => {
      const close = talking.length === 2 && Math.abs(talking[0].cx - talking[1].cx) < 90;
      drawBubble(c, c.bubble.text, close && i === 1 ? 20 : 0);
    });
  }

  // ---------- Loop ----------
  function loop() {
    updateSecret();
    updateBall();
    updateCursorFollow();
    hopOver();
    for (const c of cats) c.update();
    for (const h of hearts) { h.y -= 0.6; h.x += Math.sin(h.life / 8) * 0.4; h.life--; }
    for (const z of zs) { z.y -= 0.4; z.x += 0.25; z.life--; }
    hearts = hearts.filter((h) => h.life > 0);
    zs = zs.filter((z) => z.life > 0);
    render();
    requestAnimationFrame(loop);
  }

  // ---------- Carinho ----------
  function pet(c) {
    heartsAt(c.cx - 8, c.top - 4);
    if (c === cookie) {
      if (chase || cursorFollow) return;
      cookie.set('sit', 140);
      cookie.jump(0.7);
      cookie.say(pick(['miau!', 'mrrp!', 'prrr', 'brinca comigo?']));
    } else {
      if (millie.state === 'sleep') {
        millie.say(pick(['prrr... zzz', 'mrrr...', '...prrr']));
        millie.timer += 300; // carinho dá mais sono
      } else {
        millie.say(pick(['prrr', 'prrr...', '*bocejo*']));
        millie.set('sit', 90);
      }
    }
  }

  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ev.clientX - rect.left;
    mouse.y = ev.clientY - rect.top;
    mouse.inside = true;
    // Cookie às vezes resolve caçar o cursor
    if (!chase && !cookie.controlled && cursorFollow === 0 && cursorCooldown === 0 && cookie.state !== 'sleep' && !cookie.visiting) {
      cursorCooldown = 120;
      if (Math.random() < 0.45) {
        cursorFollow = 300;
        cookie.controlled = true;
        cookie.say(pick(['!', '?!']), 60);
      }
    }
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const hitCat = cats.slice().reverse().find((c) => c.hit(mx, my));
    if (secret) return;
    if (hitCat === cookie) {
      const now = Date.now();
      petTimes = petTimes.filter((t) => now - t < 4000).concat(now);
      if (petTimes.length >= 7) { petTimes = []; startSecret(); return; }
    }
    if (hitCat) pet(hitCat);
    else throwBall(mx, my);
  });

  window.addEventListener('message', (ev) => {
    const d = ev.data || {};
    if (d.type === 'pet') { pet(cookie); pet(millie); }
    if (d.type === 'ball') throwBall(W / 2, Hc / 3);
  });

  // ganchos para testes
  window.__cats = { cookie, millie, startSecret, throwBall, cookieVisitsMillie, millieVisitsCookie };

  loop();
})();
