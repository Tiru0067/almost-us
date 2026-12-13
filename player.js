(() => {
  const audio = document.querySelector('#track');
  const status = document.querySelector('#audio-status');
  const fileLabel = document.querySelector('#preview-label');
  const file = document.querySelector('#preview-file');
  const share = document.querySelector('#share');
  const shareStatus = document.querySelector('#share-status');
  const manualLabel = document.querySelector('#manual-label');
  const manualLink = document.querySelector('#manual-link');
  let previewUrl;
  let hasLoaded = false;

  const showAudioIssue = () => {
    hasLoaded = false;
    status.textContent = 'Song file not loaded. Add assets/almost_us.mp3 or choose it from this device to test.';
    status.hidden = false;
    fileLabel.hidden = false;
  };
  audio.addEventListener('error', showAudioIssue);
  audio.addEventListener('loadedmetadata', () => {
    hasLoaded = true;
    status.textContent = previewUrl ? 'Playing from a local file preview. Nothing was uploaded.' : '';
    status.hidden = !previewUrl;
    fileLabel.hidden = !previewUrl;
  });
  if (audio.error) showAudioIssue();
  if (audio.readyState >= 1) hasLoaded = true;
  // Let listeners recover if their browser defers loading metadata.
  audio.addEventListener('stalled', () => {
    if (!hasLoaded) showAudioIssue();
  });
  file.addEventListener('change', () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(chosen);
    audio.src = previewUrl;
    audio.load();
  });

  const transport = document.querySelector('#transport');
  const seek = document.querySelector('#seek');
  const elapsed = document.querySelector('#elapsed');
  const duration = document.querySelector('#duration');
  const back = document.querySelector('#back');
  const play = document.querySelector('#play');
  const forward = document.querySelector('#forward');
  const liveLyrics = document.querySelector('#live-lyrics');
  const lyricScroll = document.querySelector('#lyric-scroll');
  const syncButton = document.querySelector('#lyric-sync');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lyricIntro = document.querySelector('#lyric-intro');
  const lyricPanel = document.querySelector('#lyric-panel');
  const lyricsToggle = document.querySelector('#lyrics-toggle');
  const mobile = window.matchMedia('(max-width: 720px)');
  const artwork = document.querySelector('.artwork');
  const cues = Array.from(document.querySelectorAll('#lyrics [data-time]'), source => {
    const line = document.createElement('li');
    const button = document.createElement('button');
    const time = Number(source.dataset.time);
    button.type = 'button';
    const normalText = document.createElement('span');
    normalText.className = 'lyric-text';
    normalText.textContent = source.textContent;
    const focusedText = document.createElement('span');
    focusedText.className = 'lyric-text-focused';
    focusedText.textContent = source.textContent;
    focusedText.setAttribute('aria-hidden', 'true');
    button.append(normalText, focusedText);
    button.addEventListener('click', () => playFromLyric(time));
    line.append(button);
    liveLyrics.append(line);
    return { time, line };
  });
  let activeCue;
  let startedListening = false;
  let showMobileLyrics = false;
  let followingLyrics = true;
  let lyricScrollFrame;

  function updateLyricsVisibility() {
    const swapCover = mobile.matches && showMobileLyrics;
    lyricPanel.hidden = mobile.matches && !showMobileLyrics;
    artwork.hidden = swapCover;
    lyricsToggle.hidden = !mobile.matches;
    lyricsToggle.setAttribute('aria-pressed', String(swapCover));
    lyricsToggle.title = swapCover ? 'Hide lyrics' : 'Show lyrics';
    if (!lyricPanel.hidden && followingLyrics) scrollToLyric(false);
  }

  lyricsToggle.addEventListener('click', () => {
    showMobileLyrics = !showMobileLyrics;
    updateLyricsVisibility();
  });
  mobile.addEventListener('change', updateLyricsVisibility);
  updateLyricsVisibility();

  const formatTime = seconds => {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };

  function scrollToLyric(smooth) {
    cancelAnimationFrame(lyricScrollFrame);
    const line = cues[activeCue]?.line;
    if (lyricPanel.hidden || !line) return;
    const target = () => {
      const centered = line.offsetTop + (line.offsetHeight - lyricScroll.clientHeight) / 2;
      const maxScroll = lyricScroll.scrollHeight - lyricScroll.clientHeight;
      return Math.max(0, Math.min(centered, maxScroll));
    };
    const start = lyricScroll.scrollTop;
    if (!smooth || reducedMotion.matches) {
      lyricScroll.scrollTo({ top: target(), behavior: 'instant' });
      return;
    }

    let startedAt;
    function glide(now) {
      if (lyricPanel.hidden || !followingLyrics) return;
      startedAt ??= now;
      const progress = Math.min((now - startedAt) / 580, 1);
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      lyricScroll.scrollTo({ top: start + (target() - start) * eased, behavior: 'instant' });
      if (progress < 1) lyricScrollFrame = requestAnimationFrame(glide);
    }
    lyricScrollFrame = requestAnimationFrame(glide);
  }

  function setLyricFollow(follow) {
    followingLyrics = follow;
    syncButton.title = follow ? 'Return to current lyric' : 'Resume lyric sync';
    syncButton.setAttribute('aria-label', `Synced indicator: ${syncButton.title}`);
    syncButton.toggleAttribute('data-following', follow);
  }

  function browseLyrics() {
    if (!followingLyrics || liveLyrics.hidden) return;
    cancelAnimationFrame(lyricScrollFrame);
    setLyricFollow(false);
  }

  lyricScroll.addEventListener('wheel', browseLyrics, { passive: true });
  lyricScroll.addEventListener('touchmove', browseLyrics, { passive: true });
  lyricScroll.addEventListener('pointerdown', event => {
    if (event.target === lyricScroll) browseLyrics();
  });
  lyricScroll.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
      browseLyrics();
    }
  });
  lyricScroll.addEventListener('focusin', event => {
    if (event.target !== lyricScroll && event.target.matches(':focus-visible')) browseLyrics();
  });
  syncButton.addEventListener('click', () => {
    setLyricFollow(true);
    scrollToLyric(true);
  });
  setLyricFollow(true);

  function renderLyrics() {
    const unavailable = Boolean(previewUrl || audio.error);
    const index = startedListening && !unavailable
      ? cues.findLastIndex(cue => cue.time <= audio.currentTime)
      : -1;
    lyricIntro.textContent = 'Live lyrics are available for the bundled track.';
    lyricIntro.hidden = !unavailable;
    liveLyrics.hidden = unavailable;
    syncButton.hidden = unavailable;
    if (index === activeCue) return;

    const nextLine = index === activeCue + 1;
    cues[activeCue]?.line.removeAttribute('aria-current');
    activeCue = index;
    cues[index]?.line.setAttribute('aria-current', 'true');
    if (followingLyrics) scrollToLyric(nextLine);
  }

  function renderTransport() {
    const ready = !audio.error && Number.isFinite(audio.duration) && audio.duration > 0;
    const position = ready ? audio.currentTime : 0;
    seek.disabled = back.disabled = play.disabled = forward.disabled = !ready;
    seek.max = ready ? audio.duration : 0;
    seek.value = position;
    seek.style.setProperty('--progress', `${ready ? position / audio.duration * 100 : 0}%`);
    elapsed.textContent = formatTime(position);
    duration.textContent = ready ? formatTime(audio.duration) : '–:––';
    seek.setAttribute('aria-valuetext', ready ? `${elapsed.textContent} of ${duration.textContent}` : 'Unavailable');
    const playing = !audio.paused && !audio.ended;
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    play.toggleAttribute('data-playing', playing);
    syncButton.toggleAttribute('data-playing', playing);
    renderLyrics();
  }

  function jumpTo(position) {
    audio.currentTime = Math.max(0, Math.min(position, audio.duration));
    renderTransport();
  }

  seek.addEventListener('input', () => jumpTo(seek.valueAsNumber));
  back.addEventListener('click', () => jumpTo(audio.currentTime - 10));
  forward.addEventListener('click', () => jumpTo(audio.currentTime + 10));
  async function startPlayback() {
    try {
      await audio.play();
    } catch {
      status.textContent = 'Playback could not start. Press play to retry.';
      status.hidden = false;
    }
  }

  function playFromLyric(time) {
    if (seek.disabled || previewUrl) return;
    startedListening = true;
    setLyricFollow(true);
    jumpTo(time);
    scrollToLyric(false);
    if (audio.paused || audio.ended) return startPlayback();
  }

  play.addEventListener('click', () => {
    if (audio.paused || audio.ended) return startPlayback();
    audio.pause();
  });
  audio.addEventListener('play', () => {
    const resumeSync = !followingLyrics;
    startedListening = true;
    setLyricFollow(true);
    renderTransport();
    if (resumeSync) scrollToLyric(true);
  });
  for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeking', 'pause', 'ended', 'emptied', 'error']) {
    audio.addEventListener(event, renderTransport);
  }

  renderTransport();
  audio.hidden = true;
  audio.controls = false;
  transport.hidden = false;

  if (location.protocol === 'http:' || location.protocol === 'https:') {
    share.hidden = false;
    share.addEventListener('click', async () => {
      const url = new URL(location.href);
      url.hash = '';
      const shareable = url.href;
      manualLabel.hidden = true;
      shareStatus.hidden = false;
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) {
        shareStatus.textContent = 'This is a local preview. Deploy the page before sharing it with someone else.';
        return;
      }
      try {
        if (navigator.share) {
          await navigator.share({ title: 'Almost Us', url: shareable });
          shareStatus.hidden = true;
          return;
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          shareStatus.hidden = true;
          return;
        }
      }
      try {
        await navigator.clipboard.writeText(shareable);
        shareStatus.textContent = 'Release link copied.';
      } catch {
        shareStatus.textContent = 'Copy the link below to share this release.';
        manualLink.value = shareable;
        manualLabel.hidden = false;
        manualLink.focus();
        manualLink.select();
      }
    });
  }
})();
