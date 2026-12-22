/* ==========================================================================
   Pure-JS Code 128B Vector SVG Barcode Generator
   Zero external CDN dependency. Exact bar-width ratios with preserveAspectRatio
   so thermal label barcodes never stretch or distort.
   ========================================================================== */
(function (PLS) {
  // Standard Code 128 bar/space width patterns (107 entries: values 0..106)
  const PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  function encodeCode128B(input) {
    const text = String(input || '').trim() || 'DEMO';
    const codes = [104]; // Start Code B
    let checksum = 104;

    for (let i = 0; i < text.length; i++) {
      let charCode = text.charCodeAt(i);
      if (charCode < 32 || charCode > 126) charCode = 63; // fallback '?'
      const value = charCode - 32;
      codes.push(value);
      checksum += value * (i + 1);
    }

    codes.push(checksum % 103); // Checksum
    codes.push(106);            // Stop Code
    return codes;
  }

  function renderCode128Svg(text, options) {
    const opts = options || {};
    const moduleWidth = opts.moduleWidth || 2;
    const barHeight = opts.height || 68;
    const quietModules = opts.quietModules || 10;

    const codes = encodeCode128B(text);
    const rects = [];
    let x = quietModules * moduleWidth;

    for (let i = 0; i < codes.length; i++) {
      const pattern = PATTERNS[codes[i]];
      for (let j = 0; j < pattern.length; j++) {
        const w = Number(pattern[j]) * moduleWidth;
        if (j % 2 === 0) {
          rects.push(`<rect x="${x}" y="0" width="${w}" height="${barHeight}" fill="#000000" />`);
        }
        x += w;
      }
    }

    const totalWidth = x + quietModules * moduleWidth;
    const safeLabel = String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${barHeight}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Barcode ${safeLabel}"><rect x="0" y="0" width="${totalWidth}" height="${barHeight}" fill="#FFFFFF"/>${rects.join('')}</svg>`;
  }

  PLS.barcode = {
    encodeCode128B,
    renderCode128Svg
  };
})(window.PLS = window.PLS || {});
