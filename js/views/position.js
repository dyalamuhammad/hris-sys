function toggleViewMode(mode) {
    appState.viewMode = mode;

    // 🔥 Reset state employee names saat toggle view
    showEmployeeNames = false;
    
    // Hapus semua class visible dari employee lists
    document.querySelectorAll('.employee-list').forEach(list => {
        list.classList.remove('visible-employees');
        list.style.display = 'none';
    });
    
    // Reset tombol toggle ke default
    const toggleBtn = document.getElementById('toggleEmployeeNames');
    const label = document.getElementById('toggleEmployeeLabel');
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('.material-symbols-outlined');
        icon.textContent = 'visibility_off';
        if (label) label.textContent = 'Tampilkan Nama Pegawai';
    }

    renderCurrentView(); // Render ulang tampilan saat ini dengan mode baru
}

function renderLevelPosition(columnName, currentView, nextView) {
    const container = document.getElementById('main-content');
    const fBaseline = getFilteredData(appState.dataBaseline);
    const fCurrent = getFilteredData(appState.dataCurrent);

    // --- FILTER KHUSUS MASTER ---
    const fMaster = appState.dataMaster.filter(d => {
        // 🔥 FILTER JOB ACTIVATION berdasarkan toggle
        if (!appState.showInactivePositions) {
            if (d.Job_Activation !== "Aktif") return false;
        } else {
            // Toggle ON → tampilkan aktif + non-aktif, TAPI non-aktif difilter by TAHUN
            if (d.Job_Activation === "Non Aktif") {
                if (appState.filterYear) {
                    const tgl = d['Tgl_Non_Aktif'] || d['Tgl Non Aktif'] || '';
                    const parsed = parseTanggalNonAktif(tgl);

                    // Kalau tidak ada tanggal valid → skip saat filter aktif
                    if (!parsed) return false;

                    // Filter "sejak tahun X" → tampilkan tahun >= X
                    if (parsed.year < parseInt(appState.filterYear)) return false;
                }
            }
        }

        // Cek apakah ini bagian Pusat (biasanya dilihat dari data Master atau state)
        const isPusat = ['pusat', 'head office'].includes((appState.selectedGroupKanwil || '').toLowerCase());
        const isJaringan = ['jaringan', 'regional', 'pusat jaringan'].includes((appState.selectedGroupKanwil || '').toLowerCase());
        const isRegional = /^Kanwil\s/i.test(appState.selectedCabang);
        const isArea = /^AREA\s/i.test(appState.selectedCabang);
        const branchCodes = ['KC', 'KCP', 'KF', 'KFF', 'KFO'];
        const isBranch = branchCodes.some(code => 
            new RegExp(`^${code}\\s`, 'i').test(appState.selectedCabang)
        );                
        // console.log("CABANG:",appState.selectedCabang)
        if (isPusat) {
            // console.log("masukk")
            // Jika Pusat, cukup filter berdasarkan Directorate dan RO saja
            return (d.DIRECTORATE || "").toLowerCase() === (appState.selectedDirectorate || "").toLowerCase() && 
                (d.Group || "").toLowerCase() === (appState.selectedRO || "").toLowerCase();
        } else if(isJaringan &&  isRegional) {
            // console.log("REGIONALL BOSSS")
            // Jika Non-Pusat (Jaringan), gunakan filter lengkap sampai ke Group/Cabang
            return (d.DIRECTORATE || "").toLowerCase() === (appState.selectedDirectorate || "").toLowerCase() &&
            (d.Group || "").toLowerCase() === 'regional' || (d.Group || "").toLowerCase() === 'regional office' || (d.Group || "").toLowerCase() === 'area' || (d.Group || "").toLowerCase() === 'branch';
        } else if(isJaringan && isArea) {
            // console.log("AREA BOSSS")
            // console.log("masuk jugaa")
            // Jika Non-Pusat (Jaringan), gunakan filter lengkap sampai ke Group/Cabang
            return (d.DIRECTORATE || "").toLowerCase() === (appState.selectedDirectorate || "").toLowerCase() &&
            (d.Group || "").toLowerCase() === 'area';
        } else if(isJaringan &&isBranch) {
            // console.log("CABANG BOSSS")
            // console.log("masuk jugaa")
            // Jika Non-Pusat (Jaringan), gunakan filter lengkap sampai ke Group/Cabang
            return (d.DIRECTORATE || "").toLowerCase() === (appState.selectedDirectorate || "").toLowerCase() &&
                (d.Group || "").toLowerCase() === 'branch';
        }
    });

    const showToggle = appState.viewMode === 'tree' ? '' : 'hidden';


    // --- RENDER TOMBOL SWITCH ---
    container.innerHTML = `
                <div class="flex justify-between items-center mb-6 gap-3">
                    <h2 class="text-xl font-black text-slate-800">${appState.selectedCabang || ''}</h2>
                    <div class="flex items-center gap-2">
                        ${appState.viewMode === 'tree' ? `
                <button id="btnExportTreePNG" 
                    class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all bg-teal-600 hover:bg-teal-700 text-white shadow-sm">
                    <span class="material-symbols-outlined text-sm">download</span>
                    <span id="btnExportTreeLabel">Export PNG</span>
                </button>
                <button id="btnExportTreePDF" 
                    class="flex items-center gap-2 px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all bg-rose-600 hover:bg-rose-700 text-white shadow-sm">
                    <span class="material-symbols-outlined text-sm">picture_as_pdf</span>
                    <span id="btnExportPDFLabel">Export PDF</span>
                </button>
                ` : ''}
                        <div class="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button onclick="toggleViewMode('list')" 
                                class="px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all ${appState.viewMode === 'list' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-500'}">
                                LIST VIEW
                            </button>
                            <button onclick="toggleViewMode('tree')" 
                                class="px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all ${appState.viewMode === 'tree' ? 'bg-white shadow-sm text-teal-600' : 'text-slate-500'}">
                                TREE VIEW
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-2 mb-4 ${showToggle}">
                    <button id="toggleEmployeeNames" class="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200">
                        <span class="material-symbols-outlined text-sm align-middle">visibility_off</span>
                        <span id="toggleEmployeeLabel">Sembunyikan Nama Pegawai</span>
                    </button>
                </div>
                <div id="position-content"></div>
            `;
    if (appState.viewMode === 'tree') {
        setupEmployeeToggle();
    }

    // 🔥 Pasang listener tombol export (hanya tree view)
    const btnExportTree = document.getElementById('btnExportTreePNG');
    if (btnExportTree) {
        btnExportTree.addEventListener('click', exportTreePNG);
    }
    const btnExportPDF = document.getElementById('btnExportTreePDF');
    if (btnExportPDF) {
        btnExportPDF.addEventListener('click', exportTreePDF);
    }
    
    const contentArea = document.getElementById('position-content');

    // --- LOGIKA PILIHAN VIEW ---
    if (appState.viewMode === 'list') {
        renderListView(contentArea, fBaseline, fCurrent, fMaster, nextView, columnName);
    } else {
        renderTreeView(contentArea, fBaseline, fCurrent, fMaster, nextView, columnName);
    }
}
