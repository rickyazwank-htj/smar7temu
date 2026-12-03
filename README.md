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

## Fail

| Fail | Guna |
|---|---|
| `src/Code.gs` | Backend Apps Script |
| `src/Index.html` | Semua paparan (borang, ketua, TV) |
| `src/appsscript.json` | Tetapan projek Apps Script |

## Pasang

1. Buat Google Sheet baharu → **Extensions → Apps Script**.
2. Salin `src/Code.gs` dan `src/Index.html` (nama fail `Index`).
3. Jalankan `setup()` sekali dan beri kebenaran.
4. Isi helaian **Tetapan**: `EMEL_KETUA`, tukar `PIN_KETUA`.
5. **Deploy → New deployment → Web app**, Execute as: *Me*, Access: *Anyone*.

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
