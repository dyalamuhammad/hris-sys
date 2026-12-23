function updateTotalCounts() {
    const baselineCount = appState.dataBaseline.length;
    const currentCount = appState.dataCurrent.length;

    const baselineTotalEl = document.getElementById('baseline-total');
    const currentTotalEl = document.getElementById('current-total');

    if (baselineTotalEl) {
        baselineTotalEl.textContent = `(${baselineCount.toLocaleString()} pegawai)`;
    }
    if (currentTotalEl) {
        currentTotalEl.textContent = `(${currentCount.toLocaleString()} pegawai)`;
    }
}

function renderNavbar() {
    const navContainer = document.getElementById('nav-container');

    // Replace Skeleton dengan HTML Asli
                    navContainer.innerHTML = `
                    <div class="mb-6">
                        <div class="hn-row">
                            <div class="hn-group">
                                <button id="toggleSidebar" class="lg:hidden flex p-3 bg-white rounded-full shadow">
                                    <span class="material-symbols-outlined">menu</span>
                                </button>
                                <div>
                                    <p class="hn-title">Headcount Monitoring</p>
                                    ${appState.meta.demo ? '<span class="inline-block rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider px-2 py-0.5">Demo · Data fiktif</span>' : ''}
                                    <h1 class="hn-sub">${appState.meta.demo ? `${CONFIG.perusahaan} · Perusahaan fiktif, data contoh` : 'Data kamu · tersimpan di browser ini saja'}</h1>
                                </div>
                            </div>
                            <div class="hn-group">
                                <div class="hn-data">
                                    <span class="hn-lbl">Baseline</span>
                                    <span class="hn-num" id="baseline-total">0</span>
                                    <span class="hn-file" id="baseline-date" title="${appState.meta.baseline}">${appState.meta.baseline}</span>
                                </div>
                                <div class="hn-data hn-ex">
                                    <span class="hn-lbl">Existing</span>
                                    <span class="hn-num" id="current-total">0</span>
                                    <span class="hn-file" id="current-date" title="${appState.meta.current}">${appState.meta.current}</span>
                                </div>
                                <button id="changeDataBtn" class="hn-btn hn-rose">
                                    <span class="material-symbols-outlined text-base">swap_horiz</span>${appState.meta.demo ? 'Coba Data Sendiri' : 'Ganti Data'}
                                </button>
                                ${appState.meta.demo ? '' : `<button onclick="resetDemo()" class="hn-btn hn-rose"><span class="material-symbols-outlined text-base">restart_alt</span>Reset Demo</button>`}
                                <button id="exportDataBtn" class="hn-btn hn-teal">
                                    <span class="material-symbols-outlined text-base">file_export</span>Export Baseline
                                </button>
                            </div>
                        </div>

                        <div class="hn-panel">
                            <div class="hn-search">
                                <span class="material-symbols-outlined text-lg">search</span>
                                <input type="text" id="callSignSearch" class="outline-none focus:outline-none focus:ring-0 focus:border-transparent" placeholder="Cari Group Unit Kerja...">
                            </div>
                            <label class="hn-chip">
                                <input type="checkbox" id="toggleInactive" ${appState.showInactivePositions ? 'checked' : ''}><i></i>
                                Tampilkan Non-Aktif
                            </label>
                            <label class="hn-chip">
                                Non-Aktif sejak
                                <select id="filterYear" ${!appState.showInactivePositions ? 'disabled' : ''}>
                                    <option value="">Semua Waktu</option>
                                    ${getAvailableYears().map((y, i, semua) =>
                                        `<option value="${y}" ${appState.filterYear == y ? 'selected' : ''}>${i ? `${y} → ${semua[0]}` : y}</option>`
                                    ).join('')}
                                </select>
                            </label>
                        </div>

                        <nav class="hn-crumb" id="breadcrumb">Home</nav>
                    </div>
                `;
    // Navbar Glassmorphism on Scroll
const scrollContainer = document.getElementById('main-scroll-container');

if (!navContainer.dataset.scrollInitialized) {

const updateNavbar = () => {
const isScrolled = scrollContainer.scrollTop > 20;

if (isScrolled) {
navContainer.style.backgroundColor = 'rgba(248, 250, 252, 0.75)';
navContainer.style.backdropFilter = 'blur(12px)';
navContainer.style.webkitBackdropFilter = 'blur(12px)';
navContainer.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.04)';
} else {
navContainer.style.backgroundColor = '';
navContainer.style.backdropFilter = '';
navContainer.style.webkitBackdropFilter = '';
navContainer.style.boxShadow = '';
}
};

scrollContainer.addEventListener('scroll', updateNavbar, {
passive: true
});

updateNavbar();

navContainer.dataset.scrollInitialized = 'true';
}

    // Event listener untuk tombol export
    const exportBtn = document.getElementById('exportDataBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', async() => {
            if (confirm('Export data baseline, eksisting, dan gap ?')) {
                exportBaselineVsRealisasi();
            }
        });
    }
    const changeBtn = document.getElementById('changeDataBtn');
    const changeDataModal = document.getElementById('changeDataModal');
    const clearButtonModal = document.getElementById('clearButtonModal');
    const closeChangeDataModal = document.getElementById('closeChangeDataModal');

    if (changeBtn) {
        changeBtn.addEventListener('click', () => {
            _prefetchedCurrentData = null;
            changeDataModal.classList.remove('hidden');
            changeDataModal.classList.add('flex');

            // Reset state validasi & tombol saat modal dibuka
            Object.keys(fileValidationState).forEach(k => fileValidationState[k] = null);
            updateUploadButtons();
        });
    }

    function closeModal() {
        changeDataModal.classList.add('hidden');
        changeDataModal.classList.remove('flex');
    }

    if (clearButtonModal) {
        clearButtonModal.onclick = resetDemo;
    }

    if (closeChangeDataModal) {
        closeChangeDataModal.onclick = closeModal;
    }

    // Klik area luar popup untuk menutup
    if (changeDataModal) {
        changeDataModal.onclick = (e) => {
            if (e.target === changeDataModal) {
                closeModal();
            }
        };
    }
    const fileConfigs = [{
        input: 'upload-master',
        key: 'master',
        label: 'Master Posisi'
    }, {
        input: 'upload-baseline',
        key: 'baseline',
        label: 'Data Baseline'
    }, {
        input: 'upload-current',
        key: 'current',
        label: 'Data Existing'
    }, {
        input: 'upload-manning',
        key: 'manning',
        label: 'Data Manning'
    }];

    fileConfigs.forEach(({
        input,
        key,
        label
    }) => {
        const el = document.getElementById(input);
        const filename = appState.meta[key];

       el.parentElement.querySelector('.file-used-msg')?.remove();
       if (filename) {
            el.insertAdjacentHTML('afterend', `
                            <div class="file-used-msg mt-1 text-xs text-slate-500">
                                File yang digunakan: <span class="font-medium text-slate-700">${filename}</span>
                            </div>
                        `);
        }
    });

    const modalValidationMap = {
        'upload-master':   ['Job_Code_System', 'Job_Title', 'Level', 'Job_Activation'],
        'upload-baseline': ['Employee_No', 'Job_Code', 'Directorate', 'Organization_Unit'],
        'upload-current':  'MULTI_SHEET'
    };

    Object.entries(modalValidationMap).forEach(([id, cols]) => {
        const el = document.getElementById(id);
        if (el) {
            // Hapus listener lama agar tidak numpuk
            el.onchange = () => validateFileInput(el, cols);
        }
    });

    document.addEventListener('click', async(e) => {
        const btn = e.target.closest('[data-clear-key]');
        if (!btn) return;

        const key = btn.dataset.clearKey;

        await idbClear(key);
        await idbClear(`meta.${key}`);
    });
    
    // 🔥 EVENT LISTENER UNTUK SEARCH CALL SIGN 🔥
    const searchInput = document.getElementById('callSignSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            handleCallSignSearch(this.value);
        });
    }
   // 🔥 EVENT LISTENER TOGGLE POSISI NON-AKTIF
    const toggleInactive = document.getElementById('toggleInactive');
    if (toggleInactive) {
        toggleInactive.addEventListener('change', function() {
            appState.showInactivePositions = this.checked;

            // Kalau toggle OFF → reset filter tahun
            if (!this.checked) {
                appState.filterYear = '';
            }

            renderNavbar();
            renderCurrentView();
        });
    }

    // 🔥 EVENT LISTENER FILTER TAHUN
    const filterYearEl = document.getElementById('filterYear');
    if (filterYearEl) {
        filterYearEl.addEventListener('change', function() {
            appState.filterYear = this.value;
            renderCurrentView();
        });
    }

    updateTotalCounts();
      const btnModal = document.getElementById('btn-process-upload-modal');
