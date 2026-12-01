# Simulasi KPR (versi Prioritas)

Salinan khusus nasabah prioritas dari Kalkulator KPR Debitur, memakai design system **"Espresso Gold"** (lihat `DESIGN.md`).
Web statis tanpa build: `index.html` + `style.css` + `app.js` (+ Chart.js dari CDN).

## Isi

| Tab | Keterangan |
|---|---|
| **KPR New** → *Hitung berdasarkan Penghasilan* | Penghasilan & cicilan lain per bulan (slider + kotak angka), tenor (tahun), program suku bunga, DBR (opsi lanjutan, bawaan 40%). Hasil: **Maksimum Plafon Kredit**, **Angsuran Maksimal / Bulan**, rincian angsuran per periode bunga. Plafon dihitung supaya angsuran **tertinggi** dari semua tahap tetap ≤ batas cicilan. |
| **KPR New** → *Hitung berdasarkan Harga Properti* | Harga properti, uang muka (%), tenor, program. Hasil: plafon kredit, angsuran awal & tertinggi, penghasilan minimum (angsuran tertinggi ÷ DBR), rincian per periode bunga. |
| **Take Over KPR** | Hanya untuk nasabah yang **sudah floating rate**. Isi KPR sebelumnya, skema take over (program, tahapan bunga, biaya). Hasil: kartu angsuran, perubahan angsuran, selisih total, titik impas (BEP), grafik kumulatif. |

Perbedaan dari kalkulator utama: tidak ada Take Over Fix, KPR Dinamis, dan KKB; di Take Over tidak ada
"Ringkasan Simulasi KPR", "Ringkasan Tahap", maupun tabel amortisasi.

## Data

Program suku bunga diambil dari Google Spreadsheet yang sama (lewat `config.js`), cadangan lokal `programs.csv`
(tidak untuk di-push ke repo publik — lihat `.gitignore`). Tambah `?source=csv` di URL untuk memaksa CSV.
Input terakhir disimpan di browser (`localStorage` kunci `kpr-prioritas-v1`).

## Menjalankan

```bash
python -m http.server 8080
```

Buka `http://localhost:8080` (bukan klik dua kali `index.html`). Tautan langsung: `#kpr-new`, `#take-over`.

Hasil perhitungan bersifat simulasi dan dapat berbeda dengan perhitungan resmi bank.
