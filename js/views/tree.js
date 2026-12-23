function renderTreeView(container, fBaseline, fCurrent, fMaster, nextView, columnName) {
    const stats = {};
    const getLevelNum = (str) => {
        const match = str.match(/N(\d+)/);
        if (!match) return 99;
        let num = parseInt(match[1]);
        if (str.includes('*')) num += 0.5;
        return num;
    };

   // --- TAHAP 1: BANGUN RUMAH DARI MASTER ---
    fMaster.forEach(row => {
        const levelCode = (row["Level"] || "N99").trim();
        const empJobCode = (row["Job_Code_System"] || "");
        const groupKanwil = (row["Organization"] || "");
        const jobTitle = (row["Job_Title"] || "");
        
        const key = empJobCode;

        if (!empJobCode) return; // Skip jika tidak ada job code

        if (!stats[key]) {
            stats[key] = {
                name: jobTitle,
                nameList: new Set(), // Kumpulan job_title unik
                level: levelCode,
                levelSort: getLevelNum(levelCode),
                groupKanwil: groupKanwil,
                jobTitle: jobTitle,
                manager: (row["REPORT_CODE_SYSTEM"] || ""),
                managerName: "Vacant", // Default
                empJobCode: empJobCode,
                empName: "", 
                nip: "",
                groupUnit: (row["Unit_Kerja"] || "").trim(),
                jobActivation: row["Job_Activation"] || "",   // <-- TAMBAH INI
                baseline: 0,
                realisasi: 0
            };
        }
        stats[key].nameList.add(jobTitle);
    });

    // Setelah semua data master diproses, gabungkan job_title dengan separator " / "
    Object.values(stats).forEach(stat => {
        if (stat.nameList.size > 1) {
            stat.name = Array.from(stat.nameList).join(" / ");
        } else {
            stat.name = Array.from(stat.nameList)[0] || stat.name;
        }
    });

    // --- TAHAP 2: ISI DATA DARI BASELINE & CURRENT ---
    // Gunakan fungsi pembantu agar tidak duplikasi code
    const fillStats = (row, type) => {
        const normalizedRow = normalizeRow(row);
        const levelCode = (normalizedRow["Level"] || "N99").trim();
        const empJobCode = (normalizedRow["Job_Code"] || "").trim();

        const key = empJobCode;

        if (stats[key]) {
            if (!stats[key].groupKanwil) {
                stats[key].groupKanwil = (row["Group_Kanwil"] || "").trim();
            }
            if (type === 'realisasi') {
                const nameInRow = (row["Employee_Name"] || "").trim();
                const nipInRow = (row["Employee_No"] || "").trim();
                // Gabungkan nama jika lebih dari satu orang
                stats[key].nip = stats[key].nip 
                    ? `${stats[key].nip}, ${nipInRow}` 
                    : nipInRow;
                stats[key].empName = stats[key].empName 
                    ? `${stats[key].empName}, ${nameInRow}` 
                    : nameInRow;
                
                stats[key].managerName = (row["MGR_Employe_Name"] || "Vacant").trim();
            }
            stats[key][type]++;
        }
    };

    fBaseline.forEach(r => fillStats(r, 'baseline'));
    fCurrent.forEach(r => fillStats(r, 'realisasi'));

    const sortedItems = Object.values(stats).sort((a, b) => {
        const isAN3 = a.levelSort === 3 || a.levelSort === 3.5;
        const isBN3 = b.levelSort === 3 || b.levelSort === 3.5;

        if (isAN3 && isBN3) {
            // 1. Tetap utamakan levelSort DESC (3.5 dulu baru 3)
            if (a.levelSort !== b.levelSort) {
                return b.levelSort - a.levelSort;
            }
            
            // 2. Jika levelSort sama (sama-sama 3 atau sama-sama 3.5), 
            // urutkan berdasarkan Nama secara Alfanumerik (A-Z dan 1-9)
            return (a.name || "").localeCompare((b.name || ""), undefined, {
                numeric: true,
                sensitivity: 'base'
            });
        }
        // First sort by level so N0/N1/N2/N3 always come before N4+
        if (a.levelSort !== b.levelSort) return a.levelSort - b.levelSort;
        if (a.levelSort > 3) return (a.name || '').localeCompare(b.name || '');

        return 0;
    });    

    let htmlContent = '';
    let currentLevelInLoop = null;
    let managerGroups = {};
    const hasN2 = sortedItems.some(i => i.levelSort === 2);
    const hasDeputyPusat = sortedItems.some(i => i.levelSort == 3.5);
    // Helper untuk mencari siapa atasan N3 dari seorang bawahan
    const findN3LeaderKey = (currentManagerCode, allItems, groups, dilewati = new Set()) => {
        if (dilewati.has(currentManagerCode)) return null; // report code berputar
        dilewati.add(currentManagerCode);

        const directLeaderKey = Object.keys(groups).find(
            k => groups[k].leaderItem && groups[k].leaderItem.empJobCode === currentManagerCode
        );
        if (directLeaderKey) return directLeaderKey;

        const managerItem = allItems.find(i => i.empJobCode === currentManagerCode);
        if (managerItem && managerItem.levelSort > 3 && managerItem.manager) {
            return findN3LeaderKey(managerItem.manager, allItems, groups, dilewati);
        }
        return null;
    };

    // 2. Pilah Data
    sortedItems.forEach(item => {
        if (item.levelSort < 3 || (item.levelSort === 3.5 && item.groupKanwil === "Head Office")  || item.name == "Secretary" || item.jobTitle === "Branch Manager" || item.jobTitle === "Area Manager" ) {
            // RENDER N0 - N2 (Individual)
            htmlContent += renderPositionCard(item, nextView, false, true, hasDeputyPusat, hasN2);
        } else if (item.levelSort === 3 || (item.levelSort === 3.5 && item.groupKanwil == "Regional")) {
            // N3 = group leader, key by position name (unique per group)
            if (!managerGroups[item.name]) {
                managerGroups[item.name] = { 
                    leaderItem: { ...item, groupUnit: item.groupUnit }, 
                    members: [] 
                };
            }
        } else {
            // N4+ = find their N3 leader by matching MGR_Employe_Name up the chain
            // The key is the N3 position name — we need to find which N3 group this belongs to
            // Use item.manager to match against N3 empName
           const leaderKey = findN3LeaderKey(item.manager, sortedItems, managerGroups);

            if (leaderKey) {
                managerGroups[leaderKey].members.push(item);
            } else {
                // Jika benar-benar tidak ditemukan atasan N3, masukkan ke ghost group
                // Gunakan managerName atau managerCode sebagai identitas grup sementara
                const ghostKey = item.managerName || item.manager;
                if (!managerGroups[ghostKey]) {
                    managerGroups[ghostKey] = { leaderItem: null, members: [] };
                }
                managerGroups[ghostKey].members.push(item);
            }
        }
});

        // ── PEMETAAN N3 → DEPUTY ───────────────────────────────
const kode = v => String(v || '').trim();
const deputyCodes = new Set(
    sortedItems.filter(i => i.levelSort === 3.5).map(i => kode(i.empJobCode))
);

const anakDeputy = {};      // kode Deputy → daftar N3 di bawahnya
const n3LangsungN2 = [];    // N3 (dan Deputy Regional) yang langsung di bawah N2

Object.entries(managerGroups).forEach(([key, group]) => {
    const leader = group.leaderItem;
    const atasan = kode(leader && leader.manager);

    if (leader && leader.levelSort === 3 && deputyCodes.has(atasan)) {
        (anakDeputy[atasan] ||= []).push(key);
    } else {
        n3LangsungN2.push(key);
    }
});

console.log('Deputy:', [...deputyCodes]);
console.log('N3 lapor ke Deputy:', anakDeputy);
console.log('Langsung ke N2:', n3LangsungN2);

// ── PLT DETECTION ──────────────────────────────────────────────
// Collect all N2 names that already exist as real top-level cards
const existingN2Names = new Set(
    sortedItems
        .filter(i => i.levelSort < 3)
        .map(i => i.empName)
);

// For every N3 group whose manager is NOT an existing N2,
// that manager is a Plt → inject a virtual N2 card into top section
// and remove the ghost entry from managerGroups
const pltInjections = {};  // name → already injected?
// 3. Render Struktur Operasional
if (Object.keys(managerGroups).length > 0) {
htmlContent += `
            <div class="flex items-center gap-3 mt-3 mb-0">
                <div class="h-[2px] flex-1 bg-slate-300 z-50"></div>
            </div>`;
     htmlContent += `<div class="flex flex-row justify-center gap-8 custom-scrollbar pb-4">`;

const buatKolom = (key) => {
    const group = managerGroups[key];
    const leader = group.leaderItem;
    if (!leader && group.members.length === 0) return '';
    const isVacant = !leader || leader.realisasi === 0;
    const punyaN3 = leader && anakDeputy[kode(leader.empJobCode)];
    if (isVacant && group.members.length === 0 && !punyaN3) return '';
   const leaderName = (leader && leader.empName && leader.empName.trim() !== "")
? (() => {
const names = leader.empName.split(",").map(n => n.trim());

return names.length === 1
    ? `<span class="flex items-center text-center gap-1 text-xs justify-center">${names[0]}</span>`
    : `<div class="flex flex-col px-3 gap-1">
                ${names.map((n, i) => `
                    <span class="flex items-center gap-1 text-xs">
                        <span class="w-4 h-4 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-black shrink-0">
                            ${i + 1}
                        </span>
                        <span>${n}</span>
                    </span>
                `).join("")}
              </div>`;
})()
: `<span class="text-red-500">Vacant</span>`;
    const leaderPosition = leader ? leader.empJobCode : "Department Head";
    const leaderPositionName = leader ? leader.name : "Department Head";
    const leaderLevel    = leader ? leader.level : "";
    const leaderPerc = (() => {
        if (!leader) return "0";
        if (leader.baseline === 0) {
            // Jika budget 0 tapi ada orangnya, anggap 100% (penuh)
            return leader.realisasi > 0 ? "100.0" : "0.0";
        }
        return ((leader.realisasi / leader.baseline) * 100).toFixed(1);
    })();            
    const leaderGap   = leader ? leader.realisasi - leader.baseline : 0;
    const leaderColor = leaderGap > 0 ? THEME.text.positive : leaderGap == 0 ? THEME.text.neutral : THEME.text.negative;
    const leaderBar   = parseFloat(leaderPerc) > 100 ? 'bg-blue-500'   : (parseFloat(leaderPerc) >= 100 ? 'bg-emerald-500'   : 'bg-red-500');
    const isDeputy = leaderLevel.includes('*'); // Cek jika level N3*
    const borderColor = isDeputy ? 'border-amber-400 hover:border-amber-600' :  isVacant ? 'bg-red-50/50 border-red-400' : 'border-teal-500 hover:border-teal-700';
    const badgeColor = isDeputy ? 'text-amber-600' : isVacant ? THEME.text.negative : 'text-teal-600';

    const pltName = leader ? leader.manager : null;
    const pltRow  = pltName
        ? (fCurrent.find(r => (r["Employee_Name"] || "").trim() === pltName)
        || fBaseline.find(r => (r["Employee_Name"] || "").trim() === pltName))
        : null;
    // Only show as Plt if they belong to a DIFFERENT group (not the same group as the N3)
    const isDifferentGroup = pltRow && pltRow["Unit_Kerja"] !== (leader ? leader.groupUnit : null);
    const pltHtml = (pltRow && isDifferentGroup) ? `
                <div class="mb-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
                    <span class="material-symbols-outlined text-amber-500 text-sm">swap_horiz</span>
                    <div>
                        <span class="text-[9px] font-black text-amber-600 uppercase tracking-widest block">Group Head (Plt)</span>
                        <span class="text-xs font-bold text-slate-700">${pltName}</span>
                        <span class="text-[10px] text-slate-400 ml-1">${pltRow["Level"] || ""} · ${pltRow["Unit_Kerja"] || ""}</span>
                    </div>
                </div>` : '';


    return `
                <div class="w-[220px] flex flex-col pt-7 z-50">
                    ${pltHtml}

                    
                    
                   ${leader ? `
                   <div class="relative pl-6 pb-6 after:absolute after:left-0 after:top-1/2 after:bottom-0 after:w-[2px] after:bg-slate-300 ${(leader.jobActivation || leader.Job_Activation || "").toString().trim() === "Non Aktif" ? 'opacity-70 hover:opacity-100' : ''}">
                    ${(() => {
                        const isLeaderInactive = (leader.jobActivation || "").toString().trim() === "Non Aktif";
                        return isLeaderInactive ? `<div class="absolute -top-1 left-2 text-[9px] font-black text-white bg-slate-500 px-1.5 py-0.5 rounded uppercase tracking-widest z-30">Non-Aktif</div>` : '';
                    })()}
                <div class="absolute left-1/2 -translate-x-1/2 -top-[26px] w-[2px] h-[26px] bg-slate-400"></div>

                            <div class="absolute left-0 top-1/2 w-6 h-[2px] bg-slate-300 -translate-y-1/2"></div>
                            <div class="absolute -top-2.5 -right-5 z-20 flex items-center gap-1
                                bg-white rounded-full shadow-md ring-1 ring-slate-200
                                pl-1.5 pr-2 py-0.5">
                                <!-- Badge M (Manning) -->
                                <span class="flex items-center gap-0.5 text-xs font-black
                                            text-blue-700 bg-blue-50 rounded-full px-1.5 py-0.5 leading-none">
                                    <span class="w-1 h-1 rounded-full bg-blue-500"></span> M:${getManningByJobCode(leader ? leader.empJobCode : '')}
                                </span>
                                <!-- Badge B -->
                                <span class="flex items-center gap-0.5 text-xs font-black
                                text-slate-500 bg-slate-100 rounded-full px-1.5 py-0.5 leading-none">
                                <span class="w-1 h-1 rounded-full bg-slate-400"></span> B:${leader ? leader.baseline : 0}
                                </span>
                                <!-- Badge R -->
                                <span class="flex items-center gap-0.5 text-xs font-black
                                    text-teal-700 bg-teal-50 rounded-full px-1.5 py-0.5 leading-none">
                                <span class="w-1 h-1 rounded-full bg-teal-500"></span> E:${leader ? leader.realisasi : 0}
                                </span>
                            </div>
                                        <div onclick="navigateTo('${nextView}', '${leaderPosition.replace(/'/g, "\\'")}')" 
                                        class="mb-0 bg-white px-0 pb-2.5 rounded-lg inline-block w-[220px] cursor-pointer shadow-md transition-all">
                                            
                                            
                                            <!-- Header: Level + Name -->
                                            
                    <div class="flex items-start justify-between gap-2 mt-1">
                    <div class="min-w-0 flex-1">

                        <!-- ==== HEADER GRADIENT PENUH (Versi 3) ==== -->
                    <div class="relative ${(leader.jobActivation || leader.Job_Activation || "").toString().trim() === "Non Aktif" ? 'bg-slate-400' : 'bg-gradient-to-br from-teal-500 to-cyan-600'}
                                rounded-t-lg px-3 py-2.5 mb-2 -mx-0 overflow-hidden">
                    <h3 class="text-white text-center font-black italic text-xs leading-tight line-clamp-2
                                drop-shadow-sm relative z-10">
                        ${leaderPositionName}
                    </h3>
                        <!-- Dekorasi lingkaran blur -->
                        <div class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8
                                    rounded-full bg-white/10 blur-sm"></div>
                        </div>

                        <!-- ==== NAMA LEADER ==== -->
                        <p class="text-sm text-slate-800 text-center font-medium truncate pt-2 px-1">
                        ${leaderName}</p>

                    </div>
                    </div>


                    </div>
                    </div>` : `<div class="h-4"></div>`}


                    ${group.members.length > 0 ? `
        <div class="relative flex flex-col gap-0 pt-0">
            <!-- Vertical Line utama dari leader ke bawah -->
                        ${group.members
                            .sort((a, b) => {
                                const nameA = a.name || '';
                                const nameB = b.name || '';

                                const isStaffA = nameA.includes('Staff');
                                const isStaffB = nameB.includes('Staff');

                                if (isStaffA && !isStaffB) return 1;
                                if (!isStaffA && isStaffB) return -1;

                                // 1. Bersihkan nama untuk mendapatkan "Grup Bisnis"
                                // TAMBAHKAN 'Senior' dan kata kunci lainnya di RegEx ini agar grup bisnisnya sinkron
                                const cleanA = nameA.replace(/Senior|Section Head|Senior Officer|Team Leader|Senior Relationship Manager|Relationship Manager|Manager|Officer|Supervisor|Staff/g, '').trim();
                                const cleanB = nameB.replace(/Senior|Section Head|Senior Officer|Team Leader|Senior Relationship Manager|Relationship Manager|Manager|Officer|Supervisor|Staff/g, '').trim();

                                // 2. PRIORITAS UTAMA: Bandingkan Grup Bisnis (agar "Business Analyst" berkumpul jadi satu)
                                if (cleanA !== cleanB) {
                                    return cleanA.localeCompare(cleanB);
                                }

                                // 3. PRIORITAS KEDUA: Tentukan Rank Jabatan
                                const getRank = (name) => {
                                    // Rank 1: Jabatan Lead/Head/Senior Officer
                                    if (name.includes('Section Head') || name.includes('Senior Officer') || name.includes('Senior Relationship Manager') || name.includes('Team Leader') || name.includes('Manager')) return 1;
                                    
                                    // Rank 2: Tambahkan deteksi khusus kata "Senior" di depan nama posisi
                                    if (name.startsWith('Senior')) return 2;
                                    
                                    // Rank 3: Posisi Analyst/Officer/Supervisor biasa
                                    if (name.includes('Relationship Manager') || name.includes('Officer') || name.includes('Supervisor') || name.includes('Analyst')) return 3;
                                    
                                    if (name.includes('Staff')) return 999;
                                    return 4;
                                };

                                const rankA = getRank(nameA);
                                const rankB = getRank(nameB);

                                if (rankA !== rankB) {
                                    return rankA - rankB; // Rank terkecil (paling senior) akan di atas
                                }

                                // 4. Jika rank sama, urutkan alfabetis
                                return nameA.localeCompare(nameB);
                            })
                        .map((p, idx, arr) => {
                    const isLast = idx === arr.length - 1;
                 return `
                    <div class="relative pl-6
                        before:absolute
                        before:left-0
                        before:top-0
                        before:h-1/2
                        before:w-[2px]
                        before:bg-slate-300
                        ${!isLast
                            ? 'after:absolute after:left-0 after:top-1/2 after:bottom-0 after:w-[2px] after:bg-slate-300'
                            : ''
                        }
                    ">
                        <!-- Horizontal connector -->
                        <div class="absolute left-0 top-1/2 w-6 h-[2px] bg-slate-300 -translate-y-1/2"></div>

                        ${renderPositionCard(p, nextView, false, true, hasDeputyPusat, hasN2, true)}
                    </div>
                `;
                })
                .join('')
                    }
                    </div>
                     ` : ''}
                </div>`;
       };

const deputyPunyaKolom = new Set();

n3LangsungN2.forEach(key => {
    const group = managerGroups[key];
    const leader = group.leaderItem;
    const kd = leader && leader.levelSort === 3.5 ? kode(leader.empJobCode) : null;
    if (kd) deputyPunyaKolom.add(kd);

    const kolom = buatKolom(key);
    const anak = ((kd && anakDeputy[kd]) || []).map(buatKolom).filter(Boolean);

    if (!anak.length) {
        htmlContent += kolom;
        return;
    }

    const garisTurun = group.members.length ? 'h-6' : '-mt-8 h-14';

    htmlContent += `
                <div class="flex flex-col items-center">
                    <div class="relative -left-6">${kolom}</div>
                    <div class="w-[2px] ${garisTurun} bg-slate-400"></div>
                    <div class="flex items-start">
                        ${anak.map((html, i) => `
                            <div class="relative px-4">
                                ${i > 0 ? '<div class="absolute top-0 left-0 w-1/2 h-[2px] bg-slate-400"></div>' : ''}
                                ${i < anak.length - 1 ? '<div class="absolute top-0 right-0 w-1/2 h-[2px] bg-slate-400"></div>' : ''}
                                ${html}
                            </div>`).join('')}
                    </div>
                </div>`;
});

      // ── LAYOUT HEAD OFFICE ─────────────────────────────────
const deputyHO = sortedItems.find(i =>
    i.levelSort === 3.5 && i.groupKanwil === 'Head Office' && anakDeputy[kode(i.empJobCode)]
);

if (deputyHO) {
    const atas = sortedItems.filter(i => i !== deputyHO &&
        (i.levelSort < 3 || (i.levelSort === 3.5 && i.groupKanwil === 'Head Office') ||
         i.name == 'Secretary' || i.jobTitle === 'Branch Manager' || i.jobTitle === 'Area Manager'));
    const kartu = item => renderPositionCard(item, nextView, false, true, false, hasN2, false, true);

    const langsung = n3LangsungN2.map(buatKolom).filter(Boolean);
    const bawahDeputy = anakDeputy[kode(deputyHO.empJobCode)].map(buatKolom).filter(Boolean);
    const garis = posisi => `<div class="absolute bg-slate-400 ${posisi}"></div>`;

    htmlContent = `
                <div style="display:grid; grid-template-columns:minmax(240px,max-content) max-content; width:max-content; margin:0 auto;">
                    <div class="w-0 justify-self-end flex flex-col items-center -mb-3">
                        ${atas.filter(i => i.name != 'Secretary').map(i => `<div class="w-max">${kartu(i)}</div>`).join('')}
                    </div>
                    <div></div>

                    <div class="relative flex flex-col items-end justify-center pt-6 pr-8">
                        ${garis('right-0 top-0 bottom-0 w-[2px] translate-x-1/2')}
                        ${atas.filter(i => i.name == 'Secretary').map(s => `
                            <div class="relative">
                                ${garis('-right-8 top-1/2 w-8 h-[2px]')}
                                <div class="relative z-10">${kartu(s)}</div>
                            </div>`).join('')}
                    </div>

                    <div class="relative flex items-center justify-center pt-6 pb-6 px-4">
                        ${garis('left-0 top-1/2 w-1/2 h-[2px]')}
                        ${garis('left-1/2 -translate-x-1/2 top-1/2 bottom-0 w-[2px]')}
                        <div class="relative z-10">${kartu(deputyHO)}</div>
                    </div>

                    <div class="flex items-start justify-end">
                        ${langsung.map((html, i) => `
                            <div class="relative px-4">
                                ${i > 0 ? garis('top-0 left-0 w-1/2 h-[2px]') : ''}
                                ${garis('top-0 right-0 w-1/2 h-[2px]')}
                                ${html}
                            </div>`).join('')}
                    </div>

                    <div class="flex items-start justify-center">
                        ${bawahDeputy.map((html, i) => `
                            <div class="relative px-4">
                                ${i > 0 ? garis('top-0 left-0 w-1/2 h-[2px]') : ''}
                                ${i < bawahDeputy.length - 1 ? garis('top-0 right-0 w-1/2 h-[2px]') : ''}
                                ${html}
                            </div>`).join('')}
                    </div>
                </div>
                <div>`;
}
htmlContent += `</div> <p class="export-hide text-center mx-auto text-slate-50 italic text-4xl">Designed by LLS</p>`;
}
const summaryHtml = renderLevelSummary(sortedItems);

