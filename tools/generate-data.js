// Membuat data fiktif Sagara Corp. Jalankan dari folder project:  node tools/generate-data.js
const fs = require('fs');
const path = require('path');
const XLSX = require('../libs/xlsx.full.min.js');

// angka acak dengan seed tetap, supaya hasilnya selalu sama
let seed = 2026;
const acak = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const antara = (a, b) => a + Math.floor(acak() * (b - a + 1));

const DEPAN = 'Adi Agus Alya Anisa Arif Ayu Bagas Bayu Bella Bima Citra Dani Dewi Dimas Dinda Eka Fajar Farah Galih Gita Hana Hendra Indah Intan Irfan Joko Kevin Laras Lukman Maya Mega Nadia Nanda Putra Putri Rafi Rangga Ratna Rina Rizky Sari Sinta Surya Tania Taufik Tiara Wahyu Wulan Yoga Zahra'.split(' ');
const BELAKANG = 'Pratama Wijaya Saputra Lestari Kusuma Maharani Nugraha Permata Santoso Anggraini Firmansyah Hidayat Kurniawan Puspita Ramadhan Setiawan Utami Wibowo Handayani Prasetyo Cahyani Gunawan Aditya Melati'.split(' ');
const namaTerpakai = new Set();
function namaBaru() {
    let n;
    do { n = `${DEPAN[antara(0, DEPAN.length - 1)]} ${BELAKANG[antara(0, BELAKANG.length - 1)]}`; } while (namaTerpakai.has(n));
    namaTerpakai.add(n);
    return n;
}
const tanggal = (tahun) => `${String(antara(1, 28)).padStart(2, '0')}/${String(antara(1, 12)).padStart(2, '0')}/${tahun}`;

const OPS = 'Operations Directorate', COM = 'Commercial Directorate', HC = 'Human Capital & Compliance Directorate';
const master = [], manning = [], unitKerja = [];

function posisi(dir, group, org, code, report, level, title, nonAktif = '') {
    master.push({ Job_Code_System: code, REPORT_CODE_SYSTEM: report, Level: level, Job_Title: title, DIRECTORATE: dir.toUpperCase(),
        Group: group, Organization: org, Job_Activation: nonAktif ? 'Non Aktif' : 'Aktif', Tgl_Non_Aktif: nonAktif });
}

// ---------- KANTOR PUSAT ----------
function groupPusat(dir, nama, kode, depts, opsi = {}) {
    const slot = [];
    const tambah = (code, report, level, title, jumlah) => {
        posisi(dir, nama, 'Head Office', code, report, level, title);
        slot.push({ code, report, level, title, jumlah });
    };
    tambah(`${kode}00`, '', 'N2', `${nama} Head`, 1);
    tambah(`${kode}SC`, `${kode}00`, 'N4', 'Secretary', 1);
    if (opsi.deputy) tambah(`${kode}DP`, `${kode}00`, 'N3*', `${nama} Deputy Head`, 1);

    depts.forEach((dept, i) => {
        const d = `${kode}${i + 1}0`;
        // separuh departemen terakhir melapor ke Deputy
        const atasan = opsi.deputy && i >= Math.floor(depts.length / 2) ? `${kode}DP` : `${kode}00`;
        tambah(d, atasan, 'N3', `${dept} Department Head`, 1);
        tambah(`${kode}${i + 1}1`, d, 'N4', `${dept} Senior Officer`, antara(1, 2));
        tambah(`${kode}${i + 1}2`, d, 'N4', `${dept} Officer`, antara(2, 4));
        tambah(`${kode}${i + 1}3`, d, 'N5', `${dept} Staff`, antara(0, 3));
    });
    posisi(dir, nama, 'Head Office', `${kode}X1`, `${kode}10`, 'N4', `${depts[0]} Analyst`, tanggal(antara(2024, 2026)));
    unitKerja.push({ dir, group: nama, unit: nama, org: nama, kanwil: 'Head Office', kelas: '', sandi: kode, slot, ...opsi });
}

groupPusat(HC, 'Human Capital Group', 'HCG', ['Recruitment', 'Payroll', 'Learning', 'Employee Relations'], { deputy: true });
groupPusat(HC, 'Compliance Group', 'CPG', ['Regulatory', 'Internal Control']);
groupPusat(HC, 'Legal Group', 'LGL', ['Corporate Legal', 'Litigation']);
groupPusat(OPS, 'Information Technology Group', 'ITG', ['Application', 'Infrastructure', 'Data', 'IT Security'], { deputy: true });
groupPusat(OPS, 'Finance Group', 'FIN', ['Accounting', 'Treasury', 'Tax']);
groupPusat(OPS, 'General Affairs Group', 'GAG', ['Procurement', 'Facility']);
groupPusat(COM, 'Marketing Group', 'MKT', ['Brand', 'Digital Marketing', 'Research']);
groupPusat(COM, 'Product Group', 'PRD', ['Product Development', 'Partnership']);
groupPusat(HC, 'Digital Transformation Group', 'DTG', ['Change Management', 'Process Improvement'], { baru: true });
groupPusat(OPS, 'Special Project Group', 'SPG', ['Project Office'], { bubar: true });

