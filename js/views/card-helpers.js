// ==================== HELPER CARD ====================
const hcAngka = n => Number(n || 0).toLocaleString('id-ID');

const hcKutip = s => String(s || '').replace(/'/g, "\\'");

function hcInfo(baseline, existing, sebutan) {
    const gap = existing - baseline;
    const p = baseline ? (existing / baseline) * 100 : 0;
    // dibulatkan menjauhi 100 supaya 99,96% tidak tampil "100%"
    const bulat = (p < 100 ? Math.floor(p * 10) : Math.ceil(p * 10)) / 10;
    const s = { gap: (gap > 0 ? '+' : '') + hcAngka(gap), dash: Math.min(p, 100), teks: bulat.toLocaleString('id-ID') + '%' };

    if (!baseline && existing) return { ...s, cls: 'hc-new', teks: 'Baru', dash: 100, ket: sebutan + ' baru' };
    if (baseline && !existing) return { ...s, cls: 'hc-empty', ket: 'Tidak Ada Existing', kosong: true };
    if (gap > 0) return { ...s, cls: 'hc-over', ket: 'Lebih ' + hcAngka(gap) };
    if (gap === 0) return { ...s, cls: 'hc-full', ket: 'Terpenuhi' };
    return { ...s, cls: '', ket: 'Kurang ' + hcAngka(-gap) };
}

function hcDonut(s, ukuran, tebal, huruf, keterangan = '') {
    const d = 'M18 2 a16 16 0 1 1 0 32 a16 16 0 1 1 0 -32';
    const garis = s.kosong
        ? `<path class="hc-dash" d="${d}" stroke-width="1.6"/>`
        : `<path class="hc-track" d="${d}" stroke-width="${tebal}"/>
                   <path class="hc-val" d="${d}" stroke-width="${tebal}" pathLength="100" stroke-dasharray="${s.dash} 100"/>`;
    return `
                <div class="hc-ring" style="width:${ukuran}px">
                    <svg viewBox="0 0 36 36">${garis}</svg>
                    <div class="hc-center">
                        <span style="font-size:${huruf}px">${s.teks}</span>
                        ${keterangan && !s.kosong && s.cls !== 'hc-new' ? `<span class="hc-small">${keterangan}</span>` : ''}
                    </div>
                </div>`;
}

function hcKotak(baseline, existing, s) {
    return `
                <div class="hc-stats">
                    <div><span class="hc-small">Baseline</span><b>${hcAngka(baseline)}</b></div>
                    <div><span class="hc-small">Existing</span><b>${hcAngka(existing)}</b></div>
                    <div class="hc-gap"><span class="hc-small">Gap</span><b>${s.gap}</b></div>
                </div>`;
}
