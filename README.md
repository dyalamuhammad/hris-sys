# Sagara HRIS: Headcount Monitoring

Dashboard untuk membantu tim HR memantau pergerakan karyawan antara bulan **Baseline** dan bulan berjalan (**Existing**), lengkap dengan struktur organisasi otomatis dari data Excel.

> **Demo dengan data fiktif.** Sagara Corp, nama pegawai, dan struktur organisasinya hanya contoh.

🔗 **Live demo:** [hris-sys.vercel.app]

![Tampilan dashboard](docs/dashboard.png)

## Fitur

- **Monitoring headcount:** Baseline, Existing, dan Gap dari level Directorate sampai posisi.
- **Pergerakan karyawan:** pegawai baru, resign, promosi, demosi, dan mutasi.
- **Struktur organisasi otomatis:** tree view dari data Master Posisi.
- **Manning:** kebutuhan formasi per posisi.
- **Export:** Excel, PNG, dan PDF.
- **Demo Mode:** data contoh langsung tampil, bisa di-reset kapan saja.
- **Coba data sendiri:** upload Excel memakai template yang disediakan.

![Struktur organisasi](docs/tree-view.png)

## Teknologi

HTML, JavaScript (vanilla), Tailwind CSS, IndexedDB, SheetJS, jsPDF, dan html-to-image. Tanpa backend: file yang diupload diproses dan disimpan di browser.

## Menjalankan di Lokal

1. Clone repo ini.
2. Buka folder project di VS Code.
3. Jalankan dengan ekstensi **Live Server**.

## Data Contoh

Berisi kantor pusat, 2 kantor wilayah, 4 area, dan 12 cabang.

Untuk membuat ulang data (butuh Node.js):

```bash
node tools/generate-data.js
```

Setelah itu naikkan `DEMO_VERSI` di `js/core/demo.js`.

Template upload ada di `data/excel/`.

## Struktur Folder

```
├── index.html
├── css/        gaya tampilan
├── js/
│   ├── core/   state, penyimpanan, parser, router
│   ├── views/  halaman dan tree view
│   ├── export/ export Excel, PNG, PDF
│   └── ui/     navbar, sidebar, upload, FAQ
├── data/       data contoh dan template
├── tools/      generator data
├── libs/       library pihak ketiga
├── fonts/
└── img/
```