const outletName = appState.selectedGroup || appState.selectedCabang;
const bibitTadHtml = renderBibitTadSection(outletName);
    container.innerHTML = `
                <div class="pb-20 pt-10 mx-auto overflow-x-auto custom-scrollbar">

                    ${summaryHtml}

                    <div id="tree-export-area" class="pt-12 px-6 pb-6 min-w-full">
                        ${htmlContent}
                    </div>

                    ${bibitTadHtml}

                </div>
            `;
}

function renderPositionCard(item, nextView, isPlt = false, showEmpName = false, hasDeputyPusat = true, hasN2 = true, isN4Plus = false, polos = false) {
    const perc = (() => {
        if (item.baseline === 0) {
            return item.realisasi > 0 ? 200 : 0;
        }
        return (item.realisasi / item.baseline) * 100;
    })();   
    const percDisplay = perc.toFixed(2);         
    const gap   = item.realisasi - item.baseline;
    const statusColor = gap == 0 ? THEME.text.neutral : gap > 0 ? THEME.text.positive : THEME.text.negative;
    const barColor = perc > 100 ? 'bg-blue-500' : (perc >= 100 ? 'bg-emerald-500' : 'bg-red-500');
    const isN1 = item.levelSort == 1;
    const isN2 = item.levelSort == 2;
    const isN3 = item.levelSort == 3 || item.levelSort == 3.5;
    const isInactive = (item.jobActivation || item.Job_Activation || "").toString().trim() === "Non Aktif";
    const isAreaManager =  item.jobTitle === "Area Manager";
    const isBranchManager =  item.jobTitle === "Branch Manager";

    const isDeputyPusat = item.levelSort == 3.5 && item.groupKanwil === "Head Office"; // Khusus Deputy Pusat
    const isSecretary = item.name == "Secretary";
    const nipString = String(item.nip || "").toUpperCase();
    const isBibit = nipString.includes('TRN') || nipString.includes('MGT'); 
    const isTAD = nipString.includes('OUT'); 
    
    const bibitSuffix = isBibit ? ' (TRAINEE)' : isTAD ? ' (OUTSOURCE)' : '';
    // 1. Logika Class Dinamis (Hanya ubah N2 dan Deputy Pusat)
    let dynamicClass = "";
    if (isInactive && isSecretary) {
        dynamicClass = "mx-auto right-[181px] w-[220px] bg-slate-100 border border-dashed border-slate-400 opacity-75 shadow-sm hover:opacity-100";
    } else if (isInactive && isDeputyPusat) {
        dynamicClass = "mx-auto left-[181px] w-[220px] bg-slate-100 border border-dashed border-slate-400 opacity-75 shadow-sm hover:opacity-100";
    } else if (isInactive && !isN2 && !isN1 && !isAreaManager && !isBranchManager){
        dynamicClass = "mx-auto w-[220px] bg-slate-100 border border-dashed border-slate-400 opacity-75 shadow-sm hover:opacity-100";
    } else if (isInactive){
        dynamicClass = "mx-auto max-w-[350px] bg-slate-100 border border-dashed border-slate-400 opacity-75 shadow-sm hover:opacity-100";

    } else if (isN2 || isN1 || isAreaManager || isBranchManager) {
        dynamicClass = "mx-auto max-w-[350px] bg-teal-50 shadow-md hover:bg-teal-100";
    } else if (isDeputyPusat) {
        dynamicClass = "mx-auto left-[181px] w-[220px] bg-white shadow-lg shadow-sm";
    } else if (isSecretary) {
        dynamicClass = "mx-auto right-[181px] w-[220px] bg-white hover:bg-teal-100 shadow-lg shadow-sm";
    } else {
        dynamicClass = `bg-white w-[220px] border ${isPlt ? 'border-amber-300' : 'border-slate-200'} hover:border-teal-300 shadow-md`;
    }

                if (polos) dynamicClass = dynamicClass.replace(/(left|right)-\[181px\]/g, '');

     // 🔥 CONNECTOR LINE UNTUK N2 (bawah card)
   const n2Connector = isN2 ? `
                <div class="absolute left-1/2 -translate-x-1/2
                    -bottom-[${hasDeputyPusat && isInactive ? 148 : hasDeputyPusat ? 144 : 92}px]
                    w-[2px] h-[${hasDeputyPusat && isInactive ? 148 : hasDeputyPusat ? 144 : 92}px]
                    bg-slate-400">
                </div>
            ` : '';
        
        // 🔥 CONNECTOR LINE UNTUK N3 (samping card)
        const n3Connector = isDeputyPusat ? `
                <div class="absolute right-full top-1/2 -translate-y-1/2 w-[72px] h-[2px] bg-slate-400"></div>
                <div class="absolute left-1/2 -translate-x-1/2 -bottom-[94px] w-[2px] h-[94px] bg-slate-400"></div>
            ` : isN3 || isSecretary ? `<div class="absolute left-full top-1/2 -translate-y-1/2 w-[72px] h-[2px] bg-slate-400"></div>` : '';


    // 👇 Plt badge — only shown when isPlt = true
    const pltBadge = isPlt ? `
                <div class="flex items-center gap-1 mt-1">
                    <span class="material-symbols-outlined text-amber-500 text-xs">swap_horiz</span>
                    <span class="text-[9px] font-black text-amber-600 uppercase tracking-widest">Temporary Position</span>
                </div>` : '';

        // 🔥 Generate daftar nama pegawai untuk N4+ (list nomor)
        let employeeListHtml = '';

        if (isN4Plus) {
            if (item.empName) {
                const names = item.empName.split(',').map(n => n.trim()).filter(n => n);

                if (names.length > 0) {
                    const nameItems = names.map((n, idx) => {
                        const upperName = n.toUpperCase();
                        const isBibitName = upperName.includes('TRN') || upperName.includes('MGT');
                        const isTADName = upperName.includes('OUT');
                        const suffix = isBibitName ? ' (TRAINEE)' : isTADName ? ' (OUTSOURCE)' : '';

                        return `<span class="text-[9px] font-medium text-slate-800 block flex items-center gap-1.5">
                                    <div class="w-4 h-4 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-[9px] font-black shrink-0">
                                        ${idx + 1}
                                    </div>
                                    ${n}${suffix}
                                </span>`;
                    }).join('');

                    employeeListHtml = `
                                <div class="employee-list visible-employees p-3 space-y-0.5">
                                    ${nameItems}
                                </div>
                            `;
                }
            } else {
                employeeListHtml = `
                            <p class="text-xs font-black text-red-400 p-3 text-center">
                                Vacant
                            </p>
                        `;
            }
        }

    return `
        ${!hasN2 && item.levelSort === 3.5 ? `
         <div class="relative inline-block w-[280px] mb-0">
            <div class="absolute -top-2.5 -right-2.5 z-20 flex items-center gap-1
              bg-white rounded-full shadow-md ring-1 ring-slate-200
              pl-1.5 pr-2 py-0.5">
                   <!-- Badge M (Manning) -->
<span class="flex items-center gap-0.5 text-[9px] font-black
             text-blue-700 bg-blue-50 rounded-full px-1.5 py-0.5 leading-none">
    <span class="w-1 h-1 rounded-full bg-blue-500"></span> M:${getManningByJobCode(item ? item.empJobCode : '')}
</span>
                                        <!-- Badge B -->
                                        <span class="flex items-center gap-0.5 text-[9px] font-black
                 text-slate-500 bg-slate-100 rounded-full px-1.5 py-0.5 leading-none">
      <span class="w-1 h-1 rounded-full bg-slate-400"></span> B:${item.baseline}
                                        </span>
                                        <!-- Badge R -->
                                        <span class="flex items-center gap-0.5 text-[9px] font-black
                 text-teal-700 bg-teal-50 rounded-full px-1.5 py-0.5 leading-none">
      <span class="w-1 h-1 rounded-full bg-teal-500"></span> E:${item.realisasi}
                                        </span>
                                    </div>
            <div onclick="navigateTo('${nextView}', '${(appState.selectedCabang || '') + ' Head'}')" class="cursor-pointer mx-auto max-w-[220px] bg-teal-50 p-5 border-l-4 border-teal-500 hover:bg-teal-100 hover:shadow-lg shadow-sm transition-all mb-3 rounded-xl">
                <div class="flex justify-between items-start">
                    <div class="flex-1 pr-4">
                        <span class="text-[9px] font-black text-teal-500 uppercase block mb-1">Group Head</span>
                        <p class="text-xs font-black text-slate-800">Vacant</p>
                        <h4 class="text-slate-400 font-medium italic text-[10px] leading-tight">${appState.selectedCabang || ''} Head</h4>
                    </div>
                    <div class="text-right">
                        <p class="text-xs font-black text-blue-600">0%</p>
                        <p class="text-[9px] font-bold text-slate-400">GAP: 0</p>
                    </div>
                </div>
                <div class="flex items-center gap-4">
                    <div class="flex-1 h-1.5 bg-teal-100 rounded-full overflow-hidden">
                        <div class="bg-blue-500 h-full" style="width: 0%"></div>
                    </div>
                    <div class="flex gap-2 text-xs font-bold">
                        <span class="text-slate-400">B: 0</span>
                        <span class="text-teal-700">E: 0</span>
                    </div>
                </div>
            </div>
            </div>` : ''}

                   <div class="relative  w-fit mx-auto">


                                    <div class="absolute -top-2.5 ${polos ? '-right-2.5' : isDeputyPusat ? '-right-[183px]' : isSecretary ? 'right-[183px]' : '-right-2.5'} z-20 flex items-center gap-1
    bg-white rounded-full shadow-md ${isInactive ? 'ring-1 ring-slate-400 opacity-70' : 'ring-1 ring-slate-200'} pl-1.5 pr-2 py-0.5">
              <!-- Badge M (Manning) -->
<span class="flex items-center gap-0.5 text-[9px] font-black
             text-blue-700 bg-blue-50 rounded-full px-1.5 py-0.5 leading-none">
    <span class="w-1 h-1 rounded-full bg-blue-500"></span> M:${getManningByJobCode(item ? item.empJobCode : '')}
</span>
                                        <!-- Badge B -->
                                        <span class="flex items-center gap-0.5 text-[9px] font-black
                 text-slate-500 bg-slate-100 rounded-full px-1.5 py-0.5 leading-none">
      <span class="w-1 h-1 rounded-full bg-slate-400"></span> B:${item.baseline}
                                        </span>
                                        <!-- Badge R -->
                                        <span class="flex items-center gap-0.5 text-[9px] font-black
                 text-teal-700 bg-teal-50 rounded-full px-1.5 py-0.5 leading-none">
      <span class="w-1 h-1 rounded-full bg-teal-500"></span> E:${item.realisasi}
                                        </span>
                                    </div>
        <div onclick="navigateTo('${nextView}', '${(item.empJobCode || item.name).replace(/'/g, "\\'")}','${(item.groupKanwil || "").replace(/'/g, "\\'")}', '${(item.manager || "").replace(/'/g, "\\'")}')"
             class="${dynamicClass} transition-all cursor-pointer group mb-3 rounded-lg relative">
                ${polos ? '' : n2Connector}
                ${polos ? '' : n3Connector}

                <div class="flex justify-between items-start mb-0">
                <div class="flex-1">

                    <!-- ==== HEADER BERBACKGROUND (soft gradient) ==== -->
                <div class="relative -mx-0 -mt-0 ${isInactive ? 'bg-slate-300' : (isN2 || isDeputyPusat ? 'bg-gradient-to-br from-teal-500 to-cyan-600' : 'bg-teal-500/10 ring-1 ring-teal-100')}
                            px-3 py-2.5 rounded-t-lg">
                <h4 class="${isN1 || isN2 || isN3 || isBranchManager
                                ? (isInactive ? 'text-slate-600 font-black text-sm' : 'text-white font-black text-sm')
                                : 'text-slate-800 font-bold text-xs'}
                            leading-tight line-clamp-3 pr-2 text-center">
                    ${item.name}
                </h4>
                ${isInactive ? `
                <span class="absolute top-1 right-1 text-[8px] font-black text-white bg-slate-500 px-1.5 py-0.5 rounded uppercase tracking-widest">
                    Non-Aktif
                </span>
                ` : ''}
                <div class="absolute left-0 top-2 bottom-2 w-0.5 ${isInactive ? 'bg-slate-500' : 'bg-teal-400'} rounded-r"></div>
                </div>

                    <!-- ==== NAMA PEGAWAI / VACANT ==== -->
                    ${showEmpName && !isN4Plus
                    ? (item.empName
                        ? `<p class="${isN2 || isN1 ? 'text-sm' : 'text-xs'} font-medium
                                        ${isN2 ? 'text-slate-800' : 'text-slate-800 group-hover:text-teal-600'}
                                        leading-tight p-2 text-center">
                            ${item.empName} ${bibitSuffix}
                            </p>`
                        : `<p class="text-xs font-black text-red-400 p-2 text-center">Vacant</p>`)
                    : ''}

                    <!-- ==== LIST PEGAWAI (isN4Plus) ==== -->
                    ${isN4Plus ? employeeListHtml : ''}
                    ${pltBadge}
                </div>
                </div>
            </div>

        </div>`;
}

