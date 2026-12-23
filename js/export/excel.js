// ==================== EXPORT BASELINE VS REALISASI ====================
function exportBaselineVsRealisasi() {
    // 1. Kumpulkan data per directorate dari state yang sedang aktif
    const statsMap = {};

    // Ambil data dari appState (data yang sedang ditampilkan)
    const baselineData = appState.dataBaseline;
    const currentData = appState.dataCurrent;

    // Hitung per directorate
    baselineData.forEach(row => {
        const dir = (row.Group_Unit_Kerja || "").trim();
        if (dir) {
            if (!statsMap[dir]) {
                statsMap[dir] = {
                    ro: dir,
                    baseline: 0,
                    realisasi: 0
                };
            }
            statsMap[dir].baseline++;
        }
    });

    currentData.forEach(row => {
        const dir = (row.Group_Unit_Kerja || "").trim();
        if (dir && statsMap[dir]) {
            statsMap[dir].realisasi++;
        } else if (dir && !statsMap[dir]) {
            // Data baru di current yang tidak ada di baseline
            statsMap[dir] = {
                ro: dir,
                baseline: 0,
                realisasi: 1
            };
        }
    });

    // Konversi ke array dan urutkan
    const exportData = Object.values(statsMap).sort((a, b) =>
        a.ro.localeCompare(b.ro)
    );

    // Tambahkan kolom Gap
    const exportWithGap = exportData.map(item => ({
        "Unit": item.ro,
        "Baseline (Baseline)": item.baseline,
        "Realisasi (Existing)": item.realisasi,
        "Gap": item.realisasi - item.baseline
    }));

    // Buat worksheet
    const worksheet = XLSX.utils.json_to_sheet(exportWithGap);

    // Set lebar kolom
    worksheet['!cols'] = [{
            wch: 40
        }, // Directorate
        {
            wch: 20
        }, // Baseline
        {
            wch: 20
        }, // Realisasi
        {
            wch: 15
        } // Gap
    ];

    // Buat workbook dan export
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Baseline vs Realisasi");

    // Nama file dengan timestamp
    const fileName = `baseline_vs_realisasi_${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.xlsx`;
    XLSX.writeFile(workbook, fileName);
}
