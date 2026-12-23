// function untuk render nama pegawai nya berupa list
function renderLevelEmployee() {
    const displayPosition = getJobTitleByCode(appState.selectedPosition);

    const container = document.getElementById('main-content');

    // 1. Ambil data dari kedua sumber berdasarkan filter yang aktif
    let filteredBaseline = getFilteredData(appState.dataBaseline);
    let filteredCurrent = getFilteredData(appState.dataCurrent);

    // 🔥 Normalisasi data setelah filter (untuk tampilan Organization_Unit)
    filteredBaseline = filteredBaseline.map(row => normalizeRow(row));
    filteredCurrent = filteredCurrent.map(row => normalizeRow(row));

    // Hitung jumlah murni dari masing-masing filter
    const totalManning = getManningByJobCode(appState.selectedPosition);
    const totalBaseline = filteredBaseline.length;
    const totalCurrent = filteredCurrent.length;
    const gap = filteredCurrent.length - filteredBaseline.length;

    // 2. Buat Map untuk mempercepat pengecekan status
    const baselineMap = new Map(filteredBaseline.map(e => [e.Employee_No, e]));
    const currentMap = new Map(filteredCurrent.map(e => [e.Employee_No, e]));

    // 3. Gabungkan semua NIP unik dari kedua data
    const allEmployeeNos = Array.from(new Set([
        ...filteredBaseline.map(e => e.Employee_No),
        ...filteredCurrent.map(e => e.Employee_No)
    ]));

 // 4. Proses data untuk menentukan status
    const combinedData = allEmployeeNos.map(nip => {
    const inBaseline = baselineMap.get(nip);
    const inCurrent = currentMap.get(nip);

    let status = "";
    let rowClass = "bg-white";
    let empData = inCurrent || inBaseline;

    // 1. Cari data secara global di kedua periode
    let globalBaseline = appState.dataBaseline.find(b => 
        String(b["Employee_No"] || "").trim() === String(nip || "").trim()
    );
    let globalCurrent = appState.dataCurrent.find(c => 
        String(c["Employee_No"] || "").trim() === String(nip || "").trim()
    );

    // 🔥 Normalisasi data global juga
    if (globalBaseline) globalBaseline = normalizeRow(globalBaseline);
    if (globalCurrent) globalCurrent = normalizeRow(globalCurrent);

    if (inBaseline && globalCurrent) {
        // --- KASUS: PEGAWAI KELUAR DARI POSISI LAMA (PROMOTED/MUTATED OUT) ---
        const lvOld = parseInt((inBaseline["Level"] || "N99").replace(/\D/g, ''));
        const lvNew = parseInt((globalCurrent["Level"] || "N99").replace(/\D/g, ''));

        if (inBaseline["Organization_Unit"] !== globalCurrent["Organization_Unit"]) {
            status = `MUTATED TO ${globalCurrent["Organization_Unit"]}`;
            rowClass = "bg-blue-50/30";
        } else if (inBaseline["Employee_Position"] !== globalCurrent["Employee_Position"]) {
            if (lvNew < lvOld) status = `PROMOTED TO ${globalCurrent["Employee_Position"]}`;
            else if (lvNew > lvOld) status = `DEMOTED TO ${globalCurrent["Employee_Position"]}`;
            else status = `MUTATED TO ${globalCurrent["Employee_Position"]}`;
            
            if (!inCurrent) rowClass = "bg-blue-50/30";
        } else {
            status = "EXISTING";
        }
    } 
    else if (!inBaseline && inCurrent) {
        // --- KASUS: PEGAWAI MASUK KE POSISI BARU (PROMOTED/MUTATED IN) ---
        
        // Cek: Apakah dia sebelumnya sudah ada di perusahaan (Baseline Global)?
        if (globalBaseline) {
            const lvOld = parseInt((globalBaseline["Level"] || "N99").replace(/\D/g, ''));
            const lvNew = parseInt((inCurrent["Level"] || "N99").replace(/\D/g, ''));

            if (globalBaseline["Organization_Unit"] !== inCurrent["Organization_Unit"]) {
                status = `MUTATED FROM ${globalBaseline["Organization_Unit"]}`;
            } else {
                if (lvNew < lvOld) status = `PROMOTED FROM ${globalBaseline["Employee_Position"]}`;
                else if (lvNew > lvOld) status = `DEMOTED FROM ${globalBaseline["Employee_Position"]}`;
                else status = `MUTATED FROM ${globalBaseline["Employee_Position"]}`;
            }
            rowClass = "bg-blue-50/20"; // Warna biru tipis untuk pergerakan internal
        } else {
            // Benar-benar tidak ada di data lama sama sekali
            status = "NEW HIRE / PROBATION";
            rowClass = "bg-emerald-50/50";
        }
    } 
    else if (inBaseline && !globalCurrent) {
        // --- KASUS: BENAR-BENAR RESIGN (TIDAK ADA DI DATA BARU MANA PUN) ---
        status = "RESIGNED / TERMINATED";
        rowClass = "bg-red-50/50 italic opacity-70";
    }

    return { ...empData, status, rowClass };
});

    // --- STEP SORTING ABJAD DISINI ---
    combinedData.sort((a, b) => {
        const nameA = (a.Employee_Name || "").toUpperCase();
        const nameB = (b.Employee_Name || "").toUpperCase();
        return nameA.localeCompare(nameB);
    });

    // 5. Render ke Tabel
    let rows = combinedData.map(emp => {
        const tmtKey = cariKolomTMT(emp);
        const tmtDate = emp.TMT_Menjabat || emp.TMT_Jabatan_Terakhir || (tmtKey ? emp[tmtKey] : '-') || '-';
        
        // Tentukan warna badge berdasarkan status
       let badgeClass = "bg-slate-100 text-slate-500";
        if (emp.status.includes('PROMOTED') || emp.status === 'NEW HIRE / PROBATION') {
            badgeClass = "bg-emerald-100 text-emerald-700";
        } else if (emp.status.includes('DEMOTED') ) {
            badgeClass = "bg-red-100 text-red-700";
        } else if (emp.status.includes('MUTATED') || emp.status === 'RESIGNED / TERMINATED') {
            badgeClass = "bg-blue-100 text-blue-700";
        }
         let rowClass = "";

        if (emp.status.includes('FROM') || emp.status.includes("NEW HIRE")) {
            rowClass = "bg-emerald-50/50"; // Hijau muda untuk orang baru
        } else if (emp.status.includes('TO') || emp.status.includes('RESIGNED / TERMINATED')) {
            rowClass = "bg-red-100 italic opacity-70"; // Merah muda/transparan untuk yang keluar
        } else {
            rowClass = "bg-white"; // Standar
        }
        return`
                <tr class="border-b border-slate-100 text-sm ${rowClass} transition-colors">
                    <td class="p-4 font-mono font-bold text-slate-500">${emp.Employee_No}</td>
                    <td class="p-4">
                        <div class="font-bold text-slate-800">${emp.Employee_Name}</div>
                        <div class="text-[10px] text-slate-400 uppercase font-medium tracking-tighter">${emp.Employee_Position}</div>
                        ${emp.movementDetail || ''}
                    </td>
                    <td class="p-4 text-slate-800 font-bold text-xs">${tmtDate}</td>
                    <td class="p-4 text-right">
                        <span class="px-2 py-1 rounded text-[10px] font-black tracking-widest ${badgeClass}">
                            ${emp.status}
                        </span>
                    </td>
                </tr>
            `;
}).join("");

    container.innerHTML = `
                <div class="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden card-animate">
                    <div class="p-6 bg-slate-900 text-white flex justify-between items-center">
                        <div>
                            <h2 class="text-xl font-bold tracking-tight">${displayPosition}</h2>
                            <p class="text-xs text-slate-400 mt-1 uppercase tracking-widest font-medium">${appState.selectedCabang}</p>
                        </div>
                        <div class="flex gap-3">
                            <div class="text-right">
                                <div class="text-2xl font-black">${totalManning}</div>
                                <div class="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Manning</div>
                            </div>
                            <div class="text-right">
                                <div class="text-2xl font-black">${totalBaseline}</div>
                                <div class="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Baseline</div>
                            </div>
                            <div class="text-right">
                                <div class="text-2xl font-black">${totalCurrent}</div>
                                <div class="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Existing</div>
                            </div>
                            <div class="text-right">
                                <div class="text-2xl font-black ${gap > 0 ? THEME.text.positive : gap < 0 ? THEME.text.negative :''}">${gap > 0 ? '<span class="text-xs">+</span>' + gap : gap}</div>
                                <div class="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">GAP</div>
                            </div>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead class="bg-slate-50 text-[10px] uppercase font-black text-slate-400 border-b">
                                <tr>
                                    <th class="p-4">NIP</th>
                                    <th class="p-4">Employee Information</th>
                                    <th class="p-4">TMT Jabatan Terakhir</th>
                                    <th class="p-4 text-right">Movement Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rows.length > 0 ? rows : '<tr><td colspan="4" class="p-10 text-center text-slate-400">No records found.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>`;
    }
