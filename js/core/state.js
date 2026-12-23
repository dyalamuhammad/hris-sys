// 1. STATE MANAGEMENT
let appState = {
    view: 'directorate',
    viewMode: 'tree', // Ubah dari 'tree' ke 'list' agar menjadi default
    selectedDirectorate: null,
    selectedRO: null,
    selectedGroup: null,
    selectedCabang: null, // Merujuk ke Organization_Unit
    selectedPosition: null, // Merujuk ke Employee_Position
    selectedManager: null, // Merujuk ke Employee_Position
    selectedGroupKanwil: null, // Merujuk ke Group_Kanwil
    selectedWLType: null, // Merujuk ke Work_Location_Type
    showInactivePositions: false,   // default: Aktif saja
    filterYear: '',
    searchFilterGroupUnit: null,
    dataBaseline: [],
    dataCurrent: [],
    dataMaster: [],
    dataBibit: [],
    dataTad: [],
    dataManning: [],
    meta: {
        master: '-',
        baseline: '-',
        current: '-'
    },
};

let fileValidationState = {
    'upload-master': null,
    'upload-baseline': null,
    'upload-current': null
};

// ==================== HELPER NORMALISASI DATA ====================
const JOB_CODE_MAPPING = CONFIG.mappingJobCode;

// color definition variable
const THEME = {
    text: {
        positive: "text-blue-600",
        neutral: "text-emerald-700",
        negative: "text-red-600",
        default: "text-slate-900"
    },
    stroke: {
        positive: "stroke-blue-500",
        neutral: "stroke-emerald-500",
        negative: "stroke-red-500"
    },
    status: {
        complete: {
            label: "COMPLETE",
            text: "text-emerald-700",
            stroke: "stroke-emerald-500"
        },
        incomplete: {
            label: "INCOMPLETE",
            text: "text-red-500",
            stroke: "stroke-red-500"
        }
    }
};
