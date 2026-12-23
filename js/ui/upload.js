let _prefetchedCurrentData = null; // cache hasil parse saat validasi

function renderUploadUI() {
    // Kosongkan sidebar & navbar supaya tidak ada elemen nyangkut
    // document.getElementById('side-container').innerHTML = '';
    document.getElementById('nav-container').innerHTML = '';

    document.getElementById('main-content').innerHTML = `
                    <div class="max-w-5xl mx-auto mt-10">
                        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                            <div class="flex items-center gap-3 mb-6">
                                <div class="size-12 bg-teal-50 rounded-xl flex items-center justify-center">
                                    <span class="material-symbols-outlined text-teal-600">upload_file</span>
                                </div>
                                <div>
                                    <h2 class="text-xl font-black text-slate-800">Upload Data Excel</h2>
                                    <p class="text-xs text-slate-500 mt-1">Semua file wajib diisi agar dashboard dapat berjalan.</p>
                                </div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">Master Posisi <span class='text-red-500'>*</span></label>
                                    <input type="file" id="upload-master" accept=".xlsx"
                                        class="mt-1 block w-full text-sm border border-slate-200 rounded p-2 file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-bold hover:file:bg-teal-100">
                                </div>
                                <div>
                                    <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">Data Baseline <span class='text-red-500'>*</span></label>
                                    <input type="file" id="upload-baseline" accept=".xlsx"
                                        class="mt-1 block w-full text-sm border border-slate-200 rounded p-2 file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-bold hover:file:bg-teal-100">
                                </div>
                                <div>
                                    <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">Data Existing (Active, Inactive, Trainee, Outsource) <span class='text-red-500'>*</span></label>
                                    <input type="file" id="upload-current" accept=".xlsx"
                                        class="mt-1 block w-full text-sm border border-slate-200 rounded p-2 file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-teal-50 file:text-teal-700 file:font-bold hover:file:bg-teal-100">
                                </div>
                                <div>
                                    <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">Data Manning</label>
                                    <input type="file" id="upload-manning" accept=".xlsx"
                                        class="mt-1 block w-full text-sm border border-slate-200 rounded p-2 file:mr-3 file:py-2 file:px-4 file:rounded file:border-0 file:bg-red-50 file:text-red-700 file:font-bold hover:file:bg-red-100">
                                </div>
                            </div>

                            <button id="btn-process-upload"
                                class="mt-8 w-full bg-slate-900 hover:bg-teal-600 text-white text-xs font-black uppercase tracking-widest py-3 rounded-xl transition-all">
                                Proses & Simpan
                            </button>
                            <div id="upload-progress" class="hidden mt-2 w-full bg-slate-200 rounded-full h-2">
                                <div id="upload-progress-bar"
                                    class="bg-teal-500 h-2 rounded-full transition-all duration-300"
                                    style="width: 0%">
                                </div>
                            </div>
                            <p id="upload-status" class="mt-4 text-xs text-center text-slate-400"></p>
                        </div>
                    </div>
                `;
    // Tampilkan nama file yang tersimpan (jika ada)
    const fileMapping = [
        { input: 'upload-master',   key: 'master',   label: 'Master Posisi' },
        { input: 'upload-baseline', key: 'baseline', label: 'Data Baseline' },
        { input: 'upload-current',  key: 'current',  label: 'Data Existing' },
        { input: 'upload-manning',  key: 'manning',  label: 'Data Manning' }
    ];

    fileMapping.forEach(({ input, key }) => {
        const el = document.getElementById(input);
        const filename = appState.meta?.[key];

        if (el && filename && filename !== '-') {
            el.insertAdjacentHTML('afterend', `
                            <div class="mt-1 text-xs text-slate-500">
                                File yang digunakan: <span class="font-medium text-slate-700">${filename}</span>
                            </div>
                        `);
        }
    });
    document.getElementById('btn-process-upload').addEventListener('click', handleUploadProcess);
    // setelah pasang listener validasi
    updateUploadButtons();
    // Validasi on-change tiap input
    const validationMap = {
        'upload-master':   ['Job_Code_System', 'Job_Title', 'Level', 'Job_Activation'],
        'upload-baseline': ['Employee_No', 'Job_Code', 'Directorate', 'Organization_Unit'],
        'upload-current':  'MULTI_SHEET'
    };

    Object.entries(validationMap).forEach(([id, cols]) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', () => validateFileInput(el, cols));
        }
    });
}

