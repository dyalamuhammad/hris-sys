// FUNGSI UTAMA MEMBACA DATA FILE CSV
async function initDashboard() {
    try {
        // 0. Demo Mode: isi data contoh kalau perlu
        await siapkanDataDemo();

        // 1. Coba load dari IndexedDB
        const [master, baseline, current, meta, bibit, tad, manning] = await Promise.all([
            idbGet('master'),
            idbGet('baseline'),
            idbGet('current'),
            idbGet('meta'),
            idbGet('bibit'),
            idbGet('tad'),
            idbGet('manning')
        ]);

        appState.meta = meta || {
            master: '-',
            baseline: '-',
            current: '-'
        };

        renderSidebar();

        // 2. Kalau salah satu kosong → tampilkan UI upload, STOP
        if (!master || !baseline || !current) {
            renderUploadUI();
            return;
        }

        // 3. Ada semua → lanjutkan normal
        appState.dataBaseline = baseline;
        appState.dataCurrent = current;
        appState.dataMaster = master;   // simpan semua, filter dilakukan saat render                    
        appState.dataBibit = bibit;
        appState.dataTad = (tad || []).filter(
            row => !CONFIG.outsourceDisembunyikan.includes(row.JABATAN)
        );
        
        appState.dataManning = manning;

        renderNavbar();
        updateTotalCounts();

        const navigated = await checkAndNavigateFromURL();
        if (!navigated) {
            renderCurrentView();
        }
        setTimeout(setupSidebarToggle, 0);

    } catch (error) {
        console.error("Detail Error:", error);
        document.getElementById('main-content').innerHTML = `
                    <div class="p-10 text-red-500">
                        Gagal memuat data. Silakan upload ulang file CSV.
                    </div>`;
    }
}

initDashboard();