// ---------- KANTOR WILAYAH, AREA, CABANG ----------
const jaringan = {
    Regional: [['RG00', '', 'N2', 'Regional Head', 1], ['RGD1', 'RG00', 'N3*', 'Deputy Regional Sales', 1], ['RGD2', 'RG00', 'N3*', 'Deputy Regional Operations', 1],
        ['RG10', 'RGD1', 'N3', 'Regional Sales Manager', 1], ['RG11', 'RG10', 'N4', 'Regional Sales Officer', 3],
        ['RG20', 'RGD2', 'N3', 'Regional Operations Manager', 1], ['RG21', 'RG20', 'N4', 'Regional Operations Officer', 3],
        ['RG30', 'RG00', 'N3', 'Regional Human Capital Manager', 1], ['RG31', 'RG30', 'N4', 'Regional Human Capital Officer', 2]],
    Area: [['AR00', '', 'N2', 'Area Manager', 1], ['AR10', 'AR00', 'N3', 'Area Sales Supervisor', 1], ['AR11', 'AR10', 'N4', 'Area Sales Officer', 2],
        ['AR20', 'AR00', 'N3', 'Area Service Supervisor', 1], ['AR21', 'AR20', 'N4', 'Area Service Officer', 2]],
    Branch: [['BR00', '', 'N2', 'Branch Manager', 1], ['BR10', 'BR00', 'N3', 'Branch Operations Supervisor', 1], ['BR11', 'BR10', 'N4', 'Customer Service', 2],
        ['BR12', 'BR10', 'N4', 'Teller', 2], ['BR20', 'BR00', 'N3', 'Branch Sales Supervisor', 1], ['BR21', 'BR20', 'N4', 'Sales Officer', 3]]
};
Object.entries(jaringan).forEach(([jenis, daftar]) => daftar.forEach(([code, report, level, title]) => posisi(COM, jenis, 'Regional', code, report, level, title)));

function kantor(group, unit, org, jenis, kelas) {
    const slot = jaringan[jenis].map(([code, report, level, title, jumlah]) => ({ code, report, level, title, jumlah }));
    unitKerja.push({ dir: COM, group, unit, org, kanwil: 'Regional', kelas, sandi: org.split(' ')[0], slot });
}
[['Kanwil I', { 'Area Jakarta': ['Sudirman', 'Kemang', 'Bekasi'], 'Area Bandung': ['Dago', 'Cimahi', 'Buahbatu'] }],
 ['Kanwil II', { 'Area Surabaya': ['Darmo', 'Sidoarjo', 'Gresik'], 'Area Semarang': ['Pemuda', 'Tembalang', 'Ungaran'] }]
].forEach(([kanwil, areas]) => {
    kantor(kanwil, kanwil, kanwil, 'Regional', '');
    Object.entries(areas).forEach(([area, cabang]) => {
        kantor(kanwil, area, area.toUpperCase(), 'Area', '');
        cabang.forEach((c, i) => kantor(kanwil, area, `${i === 0 ? 'KC' : 'KCP'} ${c}`, 'Branch', String(i + 1)));
    });
});

// ---------- PEGAWAI ----------
let urut = 1000;
const nip = () => `SG${++urut}`;
function baris(u, s, orang) {
    return { Employee_No: orang.id, Employee_Name: orang.nama, Job_Code: s.code, Employee_Position: s.title, Level: s.level,
        Directorate: u.dir, Group_Unit_Kerja: u.group, Unit_Kerja: u.unit, Organization_Unit: u.org, Group_Kanwil: u.kanwil,
        Kelas_Outlet: u.kelas, Call_Sign: u.sandi, Report_To_Code: s.report, MGR_Employe_Name: '', TMT_Menjabat: orang.tmt };
}

const penempatan = [];   // { u, s, orang, awal, akhir }
unitKerja.forEach(u => u.slot.forEach(s => {
    for (let i = 0; i < s.jumlah; i++) penempatan.push({ u, s, orang: { id: nip(), nama: namaBaru(), tmt: tanggal(antara(2019, 2025)) }, awal: !u.baru, akhir: !u.bubar });
}));