async function validateFileInput(inputEl, requiredColumns) {
    // Hapus pesan error lama
    const existingMsg = inputEl.parentElement.querySelector('.file-validate-msg');
    if (existingMsg) existingMsg.remove();
    inputEl.classList.remove('border-red-400', 'bg-red-50', 'border-green-400', 'bg-green-50');

    if (!inputEl.files[0]) return;

    // 🔥 Tampilkan nama file yang dipilih user
    const prevPicked = inputEl.parentElement.querySelector('.file-picked-msg');
    if (prevPicked) prevPicked.remove();

    const pickedMsg = document.createElement('div');
    pickedMsg.className = 'file-picked-msg mt-1 text-[10px] font-bold text-blue-600 flex items-center gap-1';
    pickedMsg.innerHTML = `<span class="material-symbols-outlined text-xs">attach_file</span> Dipilih: <span class="font-medium">${inputEl.files[0].name}</span>`;
    inputEl.parentElement.appendChild(pickedMsg);

    // 🔥 Cek ukuran file untuk upload-current (mobile)
    const MAX_SIZE_MB = 15;
    if (inputEl.id === 'upload-current') {
        const fileSizeMB = inputEl.files[0].size / (1024 * 1024);
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

        if (isMobile && fileSizeMB > MAX_SIZE_MB) {
            const msg = document.createElement('div');
            msg.className = 'file-validate-msg mt-1 text-[10px] font-bold text-red-500';
            msg.innerHTML = `<span class="material-symbols-outlined text-sm align-middle mr-1">cancel</span> File terlalu besar (<b>${fileSizeMB.toFixed(1)} MB</b>). Batas di mobile: <b>${MAX_SIZE_MB} MB</b>.<br>
                        Silakan  upload dari desktop.`;
            inputEl.parentElement.appendChild(msg);
            inputEl.classList.add('border-red-400', 'bg-red-50');

            if (inputEl.id in fileValidationState) {
                fileValidationState[inputEl.id] = false;
                updateUploadButtons();
            }
            return; // 🛑 stop, jangan parse
        }
    }

    // Tampilkan loading
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'file-validate-msg mt-1 text-[10px] font-bold text-slate-400 flex items-center gap-1.5';
    loadingMsg.innerHTML = '<span class="inline-block w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></span> Membaca file...';
    inputEl.parentElement.appendChild(loadingMsg);

    try {
        let data;

        if (requiredColumns === 'MULTI_SHEET') {
            _prefetchedCurrentData = null;
            // Tampilkan overlay untuk multi-sheet
            showProcessingOverlay('Validasi Data Existing...', 'Membaca 3 sheet (Active, Trainee, Outsource)');

            try {
                const multi = await parseMultiSheetFile(inputEl.files[0], (pct, msg) => {
                    updateProcessingOverlay(pct, msg);
                });
                _prefetchedCurrentData = multi;
                loadingMsg.remove();

                const msg = document.createElement('div');
                msg.className = 'file-validate-msg mt-1 text-[10px] font-bold text-emerald-600';

                msg.innerHTML = `
                            <span class="inline-flex items-center gap-1.5 text-emerald-700">
                                <span class="material-symbols-outlined text-lg align-middle mr-1">check_circle</span>
                                <span>
                                    Sheet valid — Active:
                                    <b>${multi.active.length.toLocaleString()}</b>,
                                    Trainee: <b>${multi.bbt.length.toLocaleString()}</b>,
                                    Outsource: <b>${multi.tad.length.toLocaleString()}</b> baris.
                                </span>
                            </span>
                        `;
                inputEl.parentElement.appendChild(msg);
                inputEl.classList.add('border-green-400', 'bg-green-50');

                if (inputEl.id in fileValidationState) {
                    fileValidationState[inputEl.id] = true;
                    updateUploadButtons();
                }
            } finally {
                hideProcessingOverlay();
            }
            return;
        }

        showProcessingOverlay('Membaca file...', 'Membaca header & data');
        try {
            data = await parseFile(inputEl.files[0]);
        } finally {
            hideProcessingOverlay();
        }
        loadingMsg.remove();
        const msg = document.createElement('div');
        msg.className = 'file-validate-msg mt-1 text-[10px] font-bold';

        if (!data || data.length === 0) {
            inputEl.classList.add('border-red-400', 'bg-red-50');
            msg.classList.add('text-red-500');
            msg.textContent = 'File kosong atau format tidak dikenali.';
            inputEl.parentElement.appendChild(msg);
            return;
        }

        const firstRow = data[0];
        const missing = requiredColumns.filter(col => !(col in firstRow));

        if (missing.length > 0) {
            inputEl.classList.add('border-red-400', 'bg-red-50');
            msg.classList.add('text-red-500');
            msg.textContent = `Kolom tidak ditemukan: ${missing.join(', ')}`;
            inputEl.parentElement.appendChild(msg);
        } else {
            inputEl.classList.add('border-green-400', 'bg-green-50');
            msg.classList.add('text-emerald-600');
            msg.innerHTML = `
                        <span class="inline-flex items-center gap-1.5 text-emerald-700">
                            <span class="material-symbols-outlined text-lg align-middle mr-1">check_circle</span>
                            <span>
                                <b>${data.length.toLocaleString()}</b> baris terbaca. Header valid.
                            </span>
                        </span>
                    `;
            inputEl.parentElement.appendChild(msg);
        }
        // Update state validasi
        if (inputEl.id in fileValidationState) {
            fileValidationState[inputEl.id] = (missing.length === 0 && data.length > 0);
            updateUploadButtons();
        }
    } catch (err) {
        loadingMsg.remove();
        const msg = document.createElement('div');
        msg.className = 'file-validate-msg mt-1 text-[10px] font-bold text-red-500';
        msg.textContent = `Gagal baca file: ${err.message}`;
        inputEl.parentElement.appendChild(msg);
        if (inputEl.id in fileValidationState) {
            fileValidationState[inputEl.id] = false;
            updateUploadButtons();
        }
    }
}