// ==================== TOGGLE EMPLOYEE NAMES ====================
let showEmployeeNames = true;

function setupEmployeeToggle() {
    const toggleBtn = document.getElementById('toggleEmployeeNames');
    if (!toggleBtn) return;
    
    // Hapus listener lama (untuk menghindari duplikasi)
    toggleBtn.removeEventListener('click', toggleAllEmployeeNames);
    toggleBtn.addEventListener('click', toggleAllEmployeeNames);
}

function toggleAllEmployeeNames() {
    showEmployeeNames = !showEmployeeNames;
    const lists = document.querySelectorAll('.employee-list');
    const toggleBtn = document.getElementById('toggleEmployeeNames');
    const label = document.getElementById('toggleEmployeeLabel');
    
    lists.forEach(list => {
        if (showEmployeeNames) {
            list.classList.remove('hidden-employees');
            list.classList.add('visible-employees');
            list.style.display = 'block';
        } else {
            list.classList.remove('visible-employees');
            list.classList.add('hidden-employees');
            list.style.display = 'none';
        }
    });
    
    if (toggleBtn) {
        const icon = toggleBtn.querySelector('.material-symbols-outlined');
        if (showEmployeeNames) {
            icon.textContent = 'visibility';
            if (label) label.textContent = 'Sembunyikan Nama Pegawai';
        } else {
            icon.textContent = 'visibility_off';
            if (label) label.textContent = 'Tampilkan Nama Pegawai';
        }
    }
}
