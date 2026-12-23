function getUserName() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'hc_session') {
            try {
                const decoded = atob(value);
                const [email, userName, timestamp] = decoded.split(':');
                return userName;
            } catch (e) {
                return CONFIG.userDemo;
            }
        }
    }
    return CONFIG.userDemo;
}

function getInitials(name) {
    if (!name) return 'U';

    const words = name.trim().split(/\s+/);

    if (words.length === 1) {
        return words[0].charAt(0).toUpperCase();
    }

    const firstInitial = words[0].charAt(0);
    const lastInitial = words[words.length - 1].charAt(0);

    return (firstInitial + lastInitial).toUpperCase();
}

function renderSidebar() {
    const sideContainer = document.getElementById('side-container');
    const userName = getUserName();
    const userInitial = getInitials(userName);
    sideContainer.innerHTML = `
                    <div class="flex flex-col h-full">
                        <div class="p-4 border-b border-slate-100 flex items-center gap-3">
                            <div class="flex-shrink-0 size-10 bg-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-200">
                                <span class="material-symbols-outlined text-white">group_work</span>
                            </div>
                            <div class="opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                                <h1 class="text-base font-bold leading-none">Headcount</h1>
                                <p class="text-[10px] text-slate-500 mt-1 uppercase tracking-wider">HRIS Dashboard</p>
                            </div>
                        </div>
        
                        <nav class="flex-1 p-2 space-y-1">
                            <!-- Group: Dashboard & Pencarian Posisi -->
                            <div class="space-y-1">
                                <!-- Dashboard -->
                                <a href="index.html" class="flex items-center gap-3 px-2 py-1 text-teal-600 hover:text-teal-600 group-hover:bg-teal-50 group-[.open]:bg-teal-50 rounded transition-colors overflow-hidden">
                                    <div class="min-w-10 size-10 flex items-center justify-center rounded-full bg-teal-50 flex-shrink-0">
                                        <span class="material-symbols-outlined text-teal-600">dashboard</span>
                                    </div>
                                    <span class="text-sm font-bold opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">Dashboard</span>
                                </a>
                                
                                <!-- Pencarian Posisi -->
                                <a href="position_analysis.html" class="flex items-center gap-3 px-2 py-1 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded transition-colors overflow-hidden">
                                    <div class="min-w-10 size-10 flex items-center justify-center rounded-full flex-shrink-0">
                                        <span class="material-symbols-outlined">search</span>
                                    </div>
                                    <span class="text-sm font-bold opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">Pencarian Posisi</span>
                                </a>
                                <!-- Pencarian Pegawai -->
                                <a href="employee_analysis.html" class="flex items-center gap-3 px-2 py-1 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded transition-colors overflow-hidden">
                                    <div class="min-w-10 size-10 flex items-center justify-center rounded-full flex-shrink-0">
                                        <span class="material-symbols-outlined">badge</span>
                                    </div>
                                    <span class="text-sm font-bold opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">Biodata Pegawai</span>
                                </a>
                                <!-- Pencarian Kantor Jaringan -->
                                <a href="data_jaringan.html" class="flex items-center gap-3 px-2 py-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors overflow-hidden">
                                    <div class="min-w-10 size-10 flex items-center justify-center rounded-full flex-shrink-0">
                                        <span class="material-symbols-outlined">storefront</span>
                                    </div>
                                    <span class="text-sm font-bold opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">Data Jaringan</span>
                                </a>
                            </div>
                        </nav>
                    </div>
                    <div class="p-4 border-t border-slate-100 bg-white">
                        <div class="flex items-center gap-4 overflow-hidden">
                            <div class="min-w-10 size-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center flex-shrink-0">${userInitial}</div>
                             <div class="flex-1 min-w-0 opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 whitespace-nowrap">
                                <p class="text-xs font-bold truncate">${userName}</p>
                                <p class="text-[10px] text-slate-500 truncate">${CONFIG.jabatanUser}</p>
                            </div>
                            <button onClick='handleLogout()' class="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 group-[.open]:opacity-100 transition-opacity duration-300 flex-shrink-0">
                                <span class="material-symbols-outlined text-sm">logout</span>
                            </button>
                        </div>
                    </div>
                `;
}

function setupSidebarToggle() {
    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.getElementById('side-container');
    const overlay = document.getElementById('overlay');

    if (!toggleBtn || !sidebar) return;

    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('-translate-x-full');
        sidebar.classList.toggle('open');
        overlay.classList.toggle('hidden');
    });

    overlay.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        sidebar.classList.remove('open');
        overlay.classList.add('hidden');
    });
}

function handleLogout() {
    // 1. Hapus cookie session
    document.cookie = 'hc_session=; path=/; max-age=0';
    document.cookie = 'user_email=; path=/; max-age=0';
    document.cookie = 'user_name=; path=/; max-age=0';

    // 2. Hapus semua data pegawai dari localStorage
    localStorage.removeItem('hc_pegawai_data'); // data pegawai
    localStorage.removeItem('hc_upload_count'); // batch counter

    // 3. (Opsional) Reset variabel global jika masih di halaman yang sama
    if (typeof allData !== 'undefined') {
        allData = [];
        uploadCounter = 0;
    }

    // 4. Redirect ke halaman login
    window.location.href = '/login.html';
}
