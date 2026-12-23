// 6. RENDER FUNCTIONS
// function render untuk halaman directorate
function renderLevel1Directorate() {
    const searchInput = document.getElementById('callSignSearch');
    if (searchInput) {
        searchInput.value = '';
        searchInput.placeholder = 'Cari Group Unit Kerja...';
    }
    const grid = document.getElementById('main-content');
    grid.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" id="card-grid"></div>`;
    const cardGrid = document.getElementById('card-grid');

    const statsMap = {};
                   const hitung = (data, kolom) => data.forEach(row => {
        const dir = (row.Directorate || "").trim();
        if (!dir) return;
        const key = dir.toLowerCase();
        if (!statsMap[key]) statsMap[key] = { name: dir, baseline: 0, realisasi: 0 };
        statsMap[key][kolom]++;
    });
    hitung(appState.dataBaseline, 'baseline');
    hitung(appState.dataCurrent, 'realisasi');


    // --- BAGIAN PENENTU URUTAN (SORTING) ---
    const orderConfig = CONFIG.urutanDirectorate;

    const sortedItems = Object.values(statsMap).sort((a, b) => {
        // Ambil ranking dari config, jika tidak ada beri nilai tinggi (misal 99) agar di urutan bawah
        const rankA = orderConfig[a.name] || 99;
        const rankB = orderConfig[b.name] || 99;
        return rankA - rankB;
    });
    // ---------------------------------------

                    sortedItems.forEach(item => {
        const s = hcInfo(item.baseline, item.realisasi, 'Directorate');

        cardGrid.insertAdjacentHTML('beforeend', `
                        <div onclick="navigateTo('ro', '${hcKutip(item.name)}')" class="hc-card hc-a hc-click ${s.cls}">
                            <div class="hc-name hc-tall">${item.name}</div>
                            <span class="hc-pill">${s.ket}</span>
                            <div style="margin:14px 0 18px">${hcDonut(s, 170, 3.4, 28, 'terisi')}</div>
                            ${hcKotak(item.baseline, item.realisasi, s)}
                        </div>`);
    });
}
