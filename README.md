# ATAL KHATA — ډیجیټل کهاته

Bilingual (Pashto RTL default + English LTR) digital khata / ledger app by **Ilhamuddin Atal** · Brand: **ATAL**.

د پیرودونکو د پور، خرڅون او رسیدونو ډیجیټل کهاته. ټول معلومات یوازې په موبایل کې ساتل کیږي او اپ بې انټرنیټه هم کار کوي.

## Features / برخې

- **Dashboard**: owner photo, greeting, analog clock with moving hands, digital clock with seconds, Pashto weekday + Solar Hijri date, total outstanding debt (پور), quick buttons, 7-day chart, top debtors and recent transactions.
- **Customers**: name, phone, address; add / edit / delete / search, filter (owing / settled) and sort.
- **Khata items**: item name, unit price, quantity, automatic total, date with automatic weekday, note; edit or delete any record.
- **Payments**: record what each customer pays; remaining balance is automatic; “settled” badge.
- **WhatsApp statement**: sends the customer’s khata through `wa.me` with a ready Pashto message.
- **Backup**: JSON export / import, CSV export, print statement and report.
- **Security**: 4-digit PIN lock (salted SHA-256 hash, never stored as plain text), fingerprint unlock with WebAuthn where the phone supports it, auto-lock.
- **Look**: 6 theme colors, dark / light mode, calm background, animations (count-up numbers, growing chart bars, sliding sheets, ripple buttons, page transitions). Respects “reduce motion”.
- **PWA**: installable on Android, service worker precache, works fully offline. Only WhatsApp and sharing backups need internet.
- Sample customers are labeled **نمونه / Sample** and are removed automatically when you add your first real customer.
- Currency: AFN. Shop name is editable (default “ATAL KHATA”). Owner photo can be set in Settings.

## Tech

Plain HTML + CSS + JavaScript, no build step and no dependencies. Data is kept in `localStorage` on the device.

| File | Purpose |
| --- | --- |
| `index.html` | App shell |
| `styles.css` | Design, themes, dark mode, animations |
| `js/` | App logic in 5 files: helpers, Pashto/English text, data and router, screens, WhatsApp/backup/security/settings |
| `sw.js` | Service worker (offline) |
| `manifest.webmanifest`, `icons/` | PWA install |

## Run / Deploy

- **Local**: open the folder with any static server, e.g. `npx serve .` or `python3 -m http.server`.
- **Vercel**: Import this repository at vercel.com → Framework preset **Other** → Deploy. No build command is needed.
- **GitHub Pages**: Settings → Pages → Source: *Deploy from a branch* → Branch `main` / root → Save.

> Note: fingerprint unlock and PIN lock protect the app on the device; they are a convenience lock, not encryption of the data.

© Ilhamuddin Atal · ATAL
