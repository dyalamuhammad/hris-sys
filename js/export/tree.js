async function exportTreePNG() {
    const tree = document.getElementById('tree-export-area');
    if (!tree) {
        alert('Diagram tidak ditemukan! Pastikan Anda sedang di Tree View.');
        return;
    }

    // 🔥 Cek library html-to-image
    if (typeof htmlToImage === 'undefined') {
        alert('Library html-to-image belum dimuat. Hubungi admin.');
        return;
    }

    const btn = document.getElementById('btnExportTreePNG');
    const label = document.getElementById('btnExportTreeLabel');
    const originalHtml = btn ? btn.innerHTML : '';

    // 🔥 Disable button + loading state
    if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-60', 'cursor-not-allowed');
        btn.innerHTML = `
                    <span class="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Menyiapkan...</span>
                `;
    }

    // 🔥 Nama file: gabung cabang + group + tanggal
    const parts = appState.selectedCabang || 'cabang';

    const timestamp = new Date().toISOString().slice(0, 10);
    const fileName = `Struktur - ${parts} - ${timestamp}.png`;

    try {
        // Tunggu 1 frame agar UI loading ter-render dulu
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 50)));

        // 🔥 Simpan style asli
        const originalStyle = {
            width: tree.style.width,
            maxWidth: tree.style.maxWidth,
            minWidth: tree.style.minWidth,
            overflow: tree.style.overflow,
            position: tree.style.position,
            left: tree.style.left,
            top: tree.style.top
        };

        // 🔥 Paksa tree expand ke ukuran kontennya
        tree.style.width = 'max-content';
        tree.style.maxWidth = 'none';
        tree.style.overflow = 'visible';
        tree.style.position = 'relative';
        tree.style.left = '0';
        tree.style.top = '0';

        // Tunggu DOM reflow
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 100)));

        // Ambil ukuran sebenarnya sekarang
        const width = tree.scrollWidth;
        const height = tree.scrollHeight;

        const dataUrl = await htmlToImage.toPng(tree, {
            backgroundColor: '#F8FAFC',
            width: width,
            height: height,
            pixelRatio: 2,
            cacheBust: true,
            style: {
                width: `${width}px`,
                maxWidth: 'none'
            }
        });

        // 🔥 Restore style asli
        tree.style.width = originalStyle.width;
        tree.style.maxWidth = originalStyle.maxWidth;
        tree.style.overflow = originalStyle.overflow;
        tree.style.position = originalStyle.position;
        tree.style.left = originalStyle.left;
        tree.style.top = originalStyle.top;

        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();

    } catch (error) {
        console.error('Export gagal:', error);
        alert('Gagal export PNG. Periksa Console untuk detail.');
    } finally {
        // 🔥 Restore button
        if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-60', 'cursor-not-allowed');
            btn.innerHTML = originalHtml;
        }
    }
}

function cropTreeWhitespace(dataUrl) {
    return new Promise(resolve => {
        const img = new Image();

        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            const imageData = ctx.getImageData(
                0, 0, canvas.width, canvas.height
            );

            const { data, width, height } = imageData;
            const THRESHOLD = 250;

            let minX = width, minY = height;
            let maxX = 0, maxY = 0;

            for (let y = 0; y < height; y++) {
                for (let x = 0; x < width; x++) {
                    const i = (y * width + x) * 4;

                    // Deteksi pixel non-putih
                    if (
                        data[i] < 245 ||
                        data[i + 1] < 245 ||
                        data[i + 2] < 245
                    ) {
                        minX = Math.min(minX, x);
                        minY = Math.min(minY, y);
                        maxX = Math.max(maxX, x);
                        maxY = Math.max(maxY, y);
                    }
                }
            }

            if (maxX <= minX || maxY <= minY) {
                resolve(dataUrl);
                return;
            }

    const padding = 10;

    minX = Math.max(0, minX - padding);
    minY = Math.max(0, minY - padding);
    maxX = Math.min(width, maxX + padding);
    maxY = Math.min(height, maxY + padding);

    const cropped = document.createElement('canvas');
    cropped.width = maxX - minX;
    cropped.height = maxY - minY;

        cropped.getContext('2d').drawImage(
            img,
            minX, minY,
            cropped.width, cropped.height,
            0, 0,
            cropped.width, cropped.height
        );

            resolve(cropped.toDataURL('image/png'));
        };

        img.src = dataUrl;
    });
}

