// function untuk render daftar jabatan yang berupa list
function renderListView(container, fBaseline, fCurrent, fMaster, nextView, columnName) {
     const stats = {};
     
     // Fungsi pembantu level (sama dengan tree view)
     const getLevelNum = (str) => {
         const match = str.match(/N(\d+)/);
         if (!match) return 99;
         let num = parseInt(match[1]);
         if (str.includes('*')) num += 0.5;
         return num;
     };

     // --- TAHAP 1: BANGUN RUMAH DARI MASTER (Grouping berdasarkan JOB_CODE) ---
     fMaster.forEach(row => {
         const levelCode = (row["Level"] || "N99").trim();
         const empJobCode = (row["Job_Code_System"] || "").trim();
         const jobTitle = (row["Job_Title"] || "").trim();
         const groupKanwil = (row["Organization"] || "");
         
         const key = empJobCode;
         
         if (!empJobCode) return; // Skip jika tidak ada job code
         
         if (!stats[key]) {
             stats[key] = {
                 name: jobTitle, // Akan di-update jika ada job_title berbeda
                 nameList: new Set(), // Kumpulan job_title unik
                 level: levelCode,
                 levelSort: getLevelNum(levelCode),
                 groupKanwil: groupKanwil,
                 jobTitle: jobTitle,
                 manager: (row["REPORT_CODE_SYSTEM"] || ""),
                 managerName: "Vacant",
                 empJobCode: empJobCode,
                 empName: "",
                 nip: "",
                 groupUnit: (row["Unit_Kerja"] || "").trim(),
                 jobActivation: row["Job_Activation"] || "",   // <-- TAMBAH INI
                 baseline: 0,
                 realisasi: 0
             };
         }
         
         // Tambahkan job_title ke dalam set untuk digabung nanti
         stats[key].nameList.add(jobTitle);
     });

     // Setelah semua data master diproses, gabungkan job_title dengan separator " / "
     Object.values(stats).forEach(stat => {
         if (stat.nameList.size > 1) {
             stat.name = Array.from(stat.nameList)[1] || Array.from(stat.nameList).join(" / ");
         } else {
             stat.name = Array.from(stat.nameList)[0] || stat.name;
         }
     });

     // --- TAHAP 2: ISI DATA DARI BASELINE & CURRENT ---
     const fillStats = (row, type) => {
         const normalizedRow = normalizeRow(row);
         const levelCode = (normalizedRow["Level"] || "N99").trim();
         const empJobCode = (normalizedRow["Job_Code"] || "").trim();

         const key = empJobCode;

         if (stats[key]) {
             if (type === 'realisasi') {
                 const nameInRow = (row["Employee_Name"] || "").trim();
                 stats[key].empName = stats[key].empName 
                     ? `${stats[key].empName}, ${nameInRow}` 
                     : nameInRow;
             }
             stats[key][type]++;
         }
     };

     fBaseline.forEach(r => fillStats(r, 'baseline'));
     fCurrent.forEach(r => fillStats(r, 'realisasi'));

     // Sorting berdasarkan Level (N1, N2, dst) lalu Nama
     const sortedItems = Object.values(stats).sort((a, b) => {
         if (a.levelSort !== b.levelSort) return a.levelSort - b.levelSort;
         return a.name.localeCompare(b.name);
     });

     // Desain Container List
     container.innerHTML = `
                <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div class="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                        <h3 class="text-sm font-bold text-slate-700 uppercase tracking-wider">Daftar Posisi Jabatan</h3>
                        <span class="text-[10px] text-slate-400 font-medium">Klik baris untuk melihat detail</span>
                    </div>
                    <div class="divide-y divide-slate-100" id="list-container"></div>
                </div>
            `;

 const listContainer = document.getElementById('list-container');

 sortedItems.forEach(item => {
     // Hitung Persen & Gap
     const perc = item.baseline > 0 
         ? ((item.realisasi / item.baseline) * 100).toFixed(1) 
         : (item.realisasi > 0 ? 100 : 0);
     const gap = item.realisasi - item.baseline;
     
     // Logika Warna Status (Sesuai ide Anda: 0% = Merah/Vacant)
     let bgColor = 'bg-red-500', 
         textColor = 'text-red-600', 
         cardBg = 'bg-white';

     if (gap > 0) {
         bgColor = 'bg-blue-500'; textColor = 'text-blue-600';
     } else if (gap === 0) {
         bgColor = 'bg-emerald-500'; textColor = 'text-emerald-600';
     } else if (gap < 0) {
         bgColor = 'bg-red-500'; textColor = 'text-red-600';
         cardBg = 'bg-blue-50/30'; // Highlight tipis untuk yang kosong
     }

     const displayEmpName = item.empName || '<span class="text-red-500 italic">Vacant</span>';

     const listHtml = `
                <div onclick="navigateTo('${nextView}', '${item.empJobCode.replace(/'/g, "\\'")}')" 
                    class="group flex flex-col md:flex-row md:items-center justify-between p-4 hover:bg-slate-50 cursor-pointer transition-all gap-4 ${cardBg}">
                    
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <span class="px-1.5 py-0.5 rounded text-[8px] font-black bg-slate-100 text-slate-500 uppercase">${item.level}</span>
                            <div class="text-sm font-bold text-slate-800 group-hover:text-teal-600 transition-colors truncate">${item.name}</div>
                        </div>
                        <div class="text-[11px] text-slate-500 mb-2">${displayEmpName}</div>
                        
                        <div class="flex items-center gap-3">
                            <span class="text-[10px] font-medium text-slate-400 uppercase">B: <b class="text-slate-600">${item.baseline}</b></span>
                            <span class="text-[10px] font-medium text-slate-400 uppercase">E: <b class="text-slate-600">${item.realisasi}</b></span>
                            <span class="text-[10px] font-medium text-slate-400 uppercase">Gap: <b class="${gap > 0 ? 'text-blue-500' : 'text-slate-600'}">${gap > 0 ? '+' + gap : gap}</b></span>
                        </div>
                    </div>

                    <div class="flex items-center gap-6 w-full md:w-64">
                        <div class="flex-1">
                            <div class="flex justify-between mb-1">
                                <span class="text-[10px] font-bold ${textColor}">${perc}%</span>
                            </div>
                            <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div class="${bgColor} h-full transition-all duration-1000" style="width: ${perc > 100 ? 100 : perc}%"></div>
                            </div>
                        </div>
                        <span class="material-symbols-outlined text-slate-300 group-hover:text-teal-500 group-hover:translate-x-1 transition-all">chevron_right</span>
                    </div>
                </div>
            `;
     listContainer.insertAdjacentHTML('beforeend', listHtml);
 });
}
