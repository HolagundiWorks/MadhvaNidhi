const settingsTabs = [...document.querySelectorAll('#settings-tabs [role="tab"]')];
function selectSettingsTab(name) {
  for (const tab of settingsTabs) {
    const selected = tab.id === 'settings-tab-' + name;
    tab.tabIndex = selected ? 0 : -1;
    tab.setAttribute('aria-selected', String(selected));
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  }
}
/** Back from Users/Backup/Legal returns to UI Settings before leaving the hub. */
function consumeSettingsBack() {
  const selected = settingsTabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
  if (!selected || selected.id === 'settings-tab-ui') return false;
  selectSettingsTab('ui');
  return true;
}
settingsTabs.forEach((tab, index) => {
  tab.onclick = () => selectSettingsTab(tab.id.slice('settings-tab-'.length));
  tab.onkeydown = event => {
    const n = settingsTabs.length;
    const targets = {
      ArrowRight: (index + 1) % n,
      ArrowLeft: (index + n - 1) % n,
      Home: 0,
      End: n - 1
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = settingsTabs[targets[event.key]];
    next.focus();
    next.click();
  };
});
window.selectSettingsTab = selectSettingsTab;
window.consumeSettingsBack = consumeSettingsBack;

(() => {
  const awake = document.getElementById('settings-awake');
  const status = document.getElementById('settings-awake-status');
  const volume = document.getElementById('settings-volume');
  const label = document.getElementById('settings-volume-label');
  if (!awake || !volume) return;
  let wakeLock;
  awake.addEventListener('change', async () => {
    try {
      if (awake.checked) {
        if (!navigator.wakeLock) throw new Error('Unavailable');
        wakeLock = await navigator.wakeLock.request('screen');
        status.textContent = 'Screen awake while this preview is visible';
        wakeLock.addEventListener('release', () => {
          awake.checked = false;
          status.textContent = '';
        });
      } else {
        await wakeLock?.release();
        status.textContent = '';
      }
    } catch {
      awake.checked = false;
      status.textContent = 'Screen wake lock is unavailable in this browser';
    }
  });
  try { volume.value = localStorage.getItem('madhvanidhi-preview-volume') || '100'; } catch {}
  function applyVolume() {
    label.textContent = volume.value + '%';
    document.querySelectorAll('audio, video').forEach(media => media.volume = Number(volume.value) / 100);
  }
  volume.addEventListener('input', () => {
    applyVolume();
    try { localStorage.setItem('madhvanidhi-preview-volume', volume.value); } catch {}
  });
  applyVolume();
})();

// Dashboard japa slots and shortcuts moved to Madhva Dvija with the Dashboard settings tab.

// Panchanga tradition (UI Settings). Mirrors Android SettingsScreenBinder: the saved id is the
// PanchangaTraditions id, and the hint says where the daily values come from.
(() => {
  const select = document.getElementById('settings-panchanga');
  const hint = document.getElementById('settings-panchanga-hint');
  if (!select || !hint) return;
  const key = 'madhvanidhi-panchanga-tradition';
  const hints = {
    live: 'ಅಧಿಕೃತ ದೈನಂದಿನ ಮಾಹಿತಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಲಭ್ಯವಿದೆ. ಅದು ಲಭ್ಯವಿಲ್ಲದಿದ್ದರೆ ಸ್ಥಳೀಯ ಗಣನೆಯನ್ನು ಬಳಸಲಾಗುತ್ತದೆ.',
    api: 'ಪಂಚಾಂಗ API ಮೂಲಕ ಪ್ರಕಟಿತ ದೈನಂದಿನ ಮಾಹಿತಿ ಲಭ್ಯವಿದೆ (ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ). ಅದು ಲಭ್ಯವಿಲ್ಲದಿದ್ದರೆ ಸ್ಥಳೀಯ ಗಣನೆಯನ್ನು ಬಳಸಲಾಗುತ್ತದೆ.',
    local: 'ಆಯ್ಕೆಮಾಡಿದ ಪರಂಪರೆಗೆ ಅಧಿಕೃತ ದೈನಂದಿನ ಮಾಹಿತಿ ಲಭ್ಯವಾಗುವವರೆಗೆ ಮೌಲ್ಯಗಳನ್ನು ಸ್ಥಳೀಯ ಗಣನೆ ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ತೋರಿಸಲಾಗುತ್ತದೆ.'
  };
  try {
    const saved = localStorage.getItem(key);
    if (saved && [...select.options].some(option => option.value === saved)) select.value = saved;
  } catch {}
  function showHint() {
    const source = select.selectedOptions[0]?.dataset.source || 'local';
    hint.textContent = hints[source] || hints.local;
  }
  select.addEventListener('change', () => {
    showHint();
    try { localStorage.setItem(key, select.value); } catch {}
  });
  showHint();
})();