// ==================== EXPORT PDF (A4 Landscape + Logo + Aksen) ====================
async function exportTreePDF() {
    const tree = document.getElementById('tree-export-area');
    if (!tree) {
        alert('Diagram tidak ditemukan! Pastikan Anda sedang di Tree View.');
        return;
    }
    if (typeof htmlToImage === 'undefined' || !window.jspdf) {
        alert('Library export belum dimuat. Hubungi admin.');
        return;
    }

    const btn = document.getElementById('btnExportTreePDF');
    const originalHtml = btn ? btn.innerHTML : '';

    if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-60', 'cursor-not-allowed');
        btn.innerHTML = `
                    <span class="inline-block w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Menyiapkan PDF...</span>
                `;
    }

    // Nama file
    const parts = [
        appState.selectedCabang || 'cabang',
        appState.selectedGroup || '',
        appState.selectedDirectorate || ''
    ].filter(Boolean).map(s => s.replace(/[\/\\:*?"<>|]/g, '-').trim());
    const timestamp = new Date().toISOString().slice(0, 10);
    const fileName = `Struktur - ${parts.join(' - ')} - ${timestamp}.pdf`;

    // Simpan style asli tree
    const originalStyle = {
        width: tree.style.width,
        maxWidth: tree.style.maxWidth,
        overflow: tree.style.overflow,
        position: tree.style.position,
        left: tree.style.left,
        top: tree.style.top
    };

    try {
        // Paksa tree expand ke konten asli
        tree.style.width = 'max-content';
        tree.style.maxWidth = 'none';
        tree.style.overflow = 'visible';
        tree.style.position = 'relative';
        tree.style.left = '0';
        tree.style.top = '0';
        tree.style.minWidth = '0';
        const hideEls = tree.querySelectorAll('.export-hide');
        hideEls.forEach(el => el.style.display = 'none');
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 120)));

        // Ambil PNG tree (reuse logika PNG)
      const dataUrl = await htmlToImage.toPng(tree, {
            // backgroundColor: '#ffffff',
            width: tree.scrollWidth,
            height: tree.scrollHeight,
            pixelRatio: 3,   // 2 → 3
            cacheBust: true,
            style: { width: `${tree.scrollWidth}px`, maxWidth: 'none' }
        });

        // Restore style tree
        tree.style.width = originalStyle.width;
        tree.style.maxWidth = originalStyle.maxWidth;
        tree.style.overflow = originalStyle.overflow;
        tree.style.position = originalStyle.position;
        tree.style.left = originalStyle.left;
        tree.style.top = originalStyle.top;

        // ===== Bangun PDF =====
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        
        async function registerPDFFonts(pdf) {
            const fonts = [
                {
                    file: 'PlusJakartaSans-Regular.ttf',
                    style: 'normal'
                },
                {
                    file: 'PlusJakartaSans-Bold.ttf',
                    style: 'bold'
                },
                {
                    file: 'PlusJakartaSans-ExtraBold.ttf',
                    style: 'extrabold'
                }
            ];

            for (const font of fonts) {
                const response = await fetch(`fonts/${font.file}`);
                if (!response.ok) {
                    throw new Error(`Font gagal dimuat: ${font.file}`);
                }

                const buffer = await response.arrayBuffer();
                const bytes = new Uint8Array(buffer);

                let binary = '';
                bytes.forEach(byte => binary += String.fromCharCode(byte));

                const base64 = btoa(binary);

                pdf.addFileToVFS(font.file, base64);
                pdf.addFont(
                    font.file,
                    'PlusJakartaSans',
                    font.style
                );
            }
        }
        await registerPDFFonts(pdf);
        const pageW = 297;
        const pageH = 210;
        const marginPage   = 4;   // sebelumnya 6
        const marginHeader = 0;   // sebelumnya 8
        const marginFooter = 0;   // sebelumnya 8
        const headerHeight = 14;  // sebelumnya 18
        const footerHeight = 12;  // sebelumnya 14

     

        // Tanggal di kanan atas
        const dateStr = new Date().toLocaleDateString('id-ID', {
            day: '2-digit', month: 'long', year: 'numeric'
        });
      

        // --- Gambar Tree (fit dalam area konten) ---
        const croppedDataUrl = await cropTreeWhitespace(dataUrl);
        const imgProps = pdf.getImageProperties(croppedDataUrl);
        const contentTop    = marginPage + headerHeight + marginHeader;
        const contentBottom = pageH - marginPage - footerHeight - marginFooter;
        const contentW      = pageW - marginPage * 2;
        const contentH      = contentBottom - contentTop;

       // Scaling fleksibel: manfaatkan area PDF
        const scaleX = contentW / imgProps.width;
        const scaleY = contentH / imgProps.height;

        // Gunakan ruang yang tersedia, dengan batas pembesaran
        const ratio = Math.min(scaleX, scaleY);

        const finalW = imgProps.width * ratio;
        const finalH = imgProps.height * ratio;
        const imgX = marginPage + (contentW - finalW) / 2;    // center horizontal
        const imgY = contentTop + (contentH - finalH) / 2; // center vertical

        const flatPage = await buildFlatPage(croppedDataUrl, pageW, pageH, {
            x: imgX, y: imgY, w: finalW, h: finalH
        });
        pdf.addImage(flatPage, 'JPEG', 0, 0, pageW, pageH, undefined, 'FAST');
        // --- Header: Pill ---
        const headerText = `Struktur Organisasi ${appState.selectedGroup || appState.selectedCabang || ''}`;

        pdf.setFont('PlusJakartaSans', 'extrabold');
        pdf.setFontSize(16);

        const pillPaddingX = 7;
        const pillW = pdf.getTextWidth(headerText) + (pillPaddingX * 2);
        const pillH = 12;
        const pillX = (pageW - pillW) / 2;
        const pillY = marginPage + 2;

        // Background
        pdf.setFillColor(18, 163, 157);
        pdf.roundedRect(
            pillX,
            pillY,
            pillW,
            pillH,
            3,
            3,
            'F'
        );

        // Teks center horizontal dan vertikal
        pdf.setTextColor(255, 255, 255);
        pdf.text(
            headerText,
            pageW / 2,
            pillY + (pillH / 2),
            {
                align: 'center',
                baseline: 'middle'
            }
        );
        // --- Logo pojok kiri bawah ---
        try {
            const logoData = await loadImageAsDataURL('img/logo.webp');
            if (logoData) {
                const logoProps = pdf.getImageProperties(logoData);
                const logoH = 12;                                    // tinggi tetap 12mm
                const logoW = logoH * (logoProps.width / logoProps.height); // lebar proporsional

                // Pastikan tidak melebihi lebar halaman
                const maxLogoW = pageW * 0.25; // maksimal 25% lebar halaman
                const finalW = Math.min(logoW, maxLogoW);
                const finalH = finalW * (logoProps.height / logoProps.width);

                pdf.addImage(
                    logoData, 'PNG',
                    marginPage,
                    pageH - marginPage - finalH,
                    finalW, finalH
                );
            }
        } catch (e) {
            console.warn('Logo gagal dimuat:', e);
        }

        // --- Footer kanan bawah ---
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(148, 163, 184);
        pdf.text(
            `Generated: ${dateStr} · ${CONFIG.perusahaan} HRIS`,
            pageW - marginPage,
            pageH - marginPage - 2,
            { align: 'right' }
        );

        // Simpan
        pdf.save(fileName);

    } catch (error) {
        console.error('Export PDF gagal:', error);
        alert('Gagal export PDF. Periksa Console untuk detail.');
    } finally {
        // Restore tree style (jaga-jaga kalau error sebelum restore)
        tree.style.width = originalStyle.width;
        tree.style.maxWidth = originalStyle.maxWidth;
        tree.style.overflow = originalStyle.overflow;
        tree.style.position = originalStyle.position;
        tree.style.left = originalStyle.left;
        tree.style.top = originalStyle.top;
        tree.style.minWidth = originalStyle.minWidth;
        tree.querySelectorAll('.export-hide').forEach(el => el.style.display = '');

        if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-60', 'cursor-not-allowed');
            btn.innerHTML = originalHtml;
        }
    }
}

