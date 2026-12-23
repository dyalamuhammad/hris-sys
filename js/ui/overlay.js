// ==================== LOADING OVERLAY ====================
let processingOverlay = null;

function showProcessingOverlay(title = 'Memproses Data...', subtitle = 'Mohon tunggu, jangan tutup halaman ini.') {
    if (processingOverlay) return; // sudah ada, skip

    const overlay = document.createElement('div');
    overlay.id = 'processing-overlay';
    overlay.className = 'fixed inset-0 z-[99999] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4';
    overlay.innerHTML = `
                <div class="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4 max-w-md w-full">
                    <div class="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                    <div class="text-center">
                        <p class="text-base font-black text-slate-800" id="processing-title">${title}</p>
                        <p class="text-xs text-slate-500 mt-1" id="processing-subtitle">${subtitle}</p>
                    </div>
                    <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div id="processing-bar" class="bg-teal-500 h-2 rounded-full transition-all duration-300" style="width: 0%"></div>
                    </div>
                    <p class="text-[10px] font-bold text-slate-400" id="processing-step">0%</p>
                </div>
            `;
    document.body.appendChild(overlay);
    processingOverlay = overlay;
}

function updateProcessingOverlay(percent, stepText = '') {
    if (!processingOverlay) return;
    const bar = processingOverlay.querySelector('#processing-bar');
    const step = processingOverlay.querySelector('#processing-step');
    const title = processingOverlay.querySelector('#processing-title');
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    if (step) step.textContent = `${Math.round(percent)}%${stepText ? ' — ' + stepText : ''}`;
    if (title && stepText) title.textContent = stepText;
}

function hideProcessingOverlay() {
    if (processingOverlay) {
        processingOverlay.remove();
        processingOverlay = null;
    }
}

// Loading state functions
let loadingOverlay = null;

function createLoadingOverlay() {
    if (document.getElementById('nav-loading-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'nav-loading-overlay';
    overlay.className = 'fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center transition-all';
    overlay.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl p-6 flex flex-col items-center gap-3 min-w-[280px]">
            <div class="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
            <p class="text-sm font-bold text-slate-700" id="nav-loading-message">Memuat data...</p>
            <p class="text-xs text-slate-400">Harap tunggu sebentar</p>
        </div>
    `;
    document.body.appendChild(overlay);
    loadingOverlay = overlay;
}

function showNavigationLoading(message) {
    createLoadingOverlay();
    const msgEl = document.getElementById('nav-loading-message');
    if (msgEl) msgEl.textContent = message;
    if (loadingOverlay) loadingOverlay.classList.remove('hidden');
}

function hideLoadingIfNeeded() {
    if (loadingOverlay) {
        loadingOverlay.classList.add('hidden');
        // Hapus setelah animasi selesai
        setTimeout(() => {
            if (loadingOverlay && loadingOverlay.parentNode) {
                loadingOverlay.remove();
                loadingOverlay = null;
            }
        }, 300);
    }
}

function showLoadingIfNeeded() {
    // Cek apakah ada parameter navigasi
    const urlParams = new URLSearchParams(window.location.search);
    const hasNavigation = urlParams.get('view') === 'employee';

    if (hasNavigation) {
        const position = urlParams.get('position');
        const branch = urlParams.get('branch');
        showNavigationLoading(`Mempersiapkan data untuk ${position ? decodeURIComponent(position) : 'posisi'}...`);
    }
}
