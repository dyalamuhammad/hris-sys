// function untuk render group yang kiri kanan dengan cabang
function renderLevelGroup(columnName, currentView, nextView) {
    const container = document.getElementById('main-content');
    const fBaseline = getFilteredData(appState.dataBaseline);
    const fCurrent = getFilteredData(appState.dataCurrent);

    // Agregasi data (Logika sama dengan Generic)
    const stats = {};
    fBaseline.forEach(d => {
        const name = (d[columnName] || "Unknown").toLowerCase();
        if (!stats[name]) stats[name] = { 
            originalName: d[columnName] || "Unknown", // simpan nama asli
            b: 0, 
            r: 0,
            gK: (d["Group_Kanwil"]),
            wlType: (d["Work_Location_Type"])
        };
        stats[name].b++;
    });
    fCurrent.forEach(d => {
        const name = (d[columnName] || "Unknown").toLowerCase();
        if (!stats[name]) stats[name] = { 
            originalName: d[columnName] || "Unknown", // simpan nama asli
            b: 0, 
            r: 0,
            gK: (d["Group_Kanwil"]),
            wlType: (d["Work_Location_Type"])
        };
        stats[name].r++;
    });

    const items = Object.entries(stats).map(([name, val]) => ({
        name: val.originalName,
        baseline: val.b,
        realisasi: val.r,
        groupKanwil: val.gK,
        wlType: val.wlType
    }));

    // --- LOGIKA SKIP OTOMATIS ---
    // Jika hanya ada 1 group, langsung lompat ke view berikutnya (cabang)
    if (items.length === 1) {
        const singleGroupName = items[0].name;
        // Gunakan setTimeout agar tidak terjadi tabrakan render (race condition)
        setTimeout(() => {
            navigateTo('cabang', singleGroupName);
        }, 10); 
        return; // Hentikan render level group
    }

    container.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-6" id="group-grid"></div>`;
    const groupGrid = document.getElementById('group-grid');

                items.forEach(item => {
        const s = hcInfo(item.baseline, item.realisasi, 'Unit');
        const cabang = {};

        const hitung = (data, kolom) => data
            .filter(d => (d[columnName] || "Unknown").toLowerCase() === item.name.toLowerCase())
            .forEach(d => {
                const nama = (d.Organization_Unit || "").trim();
                const key = nama.toLowerCase();
                if (!cabang[key]) cabang[key] = { nama, b: 0, r: 0, kelas: "-" };
                cabang[key][kolom]++;
                if (cabang[key].kelas === "-") cabang[key].kelas = d.Kelas_Outlet || "-";
            });
        hitung(fBaseline, 'b');
        hitung(fCurrent, 'r');

        const baris = Object.values(cabang)
            .sort((a, b) => (b.r - b.b) - (a.r - a.b) || a.nama.localeCompare(b.nama))
            .map(c => {
                const sc = hcInfo(c.b, c.r, 'Cabang');
                return `
                            <tr onclick="navigateTo('cabang', '${hcKutip(c.nama)}', '${hcKutip(item.groupKanwil)}', '${hcKutip(item.wlType)}')">
                                <td>${c.nama}</td>
                                <td>${hcAngka(c.b)}</td>
                                <td>${hcAngka(c.r)}</td>
                                <td class="${sc.cls}" ${sc.cls ? '' : 'style="--s:#fff1f2;--t:#be123c"'}><span class="hc-tag">${sc.gap}</span></td>
                                <td>${c.kelas}</td>
                            </tr>`;
            }).join('');

        groupGrid.insertAdjacentHTML('beforeend', `
                    <div class="hc-card ${s.cls}">
                        <div class="hc-top">
                            ${hcDonut(s, 84, 3.8, 15)}
                            <div style="flex:1;min-width:140px">
                                <div class="hc-name">${item.name}</div>
                                <div class="hc-small" style="margin:2px 0 6px">${Object.keys(cabang).length} cabang</div>
                                <span class="hc-pill">${s.ket}</span>
                            </div>
                            ${hcKotak(item.baseline, item.realisasi, s)}
                        </div>
                        <div class="hc-scroll">
                            <table class="hc-table">
                                <thead><tr><th>Daftar Cabang</th><th>Baseline</th><th>Existing</th><th>Gap</th><th>Kelas</th></tr></thead>
                                <tbody>${baris}</tbody>
                            </table>
                        </div>
                    </div>`);
    });
}