// ==================== HELPER: Logo → DataURL ====================
function loadImageAsDataURL(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            } catch (e) { reject(e); }
        };
        img.onerror = () => reject(new Error('Gagal memuat gambar: ' + src));
        img.src = src;
    });
}

function drawAmbientOnCtx(ctx, W, H) {
    const opts = { alpha: 1.0, height: 0.34, spread: 0.60 };
    const blob = (cx, rgb, rx, ry) => {
        ctx.save();
        ctx.translate(cx, H);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const a = opts.alpha * Math.pow(1 - t, 2.2);
            g.addColorStop(t, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(4)})`);
        }
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    };
    blob(W * 0.18, [161, 219, 220], W * opts.spread, H * opts.height); // kiri
    blob(W * 0.82, [252, 220, 173], W * opts.spread, H * opts.height); // kanan
}

async function buildFlatPage(treeDataUrl, pageW, pageH, rect) {
    const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = treeDataUrl;
    });

    // Piksel per mm mengikuti resolusi asli tree, dibatasi agar canvas tidak gagal dibuat
    const MAX_W = 7000; // turunkan ke 5000 jika dipakai di iPhone/iPad
    const scale = Math.min(Math.max(img.width / rect.w, 5), MAX_W / pageW);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(pageW * scale);
    canvas.height = Math.round(pageH * scale);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawAmbientOnCtx(ctx, canvas.width, canvas.height);   // gradient (latar)

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, rect.x * scale, rect.y * scale, rect.w * scale, rect.h * scale); // tree

    return canvas.toDataURL('image/jpeg', 0.95);
}

// ==================== HELPER: Aksen Ambient Bawah ====================
async function addAmbientAccents(pdf, pageW, pageH) {
    const canvas = document.createElement('canvas');
    const scale = 4; // resolusi tinggi
    canvas.width = pageW * scale;
    canvas.height = pageH * scale;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const opts = { alpha: 1.0, height: 0.34, spread: 0.60 };
    const COLOR_LEFT  = [161, 219, 220]; // #a1dbdc
    const COLOR_RIGHT = [252, 220, 173]; // #fcdcad

    const blob = (cx, rgb, rx, ry) => {
        ctx.save();
        ctx.translate(cx, H);
        ctx.scale(rx, ry); // lingkaran jadi elips
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const a = opts.alpha * Math.pow(1 - t, 2.2); // easing halus
            g.addColorStop(t, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(4)})`);
        }
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    };

    const rx = W * opts.spread;
    const ry = H * opts.height;
    blob(W * 0.18, COLOR_LEFT, rx, ry);   // kiri
    blob(W * 0.82, COLOR_RIGHT, rx, ry);  // kanan (overlap di tengah)

    const dataUrl = canvas.toDataURL('image/png');
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH, undefined, 'FAST');
}
