// «Зефирики» падают сверху, укладываются слоями до верха экрана, затем цикл останавливается.
(() => {
  const FILL_SECONDS = 24;
  const canvas = document.getElementById('critters');
  const ctx = canvas.getContext('2d');
  const settled = document.createElement('canvas'); // уже упавшие: рисуются одной картинкой
  const sctx = settled.getContext('2d');

  const PALETTES = [
    { body: '#b9a3f0', dark: '#6d55b5', belly: '#ece4ff', leaf: '#5fc9a0' }, // сиреневый
    { body: '#ff9d8a', dark: '#c4523f', belly: '#ffe6dc', leaf: '#ffc94d' }, // коралловый
  ];
  const EYES = {
    open: d => `<circle cx="38" cy="54" r="4.5" fill="${d}"/><circle cx="62" cy="54" r="4.5" fill="${d}"/><circle cx="39.5" cy="52.5" r="1.5" fill="#fff"/><circle cx="63.5" cy="52.5" r="1.5" fill="#fff"/>`,
    happy: d => `<path d="M33 56q5-7 10 0M57 56q5-7 10 0" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
    sleep: d => `<path d="M33 53q5 5 10 0M57 53q5 5 10 0" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
    wink: d => `<circle cx="38" cy="54" r="4.5" fill="${d}"/><circle cx="39.5" cy="52.5" r="1.5" fill="#fff"/><path d="M57 55h10" stroke="${d}" stroke-width="3" stroke-linecap="round"/>`,
  };
  const HEART = '<path d="M50 88c-13-9-13-20-5-20 3 0 5 3 5 4 0-1 2-4 5-4 8 0 8 11-5 20z" fill="#e83e78"/>';

  const svg = (p, eyes, heart) => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">
    <path d="M50 24C48 12 38 6 30 9c1 10 10 15 20 15zM50 24c1-10 9-16 18-14 0 9-8 14-18 14z" fill="${p.leaf}" stroke="${p.dark}" stroke-width="2"/>
    <ellipse cx="34" cy="91" rx="10" ry="6" fill="${p.dark}"/><ellipse cx="66" cy="91" rx="10" ry="6" fill="${p.dark}"/>
    <path d="M50 23C68 23 76 34 80 50c4 15 9 41-14 41H34C11 91 16 65 20 50c4-16 12-27 30-27z" fill="${p.body}" stroke="${p.dark}" stroke-width="2.5"/>
    <ellipse cx="50" cy="76" rx="19" ry="13" fill="${p.belly}"/>
    <ellipse cx="29" cy="63" rx="5" ry="3" fill="#ff6f9c" opacity=".6"/><ellipse cx="71" cy="63" rx="5" ry="3" fill="#ff6f9c" opacity=".6"/>
    ${EYES[eyes](p.dark)}<path d="M46 61q4 4 8 0" fill="none" stroke="${p.dark}" stroke-width="2.5" stroke-linecap="round"/>
    ${heart ? HEART : ''}</svg>`;

  const load = src => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = 'data:image/svg+xml,' + encodeURIComponent(src);
  });

  let images = [], sprites = [], items = [], waiting = [], size, clock, last, raf = 0, done = false;

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    for (const [c, k] of [[canvas, ctx], [settled, sctx]]) {
      c.width = W * dpr; c.height = H * dpr; k.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size = Math.max(68, Math.min(104, W / 6));
    sprites = images.map(img => {
      const c = document.createElement('canvas');
      c.width = c.height = Math.ceil(size * dpr);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    });
    const cols = Math.ceil(W / (size * .74)) + 1, stepX = W / (cols - 1);
    const stepY = size * .62, rows = Math.ceil(H / stepY) + 1;
    const rowTime = FILL_SECONDS / rows;
    items = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const y = H - size * .46 - r * stepY + (Math.random() - .5) * size * .12;
      const fall = .55 + .75 * Math.sqrt(Math.max(0, y + size) / H);
      items.push({
        x: (c + (r % 2 ? .5 : 0)) * stepX + (Math.random() - .5) * size * .14, y, fall,
        // время приземления растёт с номером слоя, поэтому верхние не обгоняют нижних
        land: 1.2 + (r + Math.random() * .9) * rowTime,
        rot: (Math.random() - .5) * .6, spin: (Math.random() - .5) * 3,
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
      });
    }
    items.sort((a, b) => a.land - b.land);
  }

  function draw(k, it, y, rot, squash = 0) {
    k.save();
    k.translate(it.x, y + squash * size * .4);
    k.rotate(rot);
    k.scale(1 + squash, 1 - squash);
    k.drawImage(it.sprite, -size / 2, -size / 2, size, size);
    k.restore();
  }

  function present() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.drawImage(settled, 0, 0, innerWidth, innerHeight);
  }

  function finish() {
    for (const it of waiting) draw(sctx, it, it.y, it.rot);
    waiting = [];
    present();
    sprites = []; items = [];
    settled.width = settled.height = 0; // освобождаем память
    done = true; raf = 0;
    canvas.dataset.done = 'true';
  }

  function frame(now) {
    clock += Math.min(.05, Math.max(0, (now - last) / 1000)); // в фоне вкладки пауза, без скачка
    last = now;
    const SQUASH = .22;
    while (waiting.length && clock >= waiting[0].land + SQUASH) {
      const it = waiting.shift();
      draw(sctx, it, it.y, it.rot);
    }
    if (!waiting.length) return finish();
    present();
    for (const it of waiting) {
      const t = (clock - it.land + it.fall) / it.fall;
      if (t <= 0) continue;
      if (t < 1) draw(ctx, it, -size + (it.y + size) * t * t, it.rot + it.spin * (1 - t));
      else draw(ctx, it, it.y, it.rot, .16 * Math.sin(Math.PI * (clock - it.land) / SQUASH));
    }
    raf = requestAnimationFrame(frame);
  }

  function start(instant) {
    cancelAnimationFrame(raf);
    layout();
    waiting = items.slice();
    if (instant) return finish();
    done = false; clock = 0; last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const variants = PALETTES.flatMap(p => [...Object.keys(EYES).map(e => svg(p, e, false)), svg(p, 'happy', true)]);
  Promise.all(variants.map(load)).then(list => {
    images = list;
    start(matchMedia('(prefers-reduced-motion:reduce)').matches);
    let timer, width = innerWidth, height = innerHeight;
    addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // адресная строка на телефоне меняет высоту чуть-чуть: это не повод начинать заново
        if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;
        width = innerWidth; height = innerHeight;
        start(done);
      }, 200);
    });
  });
})();
