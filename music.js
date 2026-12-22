// Песня играет через официальный плеер YouTube (канал DisneyMusicVEVO).
(() => {
  const VIDEO = 'kXB-Ibr55LI';
  const btn = document.getElementById('musicBtn'), box = document.getElementById('player');
  let player, ready = false, playing = false, touched = false;

  const paint = on => {
    playing = on;
    btn.textContent = on ? '🎵' : '🔇';
    btn.setAttribute('aria-pressed', on);
    box.classList.toggle('singing', on);
  };
  function open() {
    touched = true;
    box.hidden = false;
    window.onYouTubeIframeAPIReady = () => {
      player = new YT.Player('yt', {
        width: '100%', height: '100%', videoId: VIDEO,
        playerVars: { autoplay: 1, playsinline: 1, loop: 1, playlist: VIDEO, rel: 0 },
        events: {
          onReady: e => { ready = true; e.target.setVolume(55); e.target.playVideo(); },
          // если браузер не пустил автозапуск, плеер виден и ждёт нажатия
          onStateChange: e => { if (e.data === 1) paint(true); else if (e.data === 2 || e.data === 0) paint(false); },
          onError: e => { box.dataset.error = e.data; box.hidden = true; btn.hidden = true; },
        },
      });
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { box.hidden = true; btn.hidden = true; };
    document.head.append(s);
  }
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (!touched) return open();
    if (ready) playing ? player.pauseVideo() : player.playVideo();
  });
  // Браузер разрешает звук только после первого нажатия
  document.addEventListener('click', () => { if (!touched) open(); });
})();
