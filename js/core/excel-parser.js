// ==================== EXCEL PARSER (SheetJS) ====================
const XLSX_READ_OPTS = {
    type: 'array',
    cellStyles: false,
    cellDates: true,
    cellFormula: false,
    cellHTML: false,
    cellNF: false,
    sheetStubs: false,
    bookVBA: false
};

// Parse Excel → array of objects (baca sheet pertama saja)
function parseFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            let buf = null;
            try {
                buf = new Uint8Array(e.target.result);
                const wb = XLSX.read(buf, { ...XLSX_READ_OPTS, dense: true });
                buf = null; // 🔥 BEBAS MEMORY
                const sheetName = wb.SheetNames[0];
                if (!sheetName) {
                    return resolve([]);
                }

                const sheet = wb.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json(sheet, {
                    raw: true,
                    defval: '',
                    header: 1 // array of arrays, kita normalisasi header manual
                });

                if (!rows || rows.length === 0) {
                    return resolve([]);
                }

                // Baris pertama = header
                const headerRow = rows[0];
                const normalizedHeaders = headerRow.map(h =>
                    String(h || '').trim().replace(/\s+/g, '_')
                );

                // Baris data
                const cleanedData = rows.slice(1).map(arr => {
                    const obj = {};
                    normalizedHeaders.forEach((key, i) => {
                        if (!key) return;
                        let value = arr[i];

                        // Format Excel date -> DD/MM/YYYY
                        if (value instanceof Date) {
                            value = formatDate(value);
                        } else {
                            value = String(
                                value == null ? '' : value
                            );
                        }
                        obj[key] = value
                            .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
                            .trim();
                    });
                    return obj;
                }).filter(row => Object.values(row).some(v => v !== ''));

                resolve(cleanedData);

            } catch (err) {
                reject(err);
            }
        };

        reader.onerror = () => reject(new Error('Gagal membaca file.'));
        reader.readAsArrayBuffer(file);
    });
}

// ==================== MULTI-SHEET PARSER ====================
function parseMultiSheetFile(file, onProgress = null) {
  return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (e) => {
          let buf = null;
          try {
              buf = new Uint8Array(e.target.result);

              // 1. Baca nama sheet saja (ringan)
              const names = XLSX.read(buf, { type: 'array', bookSheets: true }).SheetNames;
              const wanted = names.filter(n => ['active', 'trainee', 'outsource'].includes(n.toLowerCase().trim()));

              // 2. Parse hanya sheet yang dibutuhkan, mode dense
              const wb = XLSX.read(buf, { ...XLSX_READ_OPTS, sheets: wanted, dense: true });
              buf = null; // 🔥 BEBAS MEMORY buffer sebelum parse sheet
              await yieldToMain();               
              if (!wb.SheetNames || wb.SheetNames.length === 0) {
                  return reject(new Error('File Excel tidak memiliki sheet.'));
              }

              const targets = { 'active': null, 'inactive': null, 'trainee': null, 'outsource': null };
              wb.SheetNames.forEach(name => {
                  const lower = name.toLowerCase().trim();
                  if (lower in targets) targets[lower] = name;
              });

              if (!targets.active) return reject(new Error('Sheet "Active" tidak ditemukan. Wajib ada.'));
              if (!targets.trainee) return reject(new Error('Sheet "Trainee" tidak ditemukan. Wajib ada.'));
              if (!targets.outsource) return reject(new Error('Sheet "Outsource" tidak ditemukan. Wajib ada.'));

             const parseSheet = async (sheetName, headerRowIndex = 0, onChunkProgress = null) => {
                  const sheet = wb.Sheets[sheetName];
                  const rows = XLSX.utils.sheet_to_json(sheet, { raw: true, defval: '', header: 1 });
                  if (!rows || rows.length === 0) return [];
                  if (rows.length <= headerRowIndex) return [];

                  const headerRow = rows[headerRowIndex];
                  const normalizedHeaders = headerRow.map(h =>
                      String(h || '').trim().replace(/\s+/g, '_')
                  );

                  const result = [];
                  const totalRows = rows.length;

                  // 🔥 Iterasi langsung, tanpa slice()
                  for (let idx = headerRowIndex + 1; idx < totalRows; idx++) {
                      const arr = rows[idx];
                      const obj = {};
                      normalizedHeaders.forEach((key, i) => {
                          if (!key) return;
                          let value = arr[i];
                          if (value instanceof Date) value = formatDate(value);
                          else value = String(value == null ? '' : value);
                          obj[key] = value.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
                      });
                      if (Object.values(obj).some(v => v !== '')) result.push(obj);

                      // Yield per 1000 baris
                      if (idx > 0 && idx % 1000 === 0) {
                          if (onChunkProgress) onChunkProgress(idx, totalRows);
                          await yieldToMain();
                      }

                      // 🔥 Bebas memory per baris — bantu GC
                      rows[idx] = null;
                  }

                  // 🔥 Bebas rows
                  rows.length = 0;

                  return result;
              };

                      // Parse Active
          if (onProgress) onProgress(40, 'Membaca sheet Active...');
          await yieldToMain();
          const active = await parseSheet(targets.active, 0);

          // Parse BBT
          if (onProgress) onProgress(55, 'Membaca sheet Trainee...');
          await yieldToMain();
          const bbt = await parseSheet(targets.trainee, 1);

          // Parse TAD
          if (onProgress) onProgress(70, 'Membaca sheet Outsource...');
          await yieldToMain();
          const tad = await parseSheet(targets.outsource, 1);

              // Validasi
              const requiredActive = ['Employee_No', 'Job_Code', 'Directorate', 'Organization_Unit'];
              const requiredBibitTad = ['NAMA_LENGKAP', 'NIP', 'OUTLET', 'JABATAN'];

              if (active.length > 0) {
                  const missing = requiredActive.filter(col => !(col in active[0]));
                  if (missing.length > 0) return reject(new Error(`Sheet "Active" tidak memiliki kolom: ${missing.join(', ')}`));
              }
              if (bbt.length > 0) {
                  const missing = requiredBibitTad.filter(col => !(col in bbt[0]));
                  if (missing.length > 0) return reject(new Error(`Sheet "Trainee" tidak memiliki kolom: ${missing.join(', ')}`));
              }
              if (tad.length > 0) {
                  const missing = requiredBibitTad.filter(col => !(col in tad[0]));
                  if (missing.length > 0) return reject(new Error(`Sheet "Outsource" tidak memiliki kolom: ${missing.join(', ')}`));
              }

              if (onProgress) onProgress(80, 'Validasi selesai');
              await yieldToMain();

              resolve({
                  active, bbt, tad,
                  meta: {
                      sheets: wb.SheetNames,
                      found: { active: targets.active, bbt: targets.trainee, tad: targets.outsource },
                      skipped: { inactive: targets.inactive }
                  }
              });
          } catch (err) {
              reject(err);
          }
      };

      reader.onerror = () => reject(new Error('Gagal membaca file.'));
      reader.readAsArrayBuffer(file);
  });
}
