// Gatinho — pet pixel art para o VS Code
(function () {
  const PAL = {
    o: '#2b1d14', // contorno
    f: '#f0a050', // pelo
    d: '#c47a35', // listras
    w: '#fff3e0', // branco
    p: '#ff8fa8', // nariz
    e: '#1a1a1a', // olho
    k: '#2b1d14', // olho fechado
  };

  const F = {
    walk1: [
      '..............o..o..',
      '.............ofoofo.',
      '.............offffo.',
      '............offffffo',
      '............offefefo',
      '.o..........offfwpwo',
      'ofo.oooooooooffwwwo.',
      'ofo.offfffffffffffo.',
      '.offfffdffdfffffwo..',
      '..oofffdffdffffwwo..',
      '....offffffffffwwo..',
      '....offoooooooffo...',
      '....ofo.......ofo...',
      '....oo........oo....',
    ],
    walk2: [
      '..............o..o..',
      '.............ofoofo.',
      '.............offffo.',
      '............offffffo',
      '............offefefo',
      '.o..........offfwpwo',
      'ofo.oooooooooffwwwo.',
      'ofo.offfffffffffffo.',
      '.offfffdffdfffffwo..',
      '..oofffdffdffffwwo..',
      '....offffffffffwwo..',
      '....offoooooooffo...',
      '.....ofo.....ofo....',
      '.....oo......oo.....',
    ],
    sit: [
      '..............o..o..',
      '.............ofoofo.',
      '.............offffo.',
      '............offffffo',
      '............offefefo',
      '............offfwpwo',
      '...........offffwwwo',
      '..........offffwwwo.',
      '........offffffwwo..',
      '........ofdffdffwo..',
      '.......offdffdfffo..',
      '..ooo..offffffffwo..',
      '.offfooofffffffwwfo.',
      '..ooooooooooooooooo.',
    ],
    blink: null, // gerado a partir de sit
    sleep1: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '............o..o....',
      '...........ofoofo...',
      '....ooooooofffffo...',
      '...offffffffffkfkfo.',
      '..offdffdfffffwpwfo.',
      '..offffffffffffwwfo.',
      '..oddddddddfffffffo.',
      '...ooooooooooooooo..',
    ],
  };
  F.blink = F.sit.map((r, i) => (i === 4 ? '............offkfkfo' : r));
  // respiração: o corpo sobe 1px
  F.sleep2 = F.sleep1.slice(1).concat(['....................']);
  F.sleep2[12] = F.sleep1[12];
  F.sleep2[13] = F.sleep1[13];
  F.sleep2[11] = F.sleep1[11];

  const SW = 20, SH = 14;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let scale = 3;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    scale = Math.max(2, Math.min(5, Math.floor(canvas.height / 30)));
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSprite(rows, x, y, flip) {
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const col = PAL[row[c]];
        if (!col) continue;
        const cx = flip ? SW - 1 - c : c;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(x + cx * scale), Math.round(y + r * scale), scale, scale);
      }
    }
  }

  const cat = {
    x: 20,
    dir: 1,
    state: 'walk',
    timer: 120,
    target: null,
    tick: 0,
  };
  const hearts = [];
  const zs = [];
  let bubble = null;

  const MEOWS = ['miau!', 'prrr...', 'miau~', 'mrrp?', '=^.^='];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function setState(s) {
    cat.state = s;
    if (s === 'walk') cat.timer = 120 + Math.random() * 240;
    if (s === 'sit') cat.timer = 120 + Math.random() * 200;
    if (s === 'sleep') cat.timer = 400 + Math.random() * 600;
  }

  function catWidth() { return SW * scale; }
  function catY() { return canvas.height - SH * scale - 4; }

  function update() {
    cat.tick++;
    const maxX = Math.max(0, canvas.width - catWidth());

    if (cat.state === 'walk') {
      const speed = scale * 0.35;
      if (cat.target != null) {
        const diff = cat.target - cat.x;
        cat.dir = diff >= 0 ? 1 : -1;
        if (Math.abs(diff) <= speed) {
          cat.x = cat.target;
          cat.target = null;
          setState('sit');
        } else {
          cat.x += speed * cat.dir;
        }
      } else {
        cat.x += speed * cat.dir;
        if (cat.x <= 0) { cat.x = 0; cat.dir = 1; }
        if (cat.x >= maxX) { cat.x = maxX; cat.dir = -1; }
        if (Math.random() < 0.004) cat.dir *= -1;
      }
    }
    cat.x = Math.min(Math.max(cat.x, 0), maxX);

    if (cat.target == null) {
      cat.timer--;
      if (cat.timer <= 0) {
        const r = Math.random();
        if (cat.state === 'walk') setState(r < 0.7 ? 'sit' : 'sleep');
        else if (cat.state === 'sit') setState(r < 0.75 ? 'walk' : 'sleep');
        else setState('sit');
      }
    }

    if (cat.state === 'sleep' && cat.tick % 50 === 0) {
      zs.push({ x: cat.x + (cat.dir > 0 ? 14 : 6) * scale, y: catY() + 5 * scale, life: 90, size: 10 + Math.random() * 4 });
    }

    for (const h of hearts) { h.y -= 0.6; h.x += Math.sin(h.life / 8) * 0.4; h.life--; }
    for (const z of zs) { z.y -= 0.4; z.x += 0.25; z.life--; }
    for (let i = hearts.length - 1; i >= 0; i--) if (hearts[i].life <= 0) hearts.splice(i, 1);
    for (let i = zs.length - 1; i >= 0; i--) if (zs[i].life <= 0) zs.splice(i, 1);
    if (bubble) { bubble.life--; if (bubble.life <= 0) bubble = null; }
  }

  function drawHeart(x, y, s, alpha) {
    const H = ['.pp.pp.', 'ppppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ff5c8a';
    for (let r = 0; r < H.length; r++)
      for (let c = 0; c < H[r].length; c++)
        if (H[r][c] !== '.') ctx.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // chão
    ctx.fillStyle = 'rgba(128,128,128,0.18)';
    ctx.fillRect(0, canvas.height - 4, canvas.width, 4);

    let frame;
    if (cat.state === 'walk') frame = Math.floor(cat.tick / 10) % 2 ? F.walk2 : F.walk1;
    else if (cat.state === 'sit') frame = cat.tick % 180 < 8 ? F.blink : F.sit;
    else frame = Math.floor(cat.tick / 45) % 2 ? F.sleep2 : F.sleep1;

    drawSprite(frame, cat.x, catY(), cat.dir < 0);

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

    if (bubble) {
      ctx.font = '12px sans-serif';
      const tw = ctx.measureText(bubble.text).width;
      const bx = Math.min(Math.max(cat.x + catWidth() / 2 - tw / 2 - 6, 2), canvas.width - tw - 14);
      const by = catY() - 24;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#2b1d14';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.rect(bx + 0.5, by + 0.5, tw + 12, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2b1d14';
      ctx.fillText(bubble.text, bx + 6, by + 13);
    }
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = ev.clientX - rect.left;
    const my = ev.clientY - rect.top;
    const onCat = mx >= cat.x && mx <= cat.x + catWidth() && my >= catY() - 10;
    if (onCat) {
      // carinho!
      cat.target = null;
      setState('sit');
      bubble = { text: pick(MEOWS), life: 110 };
      for (let i = 0; i < 4; i++)
        hearts.push({ x: cat.x + catWidth() / 2 - 10 + (Math.random() * 30 - 15), y: catY() - 4 - i * 8, life: 70 + i * 10 });
    } else {
      // anda até onde você clicou
      cat.target = Math.min(Math.max(mx - catWidth() / 2, 0), Math.max(0, canvas.width - catWidth()));
      cat.state = 'walk';
    }
  });

  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'pet') {
      setState('sit');
      bubble = { text: pick(MEOWS), life: 110 };
      for (let i = 0; i < 4; i++)
        hearts.push({ x: cat.x + catWidth() / 2 - 10 + (Math.random() * 30 - 15), y: catY() - 4 - i * 8, life: 70 + i * 10 });
    }
  });

  setState('walk');
  loop();
})();
