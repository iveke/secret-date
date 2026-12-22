// Песня играет через официальный плеер YouTube (канал DisneyMusicVEVO).
// Пробуем включить сразу. Если браузер запретил звук без касания, показываем тост
// и запускаем песню от первого касания в любом месте страницы.
(() => {
  const VIDEO = 'kXB-Ibr55LI';
  const btn = document.getElementById('musicBtn'), box = document.getElementById('player'), toast = document.getElementById('toast');
  let player, ready = false, playing = false, started = false, wanted = true, failed = false, toastTimer, blockTimer;

  function say(text, ms) {
    clearTimeout(toastTimer);
    toast.textContent = text;
    toast.classList.add('show');
    if (ms) toastTimer = setTimeout(hush, ms);
  }
  function hush() { clearTimeout(toastTimer); toast.classList.remove('show'); }
  function paint(on) {
    playing = on;
    btn.textContent = on ? '🎵' : '🔇';
    btn.setAttribute('aria-pressed', on);
    box.classList.toggle('singing', on);
  }
  function fail(code) {
    failed = true; box.dataset.error = code;
    clearTimeout(blockTimer); hush(); paint(false);
    box.hidden = btn.hidden = true;
  }
  const blocked = () => { if (!started && !failed && wanted) say('🔇 Коснись экрана, и заиграет музыка'); };
  function play() {
    if (!ready || failed) return;
    player.unMute(); player.setVolume(55); player.playVideo();
  }

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('yt', {
      width: '100%', height: '100%', videoId: VIDEO,
      playerVars: { autoplay: 1, playsinline: 1, loop: 1, playlist: VIDEO, rel: 0 },
      events: {
        onReady: () => { ready = true; play(); blockTimer = setTimeout(blocked, 2000); },
        onAutoplayBlocked: blocked,
        onStateChange: e => {
          if (e.data === 1) {
            paint(true);
            if (!started) {
              started = true; clearTimeout(blockTimer);
              // громкость телефона страница узнать не может, поэтому просто напоминаем
              say('🎵 Музыка играет. Не слышно? Включи звук на телефоне', 5000);
            }
          } else if (e.data === 2 || e.data === 0) paint(false);
        },
        onError: e => fail(e.data),
      },
    });
  };
  box.hidden = false;
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => fail('api');
  document.head.append(s);

  btn.addEventListener('click', () => {
    if (!ready) { wanted = !wanted; return; }
    wanted = !playing;
    if (playing) player.pauseVideo(); else play();
  });
  // Первое касание где угодно. Кнопка музыки управляет собой сама.
  const kick = e => {
    if (started || failed) return ['pointerup', 'touchend', 'keydown'].forEach(t => removeEventListener(t, kick, true));
    if (wanted && !btn.contains(e.target)) play();
  };
  ['pointerup', 'touchend', 'keydown'].forEach(t => addEventListener(t, kick, true));
})();
