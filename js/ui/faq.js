(() => {
    const faqs = [
        ['Apa beda Manning, Baseline, dan Existing?',
        'Manning: kebutuhan formasi. Baseline: data pegawai pembanding. Existing: data pegawai saat ini.'],
        ['Apa arti Gap dan warnanya?',
        'Gap = Existing − Baseline. Merah: kurang. Hijau: pas. Biru: lebih.'],
        ['File apa saja yang harus di-upload?',
        'Wajib: Master Posisi, Baseline, dan Existing (sheet Active, Trainee, Outsource). Opsional: Manning. Format .xlsx.'],
        ['Kenapa upload gagal?',
        'Cek nama kolom dan nama sheet. Di HP, file Existing maksimal 15 MB.'],
        ['Kenapa Struktur Organisasi nya Tidak Sesuai?',
        'Cek isi file Master Posisi, di kolom Job Code dan Report To, apakah antara Tim dan Atasan sudah sesuai code nya.'],
        ['Apa arti status di detail pegawai?',
        'Mutated: pindah. Promoted: naik level. Demoted: turun level. New Hire: tidak ada di Baseline. Resigned: tidak ada di Existing.']
    ];

    const $ = id => document.getElementById(id);

    $('faqList').innerHTML = faqs.map(([q, a]) => `
                <details name="faq" class="border border-slate-200 rounded-xl">
                    <summary class="cursor-pointer p-4 text-sm font-bold text-slate-700">${q}</summary>
                    <p class="px-4 pb-4 text-sm text-slate-500">${a}</p>
                </details>`).join('');

    const toggle = open => {
        $('faqPanel').classList.toggle('translate-x-full', !open);
        $('faqPanel').classList.toggle('invisible', !open);
        $('faqOverlay').classList.toggle('hidden', !open);
    };

    $('faqOpen').onclick = () => toggle(true);
    $('faqClose').onclick = $('faqOverlay').onclick = () => toggle(false);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
})();
