function renderLevelSummary(sortedItems) {
    // Group by level
    const levelStats = {};

    // Hitung manning per level, FILTER by group
    const currentGroup = appState.selectedGroup || appState.selectedCabang || "";
    const manningByLevel = {};
    (appState.dataManning || []).forEach(row => {
        if (String(row.Group || "").trim().toLowerCase() !== currentGroup.trim().toLowerCase()) return;
        const lvl = String(row.Level || "").trim();
        const m = parseFloat(row.Manning) || 0;
        if (lvl) manningByLevel[lvl] = (manningByLevel[lvl] || 0) + m;
    });

    sortedItems.forEach(item => {
        const lvl = item.level || "N/A";

        if (!levelStats[lvl]) {
            levelStats[lvl] = {
                level: lvl,
                levelSort: item.levelSort,
                baseline: 0,
                realisasi: 0,
                manning: 0
            };
        }

        levelStats[lvl].baseline += item.baseline;
        levelStats[lvl].realisasi += item.realisasi;
    });

    Object.values(levelStats).forEach(s => {
        s.manning = manningByLevel[s.level] || 0;
    });

    // Sort by level
    const sorted = Object.values(levelStats)
        .sort((a, b) => a.levelSort - b.levelSort);

    const rows = sorted.map(s => {
        const gap = s.realisasi - s.baseline;

        const gapColor =
            gap > 0
                ? 'text-blue-600'
                : gap < 0
                    ? 'text-red-600'
                    : 'text-emerald-600';

        const gapBg =
            gap > 0
                ? 'bg-blue-50'
                : gap < 0
                    ? 'bg-red-50'
                    : 'bg-emerald-50';
       

        return `
            <tr class="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">

                <!-- Level -->
                <td class="px-4 py-3">
                    <span class="text-xs font-black text-slate-700 uppercase tracking-wider">
                        ${s.level}
                    </span>
                </td>

                <!-- Manning -->
                <td class="px-4 py-3 text-right">
                    <span class="text-sm font-bold text-slate-500">
                        ${s.manning}
                    </span>
                </td>

                <!-- Baseline -->
                <td class="px-4 py-3 text-right">
                    <span class="text-sm font-bold text-slate-500">
                        ${s.baseline}
                    </span>
                </td>

                <!-- Existing / Realisasi -->
                <td class="px-4 py-3 text-right">
                    <span class="text-sm font-black text-slate-800">
                        ${s.realisasi}
                    </span>
                </td>
            </tr>
        `;
    }).join('');

     // Calculate total
        const totalBaseline = sorted.reduce((sum, s) => sum + s.baseline, 0);
        const totalRealisasi = sorted.reduce((sum, s) => sum + s.realisasi, 0);
        const totalGap = totalRealisasi - totalBaseline;
        const totalManning = sorted.reduce((sum, s) => sum + s.manning, 0);

        const totalGapColor =
            totalGap > 0 ? 'text-blue-600' :
            totalGap < 0 ? 'text-red-600' :
            'text-emerald-600';

        const totalGapBg =
            totalGap > 0 ? 'bg-blue-50' :
            totalGap < 0 ? 'bg-red-50' :
            'bg-emerald-50';

    return `
        <div class="mb-6">

            <!-- Section Header -->
            <div class="flex items-center gap-3 mb-3">
                <span class="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    Ringkasan per Level
                </span>

                <div class="h-[1px] flex-1 bg-slate-200"></div>
            </div>

            <!-- Table -->
            <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

                <div class="overflow-x-auto custom-scrollbar">

                    <table class="w-full min-w-[500px]">

                        <thead>
                            <tr class="bg-slate-50 border-b border-slate-200">

                                <th class="px-4 py-3 text-left text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    Level
                                </th>

                                <th class="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    Manning
                                </th>
                                <th class="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    Baseline
                                </th>

                                <th class="px-4 py-3 text-right text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                    Existing
                                </th>

                                

                            </tr>
                        </thead>

                        <tbody>
                            ${rows}
                        </tbody>
                        <tfoot>
                            <tr class="bg-slate-50 border-t-2 border-slate-200">

                                <td class="px-4 py-3">
                                    <span class="text-xs font-black text-slate-800 uppercase tracking-wider">
                                        Total
                                    </span>
                                </td>

                                <td class="px-4 py-3 text-right">
                                    <span class="text-sm font-black text-slate-700">
                                        ${totalManning}
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <span class="text-sm font-black text-slate-700">
                                        ${totalBaseline}
                                    </span>
                                </td>

                                <td class="px-4 py-3 text-right">
                                    <span class="text-sm font-black text-slate-800">
                                        ${totalRealisasi}
                                    </span>
                                </td>


                            </tr>
                        </tfoot>

                    </table>

                </div>

            </div>
        </div>
    `;
}

