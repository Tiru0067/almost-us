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

  document.querySelector('.links a').addEventListener('click', () => {
    document.querySelector('#lyrics details').open = true;
  });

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
