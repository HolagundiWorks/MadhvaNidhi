# Frozen User profile — finalized 12 November 2026

This is the **approved web-mockup contract** for the User profile destination. Layout and field set changes require a new design iteration.

> **Moved to Madhva Dvija (30 November 2026).** Profiles left Madhva Nidhi in the split, and the Settings → Users panel was removed from the Madhva Nidhi mockup (`shell.html` and `menu-pages/pages.html`). The frozen markup is in git at `f76db05` (`prototypes/app-shell/shell.html`, `#settings-panel-users`). The contract below still describes the profile screen for Madhva Dvija. In the Madhva Nidhi mockup, Settings → Backup still holds the profile backup controls, which have no profile to save until Backup is redesigned for favourites.

| Artifact | Path |
| --- | --- |
| Canonical UI | `prototypes/app-shell/shell.html` → `#settings-panel-users` (`data-frozen="user-profile"`) |
| Parity mirror | `prototypes/menu-pages/pages.html` → `#settings-panel-users` |
| Vault / crypto | `prototypes/user-vault.js` |
| Shared Carbon chrome | `prototypes/carbon-app.css` |
| Navigation | Settings → Users for profiles, Settings → Backup for export and restore |
| Related freeze | [frozen-panchanga-shell.md](./frozen-panchanga-shell.md) |
| Carbon audit | [carbon-mockup-audit.md](./carbon-mockup-audit.md) |

The approved Android port is authorized by root `AGENTS.md` (`MOCKUP_ONLY = false`). This does not authorize changing the frozen field set or interaction contract.

## Screen behaviour

| Mode | UI |
| --- | --- |
| **View (default)** | Plain text: Carbon `cds--label` + body value (no text inputs, selects, or fluid list-box) |
| **Edit** | Carbon Form / Select / Text input / **Fluid MultiSelect**; actions **Save** · **Cancel** |
| **Backup** | Carbon **Accordion** (collapsed by default): passphrase · Create backup · Restore |

Full-width content (no 30:70 split). Landscape masonry: auto-fit columns; **rashi∥nakshatra** and **veda∥matha** share rows.

## Fields (encrypted vault)

Stored AES-GCM on device (`madhvanidhi-user-vault` + device key). Portable `.mnbackup` is PBKDF2 + AES-GCM with user passphrase.

| Field | Control (edit) | Notes |
| --- | --- | --- |
| Name · ಹೆಸರು | `cds--text-input` | |
| Gotra · ಗೋತ್ರ | `cds--select-input` | Illustrative saptarishi list |
| Marital · ವೈವಾಹಿಕ | `cds--select-input` | `married` / `unmarried` |
| Rashi · ರಾಶಿ | `cds--select-input` | 12 rashi |
| Nakshatra · ನಕ್ಷತ್ರ | `cds--select-input` | 27 nakshatra |
| Veda · ವೇದ | `cds--select-input` | Same row as matha |
| Matha · ಮಠ | `cds--select-input` | Same row as veda |
| Japa / diksha mantras | Carbon **Fluid MultiSelect** | Unlocks japa mantra choices |
| Japa targets | Carbon **Data table** + inline **Select** | One row per selected japa · Daily (11 · 101 · 1,001 · 5,001) · **Sankalpa** (Auto · 5,001 · 10,001 · 50,001 · 1,00,001 · 10,00,001) · Indian comma grouping · vault `japaTargets` (`sankalpa`; legacy `major` still read) |

**Not on this screen:** Language (Settings), theme, text size.

### Design pass · 12 November 2026 (japa targets)

Explicit UI request: after diksha selection, generate a targets table (name · daily · Sankalpa). Stored in the same encrypted vault as `japaTargets: { [mantraId]: { daily, sankalpa } }` (`major` kept as legacy alias). Sankalpa **Auto** (0) resolves to the next ladder rung above cumulative. View mode shows a read-only table.

## Carbon-only compliance (freeze audit)

| Check | Result |
| --- | --- |
| Tokens / themes | `--cds-*` only for colour, type, spacing, border, focus |
| Controls | Single outer `cds--form`; `cds--label`; `cds--text-input`; `cds--select-input`; `cds--btn`; Fluid MultiSelect; Accordion |
| Type | View values use `cds--body-compact-01`; intro / vault copy use `cds--form__helper-text` |
| Icons | Carbon paths only in the Settings shell |
| No nested form chrome | Inner grids are layout only (`form-masonry` / `user-profile-grid`) — not nested `cds--form` |
| No custom widget chrome | View mode = plain text (not disabled inputs) |
| No Material / third-party UI kits | Pass |
| Square corners | `--cds-border-radius: 0` |
| Focus | 2px `$focus` outline |

**Intentional app wrappers** (layout only, Carbon tokens underneath): `#user-form.form-masonry`, `.cds--form-row`, `.user-profile-view` / `.user-profile-fields` visibility toggle, `.user-vault-status` live region. Do not replace with non-Carbon component libraries.

## Interaction contract

1. Load decrypts vault → populate form (hidden) + **view** text.
2. **Edit** reveals fields; **Save** encrypts; **Cancel** restores snapshot.
3. Backup / restore blocked while editing; restore reapplies profile and stays in view mode.
4. Legacy backups that still contain `lang` apply language into Settings storage on restore.

## Freeze rule

Do **not** change User profile field set, view/edit behaviour, vault format (`madhvanidhi-user-backup` v1), or Carbon patterns without an explicit new design pass. Shell `#settings-panel-users` is canonical; keep `menu-pages` in parity when authorized to touch this screen.
