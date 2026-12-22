// Оригинальная мелодия укулеле: звук струны считается в браузере, аудиофайла нет.
(() => {
  const btn = document.getElementById('musicBtn');
  const BEAT = 60 / 92;
  const CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 62, 65, 71],
                  [64, 67, 71, 74], [57, 64, 67, 72], [65, 69, 72, 76], [55, 59, 65, 69]];
  const TUNE = [[79, 0], [76, 1.5], [74, 2.5], [72, 0], [76, 2], [77, .5], [74, 2], [71, 1], [74, 3],
                [79, 0], [78, 1], [76, 2.5], [72, 1], [69, 2], [72, .5], [77, 1.5], [76, 3], [74, 0], [67, 2]];
  const BARS = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 7, 7];
  let ac, out, timer, bar = 0, nextAt = 0, on = false;
  const cache = new Map();

  function pluck(midi) { // алгоритм Карплуса — Стронга
    if (cache.has(midi)) return cache.get(midi);
    const rate = ac.sampleRate, n = Math.round(rate / (440 * 2 ** ((midi - 69) / 12)));
    const buf = ac.createBuffer(1, Math.floor(rate * 1.8), rate), d = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < n; i++) d[i] = prev = prev * .55 + (Math.random() * 2 - 1) * .45;
    for (let i = n; i < d.length; i++) d[i] = .4975 * (d[i - n] + d[Math.max(0, i - n - 1)]);
    for (let i = 0, f = rate * .1; i < f; i++) d[d.length - 1 - i] *= i / f;
    cache.set(midi, buf);
    return buf;
  }
  function note(midi, at, vol) {
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = pluck(midi); g.gain.value = vol;
    s.connect(g).connect(out); s.start(at);
  }
  function schedule() {
    while (nextAt < ac.currentTime + 1.5) {
      const chord = CHORDS[bar];
      [[0, 1], [1.5, -1], [2, 1], [3, 1], [3.5, -1]].forEach(([b, dir], i) =>
        (dir > 0 ? chord : [...chord].reverse()).forEach((m, k) =>
          note(m, nextAt + b * BEAT + k * .018, i ? .16 : .24)));
      TUNE.forEach(([m, b], i) => { if (BARS[i] === bar) note(m, nextAt + b * BEAT, .5); });
      nextAt += 4 * BEAT;
      bar = (bar + 1) % CHORDS.length;
    }
  }
  function set(value) {
    on = value;
    btn.textContent = on ? '🎵' : '🔇';
    btn.setAttribute('aria-pressed', on);
    clearInterval(timer);
    if (!on) { if (ac) ac.suspend(); return; }
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = .45; out.connect(ac.destination);
      nextAt = ac.currentTime + .1;
    }
    ac.resume(); schedule();
    timer = setInterval(schedule, 400);
  }
  btn.addEventListener('click', e => { e.stopPropagation(); touched = true; set(!on); });
  // Браузер разрешает звук только после первого нажатия
  let touched = false;
  document.addEventListener('click', () => { if (!touched) { touched = true; set(true); } });
  document.addEventListener('visibilitychange', () => {
    if (!on || !ac) return;
    if (document.hidden) { clearInterval(timer); ac.suspend(); }
    else { ac.resume(); schedule(); timer = setInterval(schedule, 400); }
  });
})();