if (btnModal) btnModal.onclick = handleUploadProcess;
}

function updateBreadcrumbUI() {
    const bc = document.getElementById('breadcrumb');
    const levels = [{
        name: 'Home',
        view: 'directorate',
        val: null
    }, {
        name: appState.selectedDirectorate,
        view: 'ro',
        val: appState.selectedDirectorate
    }, {
        name: appState.selectedRO,
        view: 'group',
        val: appState.selectedRO
    }, {
        name: appState.selectedGroup,
        view: 'cabang',
        val: appState.selectedGroup
    }, {
        name: appState.selectedCabang,
        view: 'position',
        val: appState.selectedCabang
    }, {
        name: appState.selectedPosition,
        view: 'employee',
        val: appState.selectedPosition
    }];
    // 🔥 UBAH: Untuk level employee, konversi job code ke job title
    const processedLevels = levels.map(level => {
        if (level.view === 'employee' && level.name) {
            // Cari job title dari master data berdasarkan job code
            const masterRow = appState.dataMaster.find(row => row.Job_Code_System === level.name);
            if (masterRow && masterRow.Job_Title) {
                return {...level,
                    name: masterRow.Job_Title
                };
            }
        }
        return level;
    });

    bc.innerHTML = processedLevels
        .filter((l, index) => {
            // 1. Tetap filter yang namanya tidak kosong
            if (!l.name) return false;

            // 2. Special Case: Jika ini level Group (index 3), 
            // tapi namanya sama dengan RO (index 2), maka SKIP (return false)
            if (index === 4 && l.name === appState.selectedRO) return false;

            return true;
        })
        .map(l => {
            // Siapkan argumen untuk groupKanwil agar state tidak hilang saat klik breadcrumb
            const groupKanwil = appState.selectedGroupKanwil ? `'${appState.selectedGroupKanwil}'` : 'null';
            const value = l.val ? `'${l.val.replace(/'/g, "\\'")}'` : 'null';

            return `<span class="cursor-pointer hover:text-blue-600 transition" 
                                onclick="navigateTo('${l.view}', ${value}, ${groupKanwil})">
                                ${l.name}
                                </span>`;
        })
        .join('<span class="mx-2 text-slate-300">/</span>');
}
