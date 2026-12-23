// ==================== DEMO MODE ====================
// Naikkan angka ini setiap data contoh dibuat ulang, supaya browser pengunjung ikut diperbarui.
const DEMO_VERSI = 1;

async function muatDataDemo() {
    const d = window.DEMO_DATA;
    if (!d) throw new Error('data/demo-data.js tidak ditemukan');

    await idbClearAll();
    await Promise.all([
        idbSave('master', d.master),
        idbSave('baseline', d.baseline),
        idbSave('current', d.current),
        idbSave('bibit', d.trainee),
        idbSave('tad', d.outsource),
        idbSave('manning', d.manning)
    ]);
    await idbSave('meta', {
        master: 'Data contoh', baseline: 'Data contoh', current: 'Data contoh', manning: 'Data contoh',
        demo: true, versi: DEMO_VERSI
    });
}

// Muat data contoh kalau browser masih kosong, atau data contohnya versi lama.
// Data yang diupload sendiri (demo: false) tidak pernah ditimpa.
async function siapkanDataDemo() {
    const [meta, master, baseline, current] = await Promise.all([
        idbGet('meta'), idbGet('master'), idbGet('baseline'), idbGet('current')
    ]);
    const kosong = !master || !baseline || !current;
    const usang = meta && meta.demo && meta.versi !== DEMO_VERSI;
    if (kosong || usang) await muatDataDemo();
}

async function resetDemo() {
    if (!confirm('Kembali ke data contoh? Data yang kamu upload akan dihapus dari browser ini.')) return;
    await idbClearAll();
    window.location.reload();
}
