/* Settings → Backup: favourites backup (Madhva Nidhi after the split).
 *
 * Mirrors Android BackupFragment / SongFavoritesStore so a file made here restores on the phone and back:
 *   file    = "MNPROF01" (8 bytes) + salt (16) + nonce (12) + AES-256-GCM ciphertext with its 128-bit tag
 *   key     = PBKDF2-HMAC-SHA1(passphrase, salt, 310000 iterations, 256 bits)
 *   AAD     = "MNPROF01"
 *   payload = {"songFavorites": {"songs": [ids…]}}
 * Restore merges every id array under songFavorites into this device's favourites (older backups keyed arrays by
 * profile); profile entries in older backups are ignored. Favourite ids live in localStorage
 * "madhvanidhi-favorite-songs", the key songs-browser.js uses.
 */
(() => {
  const root = document.querySelector('[data-favorites-backup]');
  if (!root) return;
  const FAVORITES_KEY = 'madhvanidhi-favorite-songs';
  const MAGIC = new TextEncoder().encode('MNPROF01');
  const ITERATIONS = 310000;
  const MIN_PASSPHRASE = 4;
  const MAX_FILE = 8 * 1024 * 1024;
  const byId = id => document.getElementById(id);
  const pass = byId('favorites-backup-passphrase');
  const confirmPass = byId('favorites-backup-passphrase-confirm');
  const status = byId('favorites-backup-status');
  const count = root.querySelector('[data-favorites-count]');
  const fileInput = byId('favorites-restore-file');

  function loadFavorites() {
    try { return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []); } catch { return new Set(); }
  }
  function saveFavorites(ids) {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids].sort()));
    window.dispatchEvent(new Event('madhvanidhi-favorites-changed'));
  }
  function showCount() {
    const n = loadFavorites().size;
    count.textContent = n === 1 ? '1 favourite on this device' : `${n} favourites on this device`;
  }
  function say(message, kind) {
    status.textContent = message;
    status.dataset.kind = kind || 'info';
  }

  async function keyFor(passphrase, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-1' },
      material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function encryptFavorites(passphrase) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const payload = JSON.stringify({ songFavorites: { songs: [...loadFavorites()].sort() } });
    const sealed = new Uint8Array(await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce, additionalData: MAGIC, tagLength: 128 },
      await keyFor(passphrase, salt), new TextEncoder().encode(payload)));
    const out = new Uint8Array(MAGIC.length + salt.length + nonce.length + sealed.length);
    out.set(MAGIC, 0); out.set(salt, 8); out.set(nonce, 24); out.set(sealed, 36);
    return out;
  }

  async function decryptFavorites(bytes, passphrase) {
    if (bytes.length < 52 || bytes.length > MAX_FILE || !MAGIC.every((b, i) => bytes[i] === b)) {
      throw new Error('Not a Madhva Nidhi favourites backup');
    }
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(24, 36), additionalData: MAGIC, tagLength: 128 },
      await keyFor(passphrase, bytes.slice(8, 24)), bytes.slice(36));
    const payload = JSON.parse(new TextDecoder().decode(plain));
    const ids = [];
    for (const value of Object.values(payload.songFavorites || {})) {
      if (Array.isArray(value)) value.forEach(id => { if (typeof id === 'string' && id.trim()) ids.push(id); });
    }
    return ids;
  }

  function checkPassphrase(requireConfirm) {
    if ((pass.value || '').length < MIN_PASSPHRASE) throw new Error('Enter at least four characters');
    if (requireConfirm && pass.value !== confirmPass.value) throw new Error('Passphrases do not match');
  }

  byId('favorites-backup-btn').addEventListener('click', async () => {
    try {
      checkPassphrase(true);
      const bytes = await encryptFavorites(pass.value);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
      const link = Object.assign(document.createElement('a'), { href: url, download: 'MadhvaNidhi-favourites.mnprofiles' });
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      say('Favourites backup created', 'ok');
    } catch (err) {
      say(err.message || 'Could not write backup', 'error');
    }
  });

  byId('favorites-restore-btn').addEventListener('click', () => {
    try { checkPassphrase(false); } catch (err) { say(err.message, 'error'); return; }
    fileInput.click();
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    if (!window.confirm('Add the favourites in this backup to this device?')) return;
    try {
      const restored = await decryptFavorites(new Uint8Array(await file.arrayBuffer()), pass.value);
      const merged = loadFavorites();
      restored.forEach(id => merged.add(id));
      saveFavorites(merged);
      say(`Favourites restored (${new Set(restored).size} in backup)`, 'ok');
    } catch {
      say('Check the backup file and passphrase', 'error');
    }
  });

  byId('practice-export-btn')?.addEventListener('click', () => {
    byId('practice-export-status').textContent =
      'Preview only: on Android this shares an encrypted file of earlier practice records for import into Madhva Dvija.';
  });

  window.addEventListener('madhvanidhi-favorites-changed', showCount);
  window.addEventListener('storage', event => { if (event.key === FAVORITES_KEY) showCount(); });
  document.getElementById('settings-tab-backup')?.addEventListener('click', showCount);
  window.madhvaFavoritesBackup = { encryptFavorites, decryptFavorites };
  showCount();
})();
