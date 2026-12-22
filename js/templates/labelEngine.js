/* ==========================================================================
   Decoupled Label Template Engine (Supports Dynamic Custom Sizes)
   - Template A / Custom Sizes: Custom Minimal (B&W, Portrait & Compact/Envelope)
   - Template B: Postal Format Placeholder (Official Template Pending Verification)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatWeight, maskPhone, isSafeImageDataUrl } = PLS.helpers;

  function renderCustomMinimal({ order, pkg, totalPackages, sender, service, template, options }) {
    // Use immutable bookedSnapshot.sender when available so historical reprints do not drift
    const effectiveSender = (order && order.bookedSnapshot && order.bookedSnapshot.sender)
      ? order.bookedSnapshot.sender
      : sender;
    const tpl = template || { widthMm: 100, heightMm: 150 };
    const widthMm = Number(tpl.widthMm) || 100;
    const heightMm = Number(tpl.heightMm) || 150;
    const isCompactHeight = heightMm <= 95;

    const opts = Object.assign({
      showLogo: true,
      logoSize: 13,
      fontSize: 10,
      barcodeHeight: 20,
      layoutVariant: 'standard',
      showOrderNumber: true,
      showPackageNumber: true,
      showFragile: true,
      maskSenderPhone: false,
      senderOverrideText: ''
    }, options || {});

    const trackingText = pkg.trackingNumber || 'DEMO-PENDING-0000TH';
    const barcodeSvg = PLS.barcode.renderCode128Svg(trackingText, { height: isCompactHeight ? 52 : 70, moduleWidth: 2 });
    const serviceCode = service ? service.code : order.serviceCode || 'EMS';
    const serviceName = service ? service.nameEn : serviceCode;
    const unitLabel = pkg.packageType === 'envelope' ? 'ซอง' : 'กล่อง';
    const showFragileBadge = Boolean(opts.showFragile && order.fragile);
    const senderPhone = effectiveSender ? (opts.maskSenderPhone ? maskPhone(effectiveSender.phone) : effectiveSender.phone) : '-';
    const safeLogoUrl = effectiveSender && isSafeImageDataUrl(effectiveSender.logoDataUrl) ? effectiveSender.logoDataUrl.trim() : '';

    const logoHtml = opts.showLogo
      ? (safeLogoUrl
          ? `<img src="${escapeHtml(safeLogoUrl)}" alt="Sender Logo" class="lbl-logo" style="--lbl-logo-h:${opts.logoSize}mm;" />`
          : `<div class="lbl-logo-fallback">${escapeHtml((effectiveSender && effectiveSender.name ? effectiveSender.name : 'STORE').slice(0, 12))}</div>`)
      : `<div style="font-size:8pt;font-weight:700;">POST LABEL STUDIO</div>`;

    const senderBlock = opts.senderOverrideText && opts.senderOverrideText.trim()
      ? `<div style="white-space:pre-line;">${escapeHtml(opts.senderOverrideText.trim())}</div>`
      : `
        <div class="lbl-sender-name">${escapeHtml(effectiveSender ? effectiveSender.name : '-')}</div>
        <div>โทร: ${escapeHtml(senderPhone)}</div>
        <div>${escapeHtml(effectiveSender ? `${effectiveSender.address} ${effectiveSender.subdistrict} ${effectiveSender.district} ${effectiveSender.province} ${effectiveSender.postalCode}` : '-')}</div>
      `;

    const compactBarcodeH = Math.min(Number(opts.barcodeHeight) || 12, Math.max(9, Math.round(heightMm * 0.2)));
    const sizeStyle = `--lbl-w:${widthMm}mm; --lbl-h:${heightMm}mm; --lbl-base-size:${isCompactHeight ? Math.min(opts.fontSize, 8.5) : opts.fontSize}pt; --lbl-barcode-h:${isCompactHeight ? compactBarcodeH : opts.barcodeHeight}mm; --lbl-logo-h:${opts.logoSize}mm;`;

    if (isCompactHeight) {
      return `
        <div class="shipping-label" style="${sizeStyle}">
          <div class="label-minimal is-compact-height">
            <div class="lbl-header">
              <div>${logoHtml}</div>
              <div class="flex items-center gap-2">
                ${showFragileBadge ? `<span class="lbl-fragile-badge">FRAGILE</span>` : ''}
                ${opts.showPackageNumber ? `<span class="lbl-meta-pill" style="font-size:7pt;padding:0.6mm 1.5mm;">${unitLabel} ${pkg.packageNumber}/${totalPackages}</span>` : ''}
                <div class="lbl-service-box"><div>${escapeHtml(serviceCode)}</div></div>
              </div>
            </div>

            <div class="lbl-compact-body">
              <div class="lbl-compact-sender">
                <div class="lbl-section-label">ผู้ส่ง / FROM</div>
                ${senderBlock}
                ${opts.showOrderNumber ? `<div style="margin-top:1mm;"><strong>ORD:</strong> ${escapeHtml(order.orderNumber)}</div>` : ''}
                <div><strong>WT:</strong> ${formatWeight(pkg.weightKg)} kg</div>
              </div>
              <div class="lbl-compact-recipient">
                <div class="lbl-section-label">ผู้รับ / TO</div>
                <div class="lbl-recipient-name">${escapeHtml(order.recipientName)}</div>
                <div><strong>โทร:</strong> ${escapeHtml(order.recipientPhone)}</div>
                <div>${escapeHtml(order.recipientAddress)} ${escapeHtml(order.subdistrict)} ${escapeHtml(order.district)} ${escapeHtml(order.province)}</div>
                <div class="lbl-postal-code">${escapeHtml(order.postalCode)}</div>
              </div>
            </div>

            <div class="lbl-barcode-area">
              <div class="lbl-barcode-svg" style="width:100%;">${barcodeSvg}</div>
              <div class="lbl-tracking-text">${escapeHtml(trackingText)}</div>
              <div class="lbl-demo-watermark">DEMO • ${widthMm}×${heightMm} mm</div>
            </div>
          </div>
        </div>
      `;
    }

    const metaItems = [];
    if (opts.showOrderNumber) {
      metaItems.push(`<div><strong>ORDER:</strong> ${escapeHtml(order.orderNumber)}</div>`);
    }
    if (showFragileBadge) {
      metaItems.push(`<span class="lbl-fragile-badge">FRAGILE • ระวังแตก</span>`);
    }
    if (opts.showPackageNumber) {
      metaItems.push(`<div class="lbl-meta-pill">${unitLabel} ${pkg.packageNumber} / ${totalPackages}</div>`);
    }

    const compactClass = opts.layoutVariant === 'compact' ? 'layout-compact' : '';

    return `
      <div class="shipping-label" style="${sizeStyle}">
        <div class="label-minimal ${compactClass}">
          <div>
            <div class="lbl-header">
              <div>${logoHtml}</div>
              <div class="lbl-service-box">
                <div>${escapeHtml(serviceCode)}</div>
                <div class="lbl-service-sub">${escapeHtml(serviceName)}</div>
              </div>
            </div>

            <div class="lbl-section lbl-sender">
              <div class="lbl-section-label">ผู้ส่ง / FROM</div>
              ${senderBlock}
            </div>
          </div>

          <div class="lbl-recipient">
            <div class="lbl-section-label">ผู้รับ / TO</div>
            <div class="lbl-recipient-name">${escapeHtml(order.recipientName)}</div>
            <div class="lbl-recipient-phone">โทร: ${escapeHtml(order.recipientPhone)}</div>
            <div class="lbl-recipient-addr">
              ${escapeHtml(order.recipientAddress)}<br />
              ${escapeHtml(order.subdistrict)} ${escapeHtml(order.district)}<br />
              ${escapeHtml(order.province)}
            </div>
            <div class="lbl-postal-code">${escapeHtml(order.postalCode)}</div>
          </div>

          <div>
            ${metaItems.length ? `<div class="lbl-meta-row">${metaItems.join('')}</div>` : ''}
            <div class="lbl-meta-row" style="border-bottom:none; padding-bottom:0; font-size:0.8em;">
              <div><strong>น้ำหนัก:</strong> ${formatWeight(pkg.weightKg)} kg</div>
              <div><strong>ขนาด:</strong> ${pkg.widthCm}×${pkg.lengthCm}×${pkg.heightCm} cm</div>
            </div>

            <div class="lbl-barcode-area">
              <div class="lbl-barcode-svg" style="width:100%;">${barcodeSvg}</div>
              <div class="lbl-tracking-text">${escapeHtml(trackingText)}</div>
              <div class="lbl-demo-watermark">DEMO LABEL • NOT FOR ACTUAL POSTAL SHIPMENT</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderPostalPlaceholder({ order, pkg, totalPackages, service, template }) {
    const tpl = template || { widthMm: 100, heightMm: 150 };
    const trackingText = pkg.trackingNumber || 'DEMO-PENDING-0000TH';
    const serviceCode = service ? service.code : order.serviceCode || 'EMS';
    const unitLabel = pkg.packageType === 'envelope' ? 'ซอง' : 'กล่อง';
    return `
      <div class="shipping-label" style="--lbl-w:${tpl.widthMm}mm; --lbl-h:${tpl.heightMm}mm;">
        <div class="label-postal-placeholder">
          <div class="postal-ph-badge">Template B • Postal Format</div>

          <div class="postal-ph-center">
            <div class="postal-ph-title">Official Template<br />Pending Verification</div>
            <div class="postal-ph-desc">
              พื้นที่นี้สงวนไว้สำหรับ Official Postal Template ตาม Specification ของไปรษณีย์ไทยที่ได้รับอนุญาตเท่านั้น<br /><br />
              ใน Phase 1 Prototype จะไม่สร้างเอกสารเลียนแบบเอกสารทางการจนกว่าจะได้รับการยืนยันรูปแบบและสิทธิ์การใช้งานใน Phase 2
            </div>
          </div>

          <div style="width:100%; font-size:8pt; color:#475569; border:0.3mm dashed #94A3B8; padding:2.5mm;">
            Paper Size: <strong>${tpl.widthMm} × ${tpl.heightMm} mm</strong> • Decoupled Template Engine<br />
            สามารถสลับ Template นี้ได้โดยไม่กระทบ Booking Logic
          </div>

          <div class="postal-ph-meta">
            <div>
              <div><strong>Order:</strong> ${escapeHtml(order.orderNumber)}</div>
              <div><strong>Service:</strong> ${escapeHtml(serviceCode)}</div>
            </div>
            <div style="text-align:right;">
              <div><strong>${unitLabel}:</strong> ${pkg.packageNumber} / ${totalPackages}</div>
              <div><strong>Ref:</strong> ${escapeHtml(trackingText)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderLabel(templateId, context) {
    const template = PLS.store.getTemplateById(templateId) || { id: 'custom-minimal', widthMm: 100, heightMm: 150, rendererType: 'minimal' };
    const fullCtx = { ...context, template };
    if (template.rendererType === 'postal-placeholder' || template.id === 'postal-placeholder') {
      return renderPostalPlaceholder(fullCtx);
    }
    return renderCustomMinimal(fullCtx);
  }

  PLS.labelEngine = {
    renderLabel,
    renderCustomMinimal,
    renderPostalPlaceholder
  };
})(window.PLS = window.PLS || {});
