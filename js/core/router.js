// Fungsi untuk mengecek dan menavigasi dari URL
async function checkAndNavigateFromURL() {
    // Cek dari URL parameter terlebih dahulu
    const urlParams = new URLSearchParams(window.location.search);
    const view = urlParams.get('view');
    const wlType = urlParams.get('wlType');
    const position = urlParams.get('position');
    const branch = urlParams.get('branch');
    const ro = urlParams.get('ro');
    const area = urlParams.get('area');
    const directorate = urlParams.get('directorate');


    // Jika ada parameter URL untuk navigasi ke employee
    if (view === 'employee' && position && branch) {
        console.log(`🎯 Navigate from URL: Posisi="${decodeURIComponent(position)}", Cabang="${decodeURIComponent(branch)}"`);

        // Decode parameter
        const decodedPosition = decodeURIComponent(position);
        const decodedBranch = decodeURIComponent(branch);
        const decodedRo = ro ? decodeURIComponent(ro) : null;
        const decodedArea = area ? decodeURIComponent(area) : null;
        const decodedDirectorate = directorate ? decodeURIComponent(directorate) : null;

        // Tampilkan loading message
        showNavigationLoading(`Menampilkan detail pegawai untuk posisi "${decodedPosition}" di cabang "${decodedBranch}"`);

        // Beri sedikit delay untuk memastikan data siap
        await new Promise(resolve => setTimeout(resolve, 300));

        // Navigasi ke employee view
        // Parameter: view, position, organization (cabang), groupMaster, manager, ro, directorate
        navigateTo('employee', decodedPosition, wlType, decodedArea, null, decodedBranch, decodedRo, decodedDirectorate);

        // Hapus parameter URL dari history agar tidak mengganggu navigasi selanjutnya
        window.history.replaceState({}, document.title, window.location.pathname);

        return true;
    }



    return false;
}

// 4. ROUTER
// function ini berfungsi untuk ketika klik details apa data yang dibawa jadi panggil functioon rendering dan juga isi parameter nya untuk tau isi nya apa
function renderCurrentView() {
    updateBreadcrumbUI();
    const v = appState.view;

    if (v === 'directorate') renderLevel1Directorate();
    else if (v === 'ro') renderLevel2RO();
    else if (v === 'group') renderLevelGroup('Unit_Kerja', 'group', 'cabang');
    else if (v === 'cabang') renderLevelPosition('Employee_Position', 'cabang', 'employee');
    else if (v === 'position') renderLevelPosition('Employee_Position', 'cabang', 'employee');
    else if (v === 'employee') renderLevelEmployee();
}

// 5. NAVIGASI & BREADCRUMB
// function in juga berfungsi untuk me reset Directorate, RO, Area, dan Cabang ketika perpindahan antar level 
function navigateTo(view, value = null, organization = null, groupMaster = null, manager = null, branch = null, ro = null, directorate = null) {
    appState.view = view;
    console.log("Navigating to:", view, "Value:", value, "Org:", organization, "wltype:", groupMaster);
    if (organization) {
        appState.selectedGroupKanwil = organization.toLowerCase();
    }
    if (groupMaster) {
        appState.selectedWLType = groupMaster.toLowerCase();
    }

    if (view === 'directorate') {
        appState.selectedDirectorate = null;
        appState.selectedRO = null;
        appState.selectedGroup = null;
        appState.selectedCabang = null;
        appState.selectedPosition = null;
        appState.selectedManager = null;
        appState.searchFilterGroupUnit = null;   // <-- reset filter
    } else if (view === 'ro') {
        appState.selectedDirectorate = value || appState.selectedDirectorate;
        appState.selectedRO = null;
        appState.selectedGroup = null;
        appState.selectedCabang = null;
        appState.selectedPosition = null;
        appState.selectedManager = null;
    } else if (view === 'group') {
        appState.selectedRO = value || appState.selectedRO;
        appState.selectedGroup = null;
        appState.selectedCabang = null;
        appState.selectedPosition = null;
        appState.selectedManager = null;
    } else if (view === 'cabang') {
        appState.selectedCabang = value || appState.selectedCabang;
        appState.selectedGroup = null;
        appState.selectedPosition = null;
        appState.selectedManager = null;
    } else if (view === 'position') {
        appState.selectedCabang = value || appState.selectedCabang;
        appState.selectedGroup = null;
        appState.selectedPosition = null;
        appState.selectedManager = null;
    } else if (view === 'employee') {
        appState.selectedPosition = value || appState.selectedPosition;
        appState.selectedManager = manager || appState.selectedManager;
        if (appState.selectedGroupKanwil === 'pusat' || appState.selectedGroupKanwil === 'head office') {
            appState.selectedGroupKanwil = 'head office';

        } else {
            appState.selectedGroupKanwil = 'regional';
        }
        if (branch) {
            appState.selectedCabang = branch;
        }
        if (ro) {
            appState.selectedRO = ro;
        }
        if (directorate) {
            appState.selectedDirectorate = directorate;
        }
    }

    renderCurrentView();

    hideLoadingIfNeeded();
    const mainContent = document.querySelector('.flex-1.flex.flex-col.p-6.overflow-y-auto');
    if (mainContent) {
        mainContent.scrollTop = 0;
    }
}

// ==================== SEARCH BY CALL SIGN ==================== 
function handleCallSignSearch(searchTerm) {
  const term = searchTerm.trim().toLowerCase();

  // Reset breadcrumb state jika search kosong
  if (!term) {
      appState.searchFilterGroupUnit = null;   // <-- reset
      if (appState.view !== 'directorate') {
          appState.view = 'directorate';
          appState.selectedDirectorate = null;
          appState.selectedRO = null;
          appState.selectedGroup = null;
          renderCurrentView();
      }
      return;
  }

  let foundDirectorate = null;
  let foundRO = null;

  // Cari di dataCurrent terlebih dahulu (Group_Unit_Kerja)
  for (const row of appState.dataCurrent) {
      const groupUnit = (row.Group_Unit_Kerja || "").toLowerCase().trim();
      if (groupUnit === term || groupUnit.includes(term)) {
          foundDirectorate = row.Directorate;
          foundRO = row.Group_Unit_Kerja;
          break;
      }
  }

  // Jika tidak ditemukan di current, cari di baseline
  if (!foundRO) {
      for (const row of appState.dataBaseline) {
          const groupUnit = (row.Group_Unit_Kerja || "").toLowerCase().trim();
          if (groupUnit === term || groupUnit.includes(term)) {
              foundDirectorate = row.Directorate;
              foundRO = row.Group_Unit_Kerja;
              break;
          }
      }
  }

  const searchInput = document.getElementById('callSignSearch');

      if (foundRO) {
          appState.selectedDirectorate = foundDirectorate;
          appState.searchFilterGroupUnit = foundRO.toLowerCase().trim();  // <-- simpan filter
          navigateTo('ro', foundDirectorate);

          if (searchInput) {
              setTimeout(() => {
                  searchInput.placeholder = 'Cari Group Unit Kerja...';
              }, 3000);
          }
      } else {
          if (searchInput) {
              searchInput.placeholder = 'Group Unit Kerja tidak ditemukan';
              setTimeout(() => {
                  searchInput.placeholder = 'Cari Group Unit Kerja...';
              }, 2000);
          }
      }
  }
