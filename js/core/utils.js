// Yield ke main thread
function yieldToMain() {
    return new Promise(resolve => setTimeout(resolve, 0));
}

function normalizeRow(row) {
    if (!row) return row;

    // Clone object agar tidak mengubah data asli
    const normalized = {...row
    };

    // 1. Normalisasi Job Code
    if (normalized.Job_Code && JOB_CODE_MAPPING[normalized.Job_Code]) {
        normalized.Job_Code = JOB_CODE_MAPPING[normalized.Job_Code];
    }

    // 2. Normalisasi Organization_Unit (samakan dengan Unit_Kerja untuk kasus ini)
    if (CONFIG.jobCodeIkutUnitKerja.includes(normalized.Job_Code) && normalized.Unit_Kerja) {
        normalized.Organization_Unit = normalized.Unit_Kerja;
    }

    return normalized;
}

// Untuk array data (opsional, jika perlu batch processing)
function normalizeDataArray(data) {
    if (!data) return data;
    return data.map(row => normalizeRow(row));
}

function formatDate(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) {
        return date;
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
}

// Parse format DD/MM/YYYY → { day, month (1-12), year, monthName }
function parseTanggalNonAktif(str) {
    if (!str) return null;
    const s = String(str).trim();
    // Format DD/MM/YYYY
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
        return {
            day: parseInt(m[1]),
            month: parseInt(m[2]),
            year: parseInt(m[3])
        };
    }
    return null;
}

const MONTH_NAMES_ID = [
    'Januari','Februari','Maret','April','Mei','Juni',
    'Juli','Agustus','September','Oktober','November','Desember'
];

// 3. UNIVERSAL FILTER (VLOOKUP LOGIC)
function getFilteredData(source) {
    const v = appState.view;
    return source.filter(d => {
        const normalizedD = normalizeRow(d);

        const matchBase =
            (!appState.selectedDirectorate || (normalizedD.Directorate || "").toLowerCase() === appState.selectedDirectorate.toLowerCase()) &&
            (!appState.selectedRO || (normalizedD.Group_Unit_Kerja || "").toLowerCase() === appState.selectedRO.toLowerCase()) &&
            (!appState.selectedGroup || (normalizedD.Unit_Kerja || "").toLowerCase() === appState.selectedGroup.toLowerCase()) &&
            (!appState.selectedCabang || (normalizedD.Organization_Unit || "").toLowerCase() === appState.selectedCabang.toLowerCase());

        let matchPosition = true;
        if (v === 'employee') {
            const posMatch = !appState.selectedPosition || (normalizedD.Job_Code || "").toLowerCase() === appState.selectedPosition.toLowerCase();
            const mgrMatch = !appState.selectedManager || (normalizedD.Report_To_Code || "").toLowerCase() === appState.selectedManager.toLowerCase();
            matchPosition = posMatch && mgrMatch;
        }

        return matchBase && matchPosition;
    });
}

// FUNCTION MENGURUTKAN ROMAWI
function romanToInt(s) {
    const roman = {
        'I': 1,
        'V': 5,
        'X': 10,
        'L': 50,
        'C': 100
    };
    let total = 0;
    for (let i = 0; i < s.length; i++) {
        let current = roman[s[i]];
        let next = roman[s[i + 1]];
        if (next > current) {
            total += (next - current);
            i++;
        } else {
            total += current;
        }
    }
    return total;
}

function getJobTitleByCode(jobCode) {
    if (!jobCode) return jobCode;
    const master = appState.dataMaster.find(row => row.Job_Code_System === jobCode);
    return master ? master.Job_Title : jobCode;
}

function cariKolomTMT(row) {
    const BULAN = { jan:0, feb:1, peb:1, mar:2, apr:3, mei:4, may:4, jun:5, jul:6,
                    agu:7, agt:7, ags:7, aug:7, sep:8, okt:9, oct:9, nov:10, nop:10, des:11, dec:11 };
    let hasil = null, terbaru = -Infinity;

    Object.keys(row).forEach(key => {
        const m = key.match(/^TMT.*?(\d{1,2})[^a-z0-9]*([a-z]{3,})[^a-z0-9]*(\d{4}|\d{2})[^a-z0-9]*$/i);
        if (!m) return;

        const bulan = BULAN[m[2].slice(0, 3).toLowerCase()];
        if (bulan === undefined) return;

        const tahun = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
        const waktu = Date.UTC(tahun, bulan, Number(m[1]));
        if (waktu > terbaru) { terbaru = waktu; hasil = key; } // ambil tanggal paling baru
    });

    return hasil;
}

function getAvailableYears() {
    const years = new Set();
    (appState.dataMaster || []).forEach(row => {
        const tgl = row['Tgl_Non_Aktif'] || row['Tgl Non Aktif'] || '';
        const parsed = parseTanggalNonAktif(tgl);
        if (parsed) years.add(parsed.year);
    });
    return Array.from(years).sort((a, b) => b - a); // descending
}