function updateUploadButtons() {
      const hasExisting = {
          'upload-master':   !!(appState.meta?.master && appState.meta.master !== '-'),
          'upload-baseline': !!(appState.meta?.baseline && appState.meta.baseline !== '-'),
          'upload-current':  !!(appState.meta?.current && appState.meta.current !== '-')
      };

      // ===== BTN UPLOAD AWAL =====
      // Enable kalau data lengkap di IDB atau user sudah pilih file valid
      const allValidForUpload = Object.keys(fileValidationState).every(id => {
          const state = fileValidationState[id];
          if (state === null) return hasExisting[id];
          return state === true;
      });

      const btnUpload = document.getElementById('btn-process-upload');
      if (btnUpload) {
          if (allValidForUpload) {
              btnUpload.disabled = false;
              btnUpload.classList.remove('opacity-50', 'cursor-not-allowed');
              btnUpload.title = '';
          } else {
              btnUpload.disabled = true;
              btnUpload.classList.add('opacity-50', 'cursor-not-allowed');
              btnUpload.title = 'Lengkapi file Master Posisi, Baseline, dan Existing terlebih dahulu';
          }
      }

      // ===== BTN MODAL =====
      // Enable HANYA kalau user pilih minimal 1 file baru DAN semua file yang dipilih valid
      const anyFilePicked = Object.keys(fileValidationState).some(id => fileValidationState[id] !== null);
      const allPickedValid = Object.keys(fileValidationState).every(id => {
          const state = fileValidationState[id];
          // Kalau user tidak pilih file ini, skip (tidak wajib)
          if (state === null) return true;
          return state === true;
      });

      const btnModal = document.getElementById('btn-process-upload-modal');
      if (btnModal) {
          if (anyFilePicked && allPickedValid) {
              btnModal.disabled = false;
              btnModal.classList.remove('opacity-50', 'cursor-not-allowed');
              btnModal.title = '';
          } else {
              btnModal.disabled = true;
              btnModal.classList.add('opacity-50', 'cursor-not-allowed');
              btnModal.title = 'Pilih file yang ingin diganti terlebih dahulu';
          }
      }
  }