const staf = penempatan.filter(p => !p.u.baru && !p.u.bubar && !['N2', 'N3', 'N3*'].includes(p.s.level));
const ambil = () => staf.splice(antara(0, staf.length - 1), 1)[0];

for (let i = 0; i < 18; i++) ambil().akhir = false;            // resign
for (let i = 0; i < 24; i++) ambil().awal = false;             // pegawai baru
const pindah = [];                                             // mutasi & promosi: posisi lama -> posisi baru
function gerak(cocok, jumlah) {
    for (let i = 0; i < jumlah; i++) {
        const asal = staf[antara(0, staf.length - 1)];
        const tujuan = staf.find(t => cocok(asal, t));
        if (!tujuan) continue;
        staf.splice(staf.indexOf(asal), 1);
        staf.splice(staf.indexOf(tujuan), 1);
        pindah.push({ asal, tujuan });
    }
}
gerak((a, t) => a.s.code === t.s.code && a.u.org !== t.u.org, 14);                  // mutasi antar cabang
gerak((a, t) => a.u === t.u && a.s.level === 'N5' && t.s.level === 'N4', 6);        // promosi di unit yang sama
gerak((a, t) => a.u !== t.u && a.s.code === 'BR12' && t.s.code === 'BR11', 4);      // pindah posisi & cabang
pindah.forEach(({ asal, tujuan }) => {
    asal.akhir = false;
    tujuan.awal = false;
    tujuan.orang = { ...asal.orang, tmt: tanggal(2026) };
});

const baseline = penempatan.filter(p => p.awal).map(p => baris(p.u, p.s, p.orang));
const current = penempatan.filter(p => p.akhir).map(p => baris(p.u, p.s, p.awal ? p.orang : { ...p.orang, tmt: tanggal(2026) }));

// nama atasan untuk data existing
current.forEach(r => {
    const atasan = current.find(a => a.Organization_Unit === r.Organization_Unit && a.Job_Code === r.Report_To_Code);
    r.MGR_Employe_Name = atasan ? atasan.Employee_Name : '';
});

// ---------- MANNING, TRAINEE, OUTSOURCE ----------
unitKerja.filter(u => !u.bubar).forEach(u => u.slot.forEach(s => {
    const tambahan = ['N4', 'N5'].includes(s.level) && acak() < 0.25 ? 1 : 0;
    manning.push({ Group: u.org, Job_Code_System: s.code, Level: s.level, Manning: String(s.jumlah + tambahan) });
}));

const trainee = [], outsource = [];
unitKerja.filter(u => !u.bubar).forEach(u => {
    if (acak() < 0.3) trainee.push({ NAMA_LENGKAP: namaBaru(), NIP: `TRN${++urut}`, OUTLET: u.org, JABATAN: 'MANAGEMENT TRAINEE', Kode_Posisi: '' });
    for (let i = antara(0, 2); i > 0; i--) outsource.push({ NAMA_LENGKAP: namaBaru(), NIP: `OUT${++urut}`, OUTLET: u.org, JABATAN: ['ADMINISTRASI', 'FRONTLINER', 'MESSENGER'][antara(0, 2)], Kode_Posisi: '' });
});

// ---------- SIMPAN ----------
const root = path.join(__dirname, '..', 'data');
fs.mkdirSync(path.join(root, 'excel'), { recursive: true });
Object.entries({ master, baseline, current, manning, trainee, outsource }).forEach(([nama, isi]) =>
    fs.writeFileSync(path.join(root, `${nama}.json`), JSON.stringify(isi)));

function excel(nama, sheets) {
    const wb = XLSX.utils.book_new();
    sheets.forEach(([sheet, data, judul]) => {
        const kolom = Object.keys(data[0]);
        const rows = [kolom.map(k => k.replace(/_/g, k.startsWith('Job_Code') || k.startsWith('REPORT') ? '_' : ' ')), ...data.map(r => kolom.map(k => r[k]))];
        if (judul) rows.unshift([judul]);
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), sheet);
    });
    fs.writeFileSync(path.join(root, 'excel', nama), XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
excel('1_master_posisi.xlsx', [['Master', master]]);
excel('2_baseline.xlsx', [['Baseline', baseline]]);
excel('3_existing.xlsx', [['Active', current], ['Trainee', trainee, 'Daftar Trainee'], ['Outsource', outsource, 'Daftar Outsource']]);
excel('4_manning.xlsx', [['Manning', manning]]);

console.log({ posisi: master.length, baseline: baseline.length, existing: current.length, trainee: trainee.length, outsource: outsource.length });
