// ==================== PENGATURAN PERUSAHAAN (fiktif) ====================
const CONFIG = {
    perusahaan: 'Sagara Corp',
    userDemo: 'Demo User',
    jabatanUser: 'HR Business Partner',
    // urutan card directorate; yang tidak disebut tampil setelahnya
    urutanDirectorate: { 'Operations Directorate': 1, 'Commercial Directorate': 2 },
    // ganti job code tertentu, contoh: { 'KODE_LAMA': 'KODE_BARU' }
    mappingJobCode: {},
    // job code yang unit organisasinya mengikuti Unit_Kerja
    jobCodeIkutUnitKerja: [],
    // jabatan outsourcing yang tidak ditampilkan
    outsourceDisembunyikan: ['PENGEMUDI', 'SECURITY', 'TELESALES']
};
