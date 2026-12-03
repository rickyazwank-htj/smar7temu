# SMAR7Temu

Sistem temujanji staf dan daftar masuk pelawat untuk Unit Penyeliaan Penolong Pegawai Perubatan, HTJS.
Dibina atas Google Sheet + Google Apps Script.

![Poster QR](docs/pratonton_poster.png)

## Ciri

| Ciri | Keterangan |
|---|---|
| Borang temujanji | Staf imbas QR, isi borang, pilih slot kosong |
| Papan Ketua | Ketua penyelia semak jadual, sahkan / tolak / cadang masa lain (PIN) |
| Noti staf | WhatsApp (Fonnte atau pautan wa.me) dan emel |
| Noti telefon pejabat | App **ntfy** (percuma), kumpulan **Telegram**, WhatsApp ke beberapa nombor |
| Daftar masuk pelawat | Rekod bilangan dan tujuan, dengan statistik |
| Paparan TV | Video PPP, kehadiran hari ini, QR, makluman bergerak |

## Buka app

**https://rickyazwank-htj.github.io/smar7temu/**

| Halaman | Pautan |
|---|---|
| Laman utama (imbas QR) | `/smar7temu/` |
| Mohon temujanji | `/smar7temu/?page=mohon` |
| Daftar masuk pelawat | `/smar7temu/?page=masuk` |
| Semak status | `/smar7temu/?page=semak` |
| Papan Ketua | `/smar7temu/?page=ketua` |
| Paparan TV | `/smar7temu/?page=tv` |

Boleh dipasang sebagai app: Chrome → **Pasang app** / **Tambah ke skrin utama**; iPhone Safari → **Kongsi → Add to Home Screen**.

## Fail

| Fail | Guna |
|---|---|
| `src/Code.gs` | Backend Apps Script |
| `src/Index.html` | Semua paparan (borang, ketua, TV) |
| `src/appsscript.json` | Tetapan projek Apps Script |
| `index.html` | Halaman GitHub Pages (PWA) yang membuka app Apps Script |
| `manifest.webmanifest`, `sw.js`, `icons/` | Supaya boleh dipasang sebagai app di telefon |

## Pasang

1. Buat Google Sheet baharu → **Extensions → Apps Script**.
2. Salin `src/Code.gs` dan `src/Index.html` (nama fail `Index`).
3. Jalankan `setup()` sekali dan beri kebenaran.
4. Isi helaian **Tetapan**: `EMEL_KETUA`, tukar `PIN_KETUA`.
5. **Deploy → New deployment → Web app**, Execute as: *Me*, Access: *Anyone*.

## GitHub Pages

1. Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: **main**, folder **/(root)** → **Save**.
2. Tunggu 1–2 minit. App tersedia di `https://rickyazwank-htj.github.io/smar7temu/`.
3. Dalam helaian **Tetapan**, isi `URL_APP` = `https://rickyazwank-htj.github.io/smar7temu/` supaya QR, poster, TV, emel dan noti guna pautan ini.
4. Jika pautan `/exec` Apps Script berubah, kemas kini `EXEC` dalam `index.html`.

## Noti telefon untuk staf pejabat

`setup()` mengisi `NTFY_TOPIK` secara automatik dengan topik rawak.

1. Staf pejabat pasang app **ntfy** (Android / iOS).
2. Tekan **+** dan isi topik dari `NTFY_TOPIK` (atau imbas QR di tab **QR** Papan Ketua).
3. Jalankan `ujiNotiPejabat()` dari editor untuk uji.

Pilihan lain dalam helaian Tetapan:

| Kunci | Guna |
|---|---|
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Hantar noti ke kumpulan Telegram pejabat |
| `TELEFON_PEJABAT` | No WhatsApp tambahan (perlu `FONNTE_TOKEN`) |
| `NOTI_TEMUJANJI`, `NOTI_PELAWAT` | `YA` / `TIDAK` untuk setiap jenis noti |

> Topik ntfy dan token adalah rahsia. Jangan commit nilai sebenar ke repo awam.

## Kemas kini dengan clasp (pilihan)

```bash
npm i -g @google/clasp
clasp login
clasp clone <SCRIPT_ID> --rootDir src
clasp push
```
