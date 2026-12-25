// Cookie & Millie — os dois gatinhos em 3D no painel do VS Code
(function () {
  // ---------- Desenhos (folhas geradas por arte3d/folhas.py) ----------
  // cada folha tem os quadros de uma pose; x e y são o canto em "células", contado do meio do gato e do chão
  const Q = window.GATOS.q, PX = window.GATOS.px;
  const base = document.getElementById('c').dataset.base;
  const imgs = {};
  function sheet(key) {
    if (!Q[key]) return null;
    if (!imgs[key]) { imgs[key] = new Image(); imgs[key].src = base + '/' + key + '.webp'; }
    return imgs[key].complete && imgs[key].naturalWidth ? imgs[key] : null;
  }
  // desenha o quadro i da folha com o meio do gato em (x, y). z = pixels por célula
  function put(key, i, x, y, z, flip) {
    const im = sheet(key), q = Q[key];
    if (!im) return false;
    const k = z / PX;
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, (i % q.c) * (q.w + 2), Math.floor(i / q.c) * (q.h + 2), q.w, q.h, q.x * z, q.y * z, q.w * k, q.h * k);
    ctx.restore();
    return true;
  }
  const now0 = new Date();
  const xmas = now0.getMonth() === 11 && now0.getDate() <= 26;
  const CELLS_W = 34, CELLS_H = 40;

  // ---------- Canvas ----------
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let W = 300, Hc = 150, scale = 3, G = 0.36;
  function resize() {
    const d = window.devicePixelRatio || 1;
    W = window.innerWidth;
    Hc = window.innerHeight;
    canvas.width = Math.round(W * d);
    canvas.height = Math.round(Hc * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    scale = Math.max(1.7, Math.min(4.5, Hc / 58));
    G = scale * 0.12;
  }
  window.addEventListener('resize', resize);
  resize();
  const ground = () => Hc - 3 - 2 * scale;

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
      this.stride = 0;
      this.since = 0;
      this.shown = null;
      this.fade = 1;
    }
    get w() { return CELLS_W * scale; }
    get h() { return CELLS_H * scale; }
    // almofada e caixa só para a Millie
    get spot() { return this === millie && this.y === 0 ? (this.state === 'sleep' ? 'almofada' : this.state === 'loaf' ? 'caixa' : null) : null; }
    get cx() { return this.x + this.w / 2; }
    get top() { return ground() - (this.state === 'sleep' ? (this === millie ? 28 : 21) : this.state === 'loaf' ? 34 : this.h / scale) * scale + this.y; }
    get busy() { return this.target != null; }
    say(t, life = 120) { this.bubble = { text: t, life }; }
    set(state, dur) {
      if (state !== this.state) this.since = this.tick;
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
      const xBefore = this.x;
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
      this.stride += Math.abs(this.x - xBefore) / scale / (this.state === 'run' ? 46 : 12.9);

      if (this.target == null && this.y === 0 && !this.controlled) {
        this.timer--;
        if (this.timer <= 0) this.brain();
      }
      if (this.state === 'sleep' && this.tick % 55 === 0) {
        zs.push({ x: this.cx + this.dir * 16 * scale, y: this.top + this.h * 0.12, life: 90, size: 9 + Math.random() * 4 });
      }
      if (this.bubble && --this.bubble.life <= 0) this.bubble = null;
    }
    // pose e quadro deste instante
    frame() {
      const at = (pose, turns) => { const n = Q[this.id + '-' + pose].n; return [this.id + '-' + pose, ((Math.floor(turns * n) % n) + n) % n]; };
      const t = (this.tick - this.since) / 60;
      if (this.y < 0) return at(this.vy < 0 ? 'jumpUp' : 'jumpDown', 0);
      switch (this.state) {
        case 'walk': return at('walk', this.stride);
        case 'run': return at('run', this.stride);
        case 'sleep': return at('sleep', t / 4.4);
        case 'happy': return at('happy', t / 1.8);
        case 'groom': return at('groom', t);
        case 'play': return at('play', t / 0.8);
        case 'loaf': return at('loaf', t / 4.6);
        case 'stretch': return at('stretch', Math.min(0.95, 0.12 + t / 2));
        default: return at('sit', t / 4);
      }
    }
    draw() {
      const [key, i] = this.frame(), flip = this.dir < 0, x = this.cx, spot = this.spot;
      if (this.shown && this.shown[0] !== key) { this.old = [this.shown[0], this.shown[1], flip]; this.fade = 0; }
      this.shown = [key, i, flip];
      this.fade = Math.min(1, this.fade + 0.12);
      const fl = ground(), y = fl + this.y - (spot === 'almofada' ? 6.9 : spot === 'caixa' ? 3.4 : 0) * scale;
      if (spot === 'almofada') put('almofada', 0, x + this.dir * scale, fl + 0.8 * scale, scale * 1.3, flip);
      if (spot === 'caixa') put('caixa-tras', 0, x, fl, scale * 1.2, false);
      const one = (k, n, f) => { const ok = put(k, n, x, y, scale, f); if (xmas) put(k + '-gorro', n, x, y, scale, f); return ok; };
      if (this.fade < 1 && this.old) { ctx.globalAlpha = 1 - this.fade * this.fade; one(...this.old); ctx.globalAlpha = Math.min(1, this.fade * 1.6); }
      const ok = one(key, i, flip);
      if (!ok && this.old) { ctx.globalAlpha = 1; one(...this.old); }
      ctx.globalAlpha = 1;
      if (spot === 'caixa') put('caixa-frente', 0, x, fl, scale * 1.2, false);
    }
    hit(mx, my) {
      return mx >= this.x && mx <= this.x + this.w && my >= this.top - 6 && my <= ground() + 2;
    }
  }

  const cookie = new Cat({
    name: 'Cookie', id: 'cookie', x: 30,
    walkSpeed: 0.45, runSpeed: 1.0,
    dur: { walk: [120, 300], run: [60, 140], sit: [120, 300], groom: [180, 360], happy: [120, 160], stretch: [100, 110], sleep: [600, 1200] },
  });
  const millie = new Cat({
    name: 'Millie', id: 'millie', x: 160,
    walkSpeed: 0.22, runSpeed: 0.5,
    dur: { walk: [100, 220], run: [40, 80], sit: [160, 320], groom: [240, 420], happy: [150, 200], stretch: [100, 110], loaf: [500, 1100], sleep: [900, 2000] },
  });
  const cats = [millie, cookie];
  for (const c of ['cookie', 'millie']) for (const p of ['sit', 'walk', 'run', 'sleep', 'happy', 'jumpUp', 'jumpDown', 'stretch', 'play', 'groom']) { sheet(c + '-' + p); if (xmas) sheet(c + '-' + p + '-gorro'); }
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
    const near = b.spot === 'caixa' ? -4 : 1;
    const left = b.x - a.w + near * scale;
    const right = b.x + b.w - near * scale;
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
          cookie.set('play', 90);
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
          cookie.set('happy', 160);
          millie.dir = cookie.cx > millie.cx ? 1 : -1;
          millie.set('happy', 160);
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
        cookie.dir = millie.cx > cookie.cx ? 1 : -1;
        millie.set('happy', 170);
        cookie.set('happy', 170);
        millie.say('prrr');
        cookie.say('mrrp!');
        heartsBetween(cookie, millie, 4);
      }
    });
  }

  // não parar em cima um do outro: quem está por cima dá uns passos para o lado
  function makeRoom(a, b) {
    if (a.visiting || Math.abs(a.cx - b.cx) > 30 * scale || W < 80 * scale) return false;
    const d = a.cx < b.cx ? -1 : 1, want = b.x + d * 38 * scale, ok = want >= 0 && want <= W - a.w;
    a.goTo(ok ? want : b.x - d * 38 * scale, false, () => a.set('sit'));
    return true;
  }

  cookie.brain = function () {
    if (makeRoom(this, millie)) return;
    const r = Math.random();
    if (this.state === 'sleep') { this.set('stretch'); if (Math.random() < 0.5) this.say('miaaau'); return; }
    if (r < 0.25) this.set('walk');
    else if (r < 0.40) { this.set('run'); }
    else if (r < 0.62) cookieVisitsMillie();
    else if (r < 0.74) this.set('sit');
    else if (r < 0.86) this.set('groom');
    else if (r < 0.92) { this.set('sit', 60); this.jump(0.8); }
    else this.set('sleep');
  };

  millie.brain = function () {
    const r = Math.random();
    if (this.state === 'sleep') {
      if (r < 0.65) this.set('sleep');
      else { this.set('stretch'); this.say('*bocejo*'); }
    } else if (this.state === 'sit' || this.state === 'happy') {
      if (r < 0.4) this.set('sleep');
      else if (r < 0.62) this.set('loaf');
      else if (r < 0.7) this.set('groom');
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
    const r = 2.7 * scale;
    ball.vy += G * 0.8;
    ball.by += ball.vy;
    if (ball.by >= 0) {
      ball.by = 0;
      ball.vy = Math.abs(ball.vy) > 1 ? -ball.vy * 0.5 : 0;
      ball.vx *= 0.97;
    }
    ball.x += ball.vx;
    ball.turn = (ball.turn || 0) + ball.vx / (2 * Math.PI * r);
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
        cookie.set('play', 60);
        if (chase.bats >= chase.max) {
          chase = null;
          cookie.controlled = false;
          cookie.set('sit', 120);
          cookie.say(pick(['prrr', 'mrrp!', '=^.^=']));
        }
      } else if (cookie.y === 0 && chase.cooldown < 6) {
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
    else if (cookie.state !== 'play') {
      cookie.target = null;
      cookie.state = 'play';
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
  let secret = null; // { life }
  let petTimes = [];

  function startSecret() {
    if (secret) return;
    ball = null; chase = null; cursorFollow = 0;
    const mid = W / 2;
    const gap = -4 * scale;
    let arrived = 0;
    const both = (c) => {
      c.state = 'sit'; // quem chega primeiro espera sentado
      if (++arrived < 2) return;
      cookie.state = 'happy'; millie.state = 'happy';
      cookie.dir = 1; millie.dir = -1;
      secret = { life: 480, t: 0 };
    };
    for (const c of cats) { c.controlled = true; c.visiting = true; c.bubble = null; }
    cookie.goTo(mid - cookie.w - gap, true, () => both(cookie));
    millie.goTo(mid + gap, true, () => both(millie));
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
    const beat = 1 + 0.06 * Math.sin(secret.t / 9), top = Math.min(cookie.top, millie.top);
    ctx.globalAlpha = fade;
    put('coracao', 0, W / 2, ground() - (xmas ? 40 : 38) * scale + 6 * scale * (beat - 1), scale * 0.62 * beat, false);
    ctx.font = 'bold 14px sans-serif';
    const tw = ctx.measureText(SECRET).width;
    const ty = Math.max(15, top - 8 * scale);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1c1310';
    ctx.strokeText(SECRET, W / 2 - tw / 2, ty);
    ctx.fillStyle = '#fff';
    ctx.fillText(SECRET, W / 2 - tw / 2, ty);
    ctx.globalAlpha = 1;
  }

  // ---------- Desenho ----------
  function drawHeart(x, y, s, alpha) {
    ctx.globalAlpha = Math.max(0, alpha);
    put('coracao', 0, x + 8, y + 8, s, false);
    ctx.globalAlpha = 1;
  }

  function drawBall() {
    if (!ball) return;
    const n = Q.bola.n, i = ((Math.floor((ball.turn || 0) * n) % n) + n) % n;
    ctx.globalAlpha = Math.min(1, ball.life / 60);
    put('bola', i, ball.x, ground() + ball.by, scale, false);
    ctx.globalAlpha = 1;
  }

  function drawBubble(cat, text, yOff) {
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width, bw = tw + 18;
    const bx = clamp(cat.cx - bw / 2, 2, Math.max(2, W - bw - 2)), by = Math.max(2, cat.top - 25 - yOff - (xmas ? 3 * scale : 0));
    const tip = clamp(cat.cx, bx + 14, bx + bw - 14);
    ctx.save();
    ctx.shadowColor = 'rgba(20,12,24,0.35)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 21, 10);
    ctx.moveTo(tip - 5, by + 20);
    ctx.lineTo(tip + 5, by + 20);
    ctx.lineTo(tip, by + 27);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3a2822';
    ctx.fillText(text, bx + 9, by + 15);
  }

  function render() {
    ctx.clearRect(0, 0, W, Hc);

    const order = cats.slice().sort((a, b) => (a.state === 'sleep' ? -1 : 0) - (b.state === 'sleep' ? -1 : 0) || (a.y < 0) - (b.y < 0));
    for (const c of order) c.draw();
    drawBall();
    drawSecret();

    const fg = getComputedStyle(document.body).color || '#ccc';
    for (const z of zs) {
      ctx.globalAlpha = Math.min(1, z.life / 40);
      ctx.fillStyle = fg;
      ctx.font = `bold ${z.size + scale}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText('z', z.x, z.y);
      ctx.globalAlpha = 1;
    }
    const hs = Math.max(0.7, scale * 0.3);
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
      cookie.set('happy', 150);
      if (Math.random() < 0.3) cookie.jump(0.7);
      cookie.say(pick(['miau!', 'mrrp!', 'prrr', 'brinca comigo?']));
    } else {
      if (millie.state === 'sleep') {
        millie.say(pick(['prrr... zzz', 'mrrr...', '...prrr']));
        millie.timer += 300; // carinho dá mais sono
      } else {
        millie.say(pick(['prrr', 'prrr...', '*bocejo*']));
        millie.set(millie.state === 'loaf' ? 'loaf' : 'happy', 170);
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
