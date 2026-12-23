// function render level ro memanggil function generic
function renderLevel2RO() {
    renderLevelGeneric('Group_Unit_Kerja', 'ro', 'group');
}

// function untuk render area dan cabang juga ro dengan beberapa case seperti di area chart nya di kanan kemudian ada list cabang di kiri
function renderLevelGeneric(columnName, currentView, nextView) {
    const container = document.getElementById('main-content');

    // 🔥 CEK APAKAH ADA SEARCH CALL SIGN
    const searchInput = document.getElementById('callSignSearch');
    let searchTerm = '';

    if (searchInput) {
        searchTerm = searchInput.value.trim().toLowerCase();
    }
    // Siapkan Grid (3 kolom untuk level generic agar lebih compact)
    container.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" id="card-grid"></div>`;
    const cardGrid = document.getElementById('card-grid');

    let fBaseline = getFilteredData(appState.dataBaseline);
    let fCurrent = getFilteredData(appState.dataCurrent);

    if (searchTerm) {
        // Cari RO yang memiliki Call Sign tersebut
        let targetRO = null;

        // Cari di current
        for (const row of appState.dataCurrent) {
            const callSign = (row.Call_Sign || "").toLowerCase().trim();
            if (callSign === searchTerm || callSign.includes(searchTerm)) {
                targetRO = row.Group_Unit_Kerja;
                break;
            }
        }

        // Jika tidak ditemukan di current, cari di baseline
        if (!targetRO) {
            for (const row of appState.dataBaseline) {
                const callSign = (row.Call_Sign || "").toLowerCase().trim();
                if (callSign === searchTerm || callSign.includes(searchTerm)) {
                    targetRO = row.Group_Unit_Kerja;
                    break;
                }
            }
        }

        // Filter data hanya untuk target RO
        if (targetRO) {
            fBaseline = fBaseline.filter(row => row.Group_Unit_Kerja === targetRO);
            fCurrent = fCurrent.filter(row => row.Group_Unit_Kerja === targetRO);
        }
    }

    const stats = {};

    // 1. Agregasi Data (Tetap sama)
    fBaseline.forEach(row => {
        const key = (row[columnName] || "N/A").toLowerCase().trim();
        if (!stats[key]) stats[key] = {
            name: row[columnName] || "N/A",
            baseline: 0,
            realisasi: 0,
            groupKanwil: (row["Group_Kanwil"] || "").trim(),
            wlType: (row["Work_Location_Type"] || "").trim()
        };
        stats[key].baseline++;
    });
    fCurrent.forEach(row => {
        const key = (row[columnName] || "N/A").toLowerCase().trim();
        if (stats[key]) stats[key].realisasi++;
        else if (key !== "N/A") stats[key] = {
            name: row[columnName] || "N/A",
            baseline: 0,
            realisasi: 1,
            groupKanwil: (row["Group_Kanwil"] || "").trim(),
            wlType: (row["Work_Location_Type"] || "").trim()

        };
    });

    // 🔥 FILTER by search Group Unit Kerja
    let filteredStats = Object.values(stats);
    if (appState.searchFilterGroupUnit && currentView === 'ro') {
        filteredStats = filteredStats.filter(s =>
            s.name.toLowerCase().trim().includes(appState.searchFilterGroupUnit)
        );
    }

    // 2. Sorting (Tetap sama dengan tambahan romawi)
    const sortedItems = filteredStats.sort((a, b) => {
        // 1. Prioritas Utama: Kantor Pusat selalu di nomor 1
        if (a.name === "Kantor Pusat") return -1;
        if (b.name === "Kantor Pusat") return 1;

        // 2. Deteksi Angka Romawi (Khusus untuk RO)
        // Mencari pola "Kanwil " diikuti huruf I, V, atau X
        const romanRegex = /^Kanwil\s+([IVX]+)/i;
        const matchA = a.name.match(romanRegex);
        const matchB = b.name.match(romanRegex);

        if (matchA && matchB) {
            const valA = romanToInt(matchA[1].toUpperCase());
            const valB = romanToInt(matchB[1].toUpperCase());
            if (valA !== valB) return valA - valB;
        }

        // 3. Jika bukan RO atau angka romawinya sama, gunakan abjad biasa
        return a.name.localeCompare(b.name, undefined, {
            sensitivity: 'base'
        });
    });

    // 3. Render Card
                   // 3. Render Card
    sortedItems.forEach(item => {
        const s = hcInfo(item.baseline, item.realisasi, 'Group');

        cardGrid.insertAdjacentHTML('beforeend', `
                        <div onclick="navigateTo('${nextView}', '${hcKutip(item.name)}', '${hcKutip(item.groupKanwil)}')" class="hc-card hc-c hc-click ${s.cls}">
                            <div class="hc-name hc-tall">${item.name}</div>
                            <div class="hc-row">
                                ${hcDonut(s, 92, 3.8, 16)}
                                <div style="min-width:0">
                                    <div style="font-size:28px;font-weight:800;line-height:1">${hcAngka(item.realisasi)}</div>
                                    <div class="hc-small" style="margin:4px 0 8px">existing · baseline ${hcAngka(item.baseline)}</div>
                                    <span class="hc-pill">${s.ket}</span>
                                </div>
                            </div>
                        </div>`);
    });
}