async function handleUploadProcess() {
     const confirmed = confirm(
         'Pastikan kembali data yang Anda upload sudah benar dan sesuai.\n\nApakah Anda yakin ingin melanjutkan proses dan menyimpan data?'
     );
     if (!confirmed) return;

     // Tampilkan overlay blocking
     showProcessingOverlay('Memproses Data...', 'Jangan tutup halaman ini.');
     updateProcessingOverlay(5, 'Menyiapkan...');

     const btnUpload = document.getElementById('btn-process-upload');
     const btnModal = document.getElementById('btn-process-upload-modal');

     if (btnUpload) { btnUpload.disabled = true; btnUpload.classList.add('opacity-60', 'cursor-not-allowed'); }
     if (btnModal) { btnModal.disabled = true; btnModal.classList.add('opacity-60', 'cursor-not-allowed'); }

     const statusEl = document.getElementById('upload-status');
     const setStatus = (msg, cls = 'text-slate-500') => {
         if (statusEl) {
             statusEl.textContent = msg;
             statusEl.className = `mt-4 text-xs text-center font-bold ${cls}`;
             if (cls === 'text-red-500') {
                 statusEl.insertAdjacentHTML('afterbegin', '<span class="material-symbols-outlined text-lg align-middle mr-1">cancel</span>');
             }
         }
     };

     try {
         const masterFile = document.getElementById('upload-master')?.files[0];
         const baselineFile = document.getElementById('upload-baseline')?.files[0];
         const currentFile = document.getElementById('upload-current')?.files[0];
         // 🔥 Cek ukuran file current untuk mobile
         const MAX_SIZE_MB = 15;
         if (currentFile) {
             const fileSizeMB = currentFile.size / (1024 * 1024);
             const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

             if (isMobile && fileSizeMB > MAX_SIZE_MB) {
                 hideProcessingOverlay();
                 if (btnUpload) { btnUpload.disabled = false; btnUpload.classList.remove('opacity-60', 'cursor-not-allowed'); }
                 if (btnModal) { btnModal.disabled = false; btnModal.classList.remove('opacity-60', 'cursor-not-allowed'); }
                 setStatus(
                     `File Existing (${fileSizeMB.toFixed(1)} MB) melebihi batas mobile (${MAX_SIZE_MB} MB). Upload dari desktop.`,
                     'text-red-500'
                 );
                 return;
             }
         }
         const manningFile = document.getElementById('upload-manning')?.files[0];

         const hasMaster = await idbCount('master') > 0;
         const hasBaseline = await idbCount('baseline') > 0;
         const hasCurrent = await idbCount('current') > 0;

         if ((!masterFile && !hasMaster) ||
             (!baselineFile && !hasBaseline) ||
             (!currentFile && !hasCurrent)) {
             hideProcessingOverlay();
             if (btnUpload) { btnUpload.disabled = false; btnUpload.classList.remove('opacity-60', 'cursor-not-allowed'); }
             if (btnModal) { btnModal.disabled = false; btnModal.classList.remove('opacity-60', 'cursor-not-allowed'); }
             setStatus('Master Posisi, Baseline, dan Existing wajib tersedia.', 'text-red-500');
             return;
         }

         // ===== Parse Master =====
         const oldMeta = (await idbGet('meta')) || {};

         // Dari data contoh ke data sendiri: ketiga file harus diganti sekaligus supaya tidak tercampur
         if (oldMeta.demo && !(masterFile && baselineFile && currentFile)) {
             hideProcessingOverlay();
             if (btnUpload) { btnUpload.disabled = false; btnUpload.classList.remove('opacity-60', 'cursor-not-allowed'); }
             if (btnModal) { btnModal.disabled = false; btnModal.classList.remove('opacity-60', 'cursor-not-allowed'); }
             setStatus('Upload Master Posisi, Baseline, dan Existing sekaligus.', 'text-red-500');
             return;
         }

         const newMeta = { ...oldMeta, demo: false };
         if (oldMeta.demo && !manningFile) {
             await idbClear('manning');
             delete newMeta.manning;
         }

         // ===== Master =====
         if (masterFile) {
             updateProcessingOverlay(10, 'Membaca Master Posisi...');
             await yieldToMain();
             let d = await parseFile(masterFile);
             if (d && d.length > 0) {
                 const req = ['Job_Code_System', 'Job_Title', 'Level', 'Job_Activation'];
                 const missing = req.filter(col => !(col in d[0]));
                 if (missing.length > 0) throw new Error(`File Master Posisi tidak memiliki kolom: ${missing.join(', ')}`);
             }
             await idbSave('master', d); d = null;
             newMeta.master = masterFile.name;
             await yieldToMain();
         }

         // ===== Baseline =====
         if (baselineFile) {
             updateProcessingOverlay(30, 'Membaca Baseline...');
             await yieldToMain();
             let d = await parseFile(baselineFile);
             await idbSave('baseline', d); d = null;
             newMeta.baseline = baselineFile.name;
             await yieldToMain();
         }

         // ===== Current (multi-sheet) =====
         if (currentFile) {
             updateProcessingOverlay(50, 'Membaca Existing...');
             await yieldToMain();
             let multi = _prefetchedCurrentData
                 || await parseMultiSheetFile(currentFile, (p, m) => updateProcessingOverlay(p, m));
             _prefetchedCurrentData = null;

             // 🔥 Save per sheet, null-kan setelah save
             await idbSave('current', multi.active);
             multi.active = null;
             await yieldToMain();

             updateProcessingOverlay(65, 'Menyimpan Trainee...');
             await idbSave('bibit', multi.bbt);
             multi.bbt = null;
             await yieldToMain();

             updateProcessingOverlay(75, 'Menyimpan Outsource...');
             await idbSave('tad', multi.tad);
             multi.tad = null;
             multi = null; // 🔥 bebas memory

             newMeta.current = newMeta.bibit = newMeta.tad = currentFile.name;
             await yieldToMain();
         }

         // ===== Manning =====
         if (manningFile) {
             updateProcessingOverlay(85, 'Membaca Manning...');
             await yieldToMain();
             let d = await parseFile(manningFile);
             await idbSave('manning', d); 
             d = null;
             newMeta.manning = manningFile.name;
         }

         await idbSave('meta', newMeta);

         // ===== Verifikasi ringan =====
         updateProcessingOverlay(95, 'Verifikasi data...');
         await yieldToMain();

         if (!(await idbCount('master')) || !(await idbCount('baseline')) || !(await idbCount('current'))) {
             throw new Error('Verifikasi gagal: data tidak tersimpan di IndexedDB');
         }

         updateProcessingOverlay(100, 'Selesai! Memuat dashboard...');
         setStatus('Berhasil disimpan. Memuat dashboard...', 'text-teal-600');

         setTimeout(() => {
             window.location.reload();
         }, 800);

     } catch (err) {
         console.error(err);
         hideProcessingOverlay();
         if (btnUpload) { btnUpload.disabled = false; btnUpload.classList.remove('opacity-60', 'cursor-not-allowed'); }
         if (btnModal) { btnModal.disabled = false; btnModal.classList.remove('opacity-60', 'cursor-not-allowed'); }
         setStatus(`${err.message || 'Gagal memproses file.'}`, 'text-red-500');
     }
 }