function getBibitTadByOutlet(outletName) {
    const match = (arr) => (arr || []).filter(r =>
        String(r.OUTLET || "").toLowerCase().trim() ===
        String(outletName || "").toLowerCase().trim()
    );
    return {
        bibit: match(appState.dataBibit),
        tad: match(appState.dataTad)
    };
}

function renderBibitTadSection(outletName) {
    const { bibit, tad } = getBibitTadByOutlet(outletName);

    const buildList = (arr, color, label) => {
        if (!arr.length) return `
                    <div class="text-xs text-slate-400 italic p-4 text-center">
                        Tidak ada pegawai ${label} di outlet ini
                    </div>`;
        return arr.map((p, i) => `
            <div class="flex items-start gap-3 py-3 px-3 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                <span class="text-xs font-black ${color.text} w-6 mt-1">${i + 1}</span>
                <div class="flex-1 min-w-0 flex justify-between items-start gap-4">
                    <div class="min-w-0 flex-1">
                        <div class="text-sm font-bold text-slate-800 truncate">${p["NAMA_LENGKAP"] || "-"}</div>
                        <div class="text-[11px] text-slate-500 font-medium mt-0.5 truncate">${p.JABATAN || "-"}</div>
                    </div>
                    <div class="text-right flex-shrink-0">
                        <div class="text-sm font-bold text-slate-600">${p.NIP || "-"}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">Kode: ${p.Kode_Posisi || "-"}</div>
                    </div>
                </div>
            </div>
        `).join('');
    };

    return `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 mb-6">
                    <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div class="p-4 bg-amber-50 border-b border-amber-100 flex justify-between items-center">
                            <div class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-amber-600 text-lg">school</span>
                                <h3 class="text-sm font-black text-amber-700 uppercase tracking-wider">Pegawai Trainee</h3>
                            </div>
                            <span class="text-[10px] font-black text-amber-600 bg-white px-2 py-1 rounded-full">${bibit.length} orang</span>
                        </div>
                        <div class="max-h-80 overflow-y-auto custom-scrollbar">
                            ${buildList(bibit, {text: 'text-amber-600'}, 'Trainee')}
                        </div>
                    </div>

                    <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div class="p-4 bg-purple-50 border-b border-purple-100 flex justify-between items-center">
                            <div class="flex items-center gap-2">
                                <span class="material-symbols-outlined text-purple-600 text-lg">groups</span>
                                <h3 class="text-sm font-black text-purple-700 uppercase tracking-wider">Pegawai Outsource</h3>
                            </div>
                            <span class="text-[10px] font-black text-purple-600 bg-white px-2 py-1 rounded-full">${tad.length} orang</span>
                        </div>
                        <div class="max-h-80 overflow-y-auto custom-scrollbar">
                            ${buildList(tad, {text: 'text-purple-600'}, 'Outsource')}
                        </div>
                    </div>
                </div>
            `;
}

function getManningByJobCode(jobCode) {
const currentGroup = appState.selectedGroup || appState.selectedCabang || "";
const row = (appState.dataManning || []).find(r =>
String(r.Job_Code_System || "").trim() === String(jobCode || "").trim() &&
String(r.Group || "").trim().toLowerCase() === currentGroup.trim().toLowerCase()
);
return row ? (parseFloat(row.Manning) || 0) : 0;
}
