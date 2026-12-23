(() => {
  const optOutKey = 'km-no-analytics';
  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const choice = document.getElementById('exclude-visits');

  if (choice) {
    const status = document.getElementById('preference-status');
    function showPreference() {
      try {
        choice.checked = privacySignal || localStorage.getItem(optOutKey) === '1';
        choice.disabled = privacySignal;
        status.textContent = privacySignal
          ? 'Your browser requests privacy, so visits are excluded automatically.'
          : 'Changes apply to both sites from the next page load in this browser.';
      } catch {
        choice.checked = choice.disabled = true;
        status.textContent = 'Browser storage is unavailable. Visits are excluded.';
      }
    }
    choice.addEventListener('change', () => {
      try {
        if (choice.checked) localStorage.setItem(optOutKey, '1');
        else localStorage.removeItem(optOutKey);
        showPreference();
      } catch {
        showPreference();
        status.textContent = 'Your browser could not save this change.';
      }
    });
    window.addEventListener('pageshow', showPreference);
    window.addEventListener('storage', showPreference);
    showPreference();
    return;
  }

  const token = '34506673e3a74ffca2eb58cc9e63b56a';
  if (location.hostname !== 'karimmaassen.com' || privacySignal) return;
  try {
    if (localStorage.getItem(optOutKey) === '1') return;
  } catch { return; }

  // Count page loads only. Menu changes and game actions stay out of analytics.
  const beacon = document.createElement('script');
  beacon.async = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({token, spa: false});
  document.head.append(beacon);
})();
