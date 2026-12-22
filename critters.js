// «Зефирики» падают сверху, укладываются слоями до верха экрана, затем цикл останавливается.
(() => {
  const FILL_SECONDS = 24;
  const canvas = document.getElementById('critters');
  const ctx = canvas.getContext('2d');
  const settled = document.createElement('canvas'); // уже упавшие: рисуются одной картинкой
  const sctx = settled.getContext('2d');

  const PALETTES = [
    { hi: '#d9c9ff', body: '#a98bf0', dark: '#4b3591', belly: '#f3edff', leaf: '#5fd3a4' }, // сиреневый
    { hi: '#ffc9bb', body: '#ff8b78', dark: '#9c3527', belly: '#fff0e8', leaf: '#ffce4f' }, // коралловый
  ];
  const eye = (x, d) => `<ellipse cx="${x}" cy="50" rx="7" ry="8.5" fill="${d}"/><circle cx="${x + 2.5}" cy="46.5" r="2.8" fill="#fff"/><circle cx="${x - 2.5}" cy="53.5" r="1.4" fill="#fff"/>`;
  const arc = (x, d) => `<path d="M${x - 7} 52q7-9 14 0" fill="none" stroke="${d}" stroke-width="3.2" stroke-linecap="round"/>`;
  const EYES = {
    open: d => eye(36, d) + eye(64, d),
    happy: d => arc(36, d) + arc(64, d),
    wink: d => eye(36, d) + arc(64, d),
  };
  const HEART = '<path d="M50 91c-15-10-15-22-6-22 3 0 6 3 6 5 0-2 3-5 6-5 9 0 9 12-6 22z" fill="#e83e78" stroke="#9d1c4b" stroke-width="1.5"/>';
  const UKULELE = '<g transform="rotate(-24 50 80)" stroke="#6b3d14" stroke-width="2"><rect x="58" y="76.500" width="35" height="6" rx="2" fill="#8a5220"/><rect x="90" y="74" width="9" height="11" rx="2.500" fill="#6b3d14"/><path d="M28 79.500c0-10 12-13 19-8 5 3 8 1 12 2 8 2 8 11 0 13-4 1-7-1-12 2-7 4-19 1-19-9z" fill="#e8a552"/><circle cx="49" cy="79.500" r="4" fill="#6b3d14"/><path d="M34 78.500h60M34 81h60" stroke="#fff6e0" stroke-width=".7"/></g>';

  const svg = (p, eyes, prop = '') => {
    const arms = prop === UKULELE
      ? `<ellipse cx="33" cy="76" rx="6" ry="5" fill="${p.body}"/><ellipse cx="76" cy="69" rx="6" ry="5" fill="${p.body}"/>`
      : prop ? `<ellipse cx="35" cy="78" rx="7" ry="5" fill="${p.body}"/><ellipse cx="65" cy="78" rx="7" ry="5" fill="${p.body}"/>` : '';
    const up = prop ? '' : `<ellipse cx="13" cy="56" rx="6" ry="10" transform="rotate(-38 13 56)" fill="${p.body}"/><ellipse cx="87" cy="56" rx="6" ry="10" transform="rotate(38 87 56)" fill="${p.body}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 100 100"><defs><radialGradient id="g" cx=".35" cy=".25" r=".9"><stop stop-color="${p.hi}"/><stop offset=".65" stop-color="${p.body}"/></radialGradient></defs>
    <g stroke="${p.dark}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M50 22C47 10 37 3 28 6c1 11 11 16 22 16zM50 22c1-11 10-18 20-15 0 10-9 15-20 15z" fill="${p.leaf}"/>${up}
      <ellipse cx="35" cy="92" rx="11" ry="6" fill="${p.body}"/><ellipse cx="65" cy="92" rx="11" ry="6" fill="${p.body}"/>
      <path d="M50 20C70 20 79 32 83 50c4 18 5 41-17 41H34C12 91 13 68 17 50c4-18 13-30 33-30z" fill="url(#g)"/></g>
    <ellipse cx="50" cy="78" rx="20" ry="11" fill="${p.belly}"/><ellipse cx="33" cy="31" rx="7" ry="4" transform="rotate(-35 33 31)" fill="#fff" opacity=".55"/>
    <ellipse cx="25" cy="61" rx="5.500" ry="3.500" fill="#ff5c8f" opacity=".55"/><ellipse cx="75" cy="61" rx="5.500" ry="3.500" fill="#ff5c8f" opacity=".55"/>
    ${EYES[eyes](p.dark)}<path d="M42 58q8 2 16 0c0 12-16 12-16 0z" fill="#7a1f3d" stroke="${p.dark}" stroke-width="2" stroke-linejoin="round"/><path d="M45.500 65q4.500-4 9 0-4.500 3.500-9 0z" fill="#ff8fa9"/>
    ${prop}<g stroke="${p.dark}" stroke-width="2.200">${arms}</g></svg>`;
  };
  document.querySelector('.singer').src = 'data:image/svg+xml,' + encodeURIComponent(svg(PALETTES[1], 'happy', UKULELE));

  const load = src => new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = 'data:image/svg+xml,' + encodeURIComponent(src);
  });

  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SQUASH = .22, ZOOM = 1.4, BURST = 4, MAX_FLYERS = 24;
  let images = [], sprites = [], items = [], size, clock = 0, last, raf = 0, done = false;
  let hovered = null, dirty = false, baked = -1; // baked: самый верхний номер на готовой картинке

  const pick = () => Math.floor(Math.random() * images.length);

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    for (const [c, k] of [[canvas, ctx], [settled, sctx]]) {
      c.width = W * dpr; c.height = H * dpr; k.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size = Math.max(68, Math.min(104, W / 6));
    sprites = images.map(img => {
      const c = document.createElement('canvas');
      c.width = c.height = Math.ceil(size * dpr * ZOOM); // запас, чтобы увеличение было чётким
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    });
    const cols = Math.ceil(W / (size * .74)) + 1, stepX = W / (cols - 1);
    const stepY = size * .62, rows = Math.ceil(H / stepY) + 1;
    const rowTime = FILL_SECONDS / rows;
    items = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const y = H - size * .46 - r * stepY + (Math.random() - .5) * size * .12;
      items.push({
        x: (c + (r % 2 ? .5 : 0)) * stepX + (Math.random() - .5) * size * .14, y, cy: -size,
        fall: .55 + .75 * Math.sqrt(Math.max(0, y + size) / H),
        // время приземления растёт с номером слоя, поэтому верхние не обгоняют нижних
        land: 1.2 + (r + Math.random() * .9) * rowTime,
        rot: (Math.random() - .5) * .6, spin: (Math.random() - .5) * 3,
        kind: pick(), rest: false, zoom: 1,
      });
    }
    items.sort((a, b) => a.land - b.land);
  }

  function draw(k, it, y, rot, squash = 0) {
    k.save();
    k.translate(it.x, y + squash * size * .4);
    k.rotate(rot);
    k.scale((1 + squash) * it.zoom, (1 - squash) * it.zoom);
    k.drawImage(sprites[it.kind], -size / 2, -size / 2, size, size);
    k.restore();
  }

  // Лежит спокойно: такая штучка нарисована на готовой картинке
  const still = it => it.rest && it !== hovered && it.zoom === 1;

  function bake() {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    baked = -1;
    items.forEach((it, n) => { if (still(it)) { draw(sctx, it, it.y, it.rot); baked = n; } });
    dirty = false;
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); // в фоне вкладки пауза, без скачка
    clock += dt; last = now;
    let busy = false;
    const moving = [];
    items.forEach((it, n) => {
      if (!it.rest) {
        busy = true;
        if (clock >= it.land + SQUASH) {
          it.rest = true; it.cy = it.y;
          if (it === hovered || n < baked) dirty = true;
          else if (!dirty) { draw(sctx, it, it.y, it.rot); baked = n; }
        } else moving.push(it);
      }
      const goal = it === hovered ? ZOOM : 1;
      if (it.zoom !== goal) {
        busy = true;
        it.zoom += (goal - it.zoom) * Math.min(1, dt * 14);
        if (Math.abs(it.zoom - goal) < .01) { it.zoom = goal; if (goal === 1) dirty = true; }
      }
    });
    if (dirty) bake();
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.drawImage(settled, 0, 0, innerWidth, innerHeight);
    for (const it of items) if (it.rest && it !== hovered && it.zoom !== 1) draw(ctx, it, it.y, it.rot);
    for (const it of moving) {
      const t = (clock - it.land + it.fall) / it.fall;
      if (t <= 0) continue;
      it.cy = t < 1 ? -size + (it.y + size) * t * t : it.y;
      if (t < 1) draw(ctx, it, it.cy, it.rot + it.spin * (1 - t));
      else draw(ctx, it, it.y, it.rot, .16 * Math.sin(Math.PI * (clock - it.land) / SQUASH));
    }
    if (hovered && hovered.rest) draw(ctx, hovered, hovered.y, hovered.rot);
    if (!busy && !done) { done = true; canvas.dataset.done = 'true'; }
    raf = busy ? requestAnimationFrame(frame) : 0; // всё лежит: цикл останавливается
  }

  function wake() {
    if (raf || !items.length) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function start(instant) {
    cancelAnimationFrame(raf); raf = 0;
    hovered = null; baked = -1; dirty = true; clock = 0; done = false;
    layout();
    if (instant) for (const it of items) { it.rest = true; it.cy = it.y; }
    wake();
  }

  // ---------- Наведение и клик ----------
  // Фон ловит события только там, где нет карточки, плеера и кнопок
  const onBackground = e => e.target === document.body || e.target === document.documentElement;
  function at(x, y) {
    for (let n = items.length - 1; n >= 0; n--) {
      const it = items[n];
      if (Math.hypot(it.x - x, it.cy - y) < size * .42) return it;
    }
    return null;
  }
  function hover(it) {
    if (it === hovered) return;
    hovered = it; dirty = true;
    document.body.style.cursor = it ? 'pointer' : '';
    wake();
  }

  function fly(it, delay) {
    if (document.querySelectorAll('.flyer').length >= MAX_FLYERS) return;
    const big = size * 5, img = new Image();
    img.src = images[it.kind].src; img.alt = ''; img.className = 'flyer';
    img.style.cssText = `width:${big}px;height:${big}px;left:${it.x - big / 2}px;top:${it.cy - big / 2}px`;
    document.body.append(img);
    const side = Math.random() < .5 ? -1 : 1;
    const dx = (innerWidth / 2 - it.x) * .55 + side * Math.random() * innerWidth * .18;
    const dy = (innerHeight / 2 - it.cy) * .55;
    const step = (x, y, s, r, opacity) => ({ transform: `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`, opacity });
    const r0 = it.rot * 180 / Math.PI;
    img.animate([
      { ...step(0, 0, .2, r0, 1), easing: 'cubic-bezier(.2,.8,.4,1)' },
      { ...step(dx * .25, dy * .25 - size * 1.3, .34, r0 + side * 40, 1), offset: .35, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { ...step(dx * .8, dy * .8, .85, r0 + side * 110, .95), offset: .82 },
      step(dx, dy, 1.25, r0 + side * 150, 0),
    ], { duration: 1050, delay, fill: 'both' }).onfinish = () => img.remove();
  }

  function pop(it) {
    // вместе с выбранной штучкой выпрыгивают ближайшие соседи
    const group = items.filter(o => o.rest || o === it)
      .map(o => [Math.hypot(o.x - it.x, o.cy - it.cy), o])
      .filter(([d]) => d < size * 1.5).sort((a, b) => a[0] - b[0]).slice(0, BURST).map(([, o]) => o);
    hover(null);
    group.forEach((o, n) => {
      if (!calm) fly(o, n * 70);
      o.kind = pick(); o.zoom = 1; // на это место сверху падает новая
      if (!calm) { o.rest = false; o.cy = -size; o.land = clock + .35 + n * .16 + o.fall; o.spin = (Math.random() - .5) * 3; }
    });
    dirty = true;
    wake();
  }

  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hover(onBackground(e) ? at(e.clientX, e.clientY) : null); });
  document.documentElement.addEventListener('pointerleave', () => hover(null));
  let down = null;
  addEventListener('pointerdown', e => { down = e.isPrimary && e.button === 0 && onBackground(e) ? [e.clientX, e.clientY] : null; });
  addEventListener('pointercancel', () => { down = null; }); // палец прокручивает страницу
  addEventListener('pointerup', e => {
    if (!down || !onBackground(e) || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return;
    down = null;
    const it = at(e.clientX, e.clientY);
    if (it) pop(it);
  });

  // Фон: сердца, гибискусы и укулеле
  const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 100 100">${body}</svg>`;
  const heart = (fill, dark, hi) => wrap(`<path d="M50 92C8 64 2 42 8 26 15 8 40 6 50 27 60 6 85 8 92 26c6 16 0 38-42 66z" fill="${fill}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/><path d="M19 38c-1-10 5-17 13-18" fill="none" stroke="${hi}" stroke-width="6" stroke-linecap="round"/>`);
  const flower = (fill, dark, core) => wrap([0, 72, 144, 216, 288].map(a => `<path d="M50 52C28 40 26 12 42 7q8 5 16 0c16 5 14 33-8 45z" transform="rotate(${a} 50 52)" fill="${fill}" stroke="${dark}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 44V22" transform="rotate(${a} 50 52)" stroke="${dark}" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>`).join('') + `<circle cx="50" cy="52" r="9" fill="${core}"/><path d="M50 52 68 34" stroke="#ffd84d" stroke-width="5" stroke-linecap="round"/><g fill="#ffb300"><circle cx="69" cy="33" r="3.500"/><circle cx="64" cy="32" r="2.500"/><circle cx="70" cy="39" r="2.500"/></g>`);
  const ukulele = wrap('<g transform="rotate(-40 50 50)" stroke="#6b3d14" stroke-width="2.500" stroke-linejoin="round"><rect x="52" y="45" width="42" height="10" rx="2" fill="#8a5220"/><rect x="91" y="41" width="13" height="18" rx="4" fill="#6b3d14"/><path d="M-2 50c0-19 20-25 32-15 8 6 13 1 21 4 13 4 13 18 0 22-8 3-13-2-21 4-12 10-32 4-32-15z" fill="#eba94f"/><circle cx="37" cy="50" r="7" fill="#6b3d14"/><path d="M10 42v16" stroke-width="4"/><path d="M10 47h84M10 50h84M10 53h84" stroke="#fff6e0" stroke-width="1"/></g>');
  const variants = [
    heart('#4d9bff', '#1d56b8', '#cfe5ff'), heart('#ff5fa8', '#b81f68', '#ffd6e8'),
    heart('#8cc8ff', '#2b7de9', '#fff'), heart('#ff9cc8', '#e0438a', '#fff'),
    flower('#ff6fae', '#b3246a', '#a0134f'), flower('#5fb4ff', '#1f62c4', '#1b4a9c'), ukulele,
  ];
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
