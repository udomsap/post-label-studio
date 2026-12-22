/* ==========================================================================
   View 5: Label Studio (Fixed Clear Selection, High-DPI PNG PDF, Batch Type Filter)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, badgeHtml, showToast, setDynamicPrintPageSize } = PLS.helpers;

  const studio = {
    mode: 'single', // 'single' | 'batch'
    orderId: null,
    initializedOrderId: null,
    selectedPkgIds: new Set(),
    batchOrderIds: new Set(),
    batchPkgType: 'all', // 'all' | 'box' | 'envelope'
    templateId: 'custom-minimal',
    zoom: '100',
    options: {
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
    }
  };

  function initOrderSelectionIfChanged(order) {
    if (!order) {
      studio.initializedOrderId = null;
      studio.selectedPkgIds = new Set();
      return;
    }
    if (studio.initializedOrderId !== order.id) {
      studio.initializedOrderId = order.id;
      const pkgs = PLS.store.getPackagesByOrder(order.id);
      studio.selectedPkgIds = new Set(pkgs.map((p) => p.id));
    }
  }

  function getActiveTemplate() {
    return PLS.store.getTemplateById(studio.templateId) || { id: 'custom-minimal', name: 'Custom Minimal', widthMm: 100, heightMm: 150, rendererType: 'minimal' };
  }

  function getQueueItems() {
    if (studio.mode === 'batch') {
      const items = [];
      PLS.store.getOrders()
        .filter((o) => o.trackingStatus === 'booked' && studio.batchOrderIds.has(o.id))
        .forEach((o) => {
          const allPkgs = PLS.store.getPackagesByOrder(o.id);
          allPkgs.forEach((pkg) => {
            const pType = pkg.packageType || 'box';
            if (studio.batchPkgType !== 'all' && pType !== studio.batchPkgType) return;
            items.push({ order: o, pkg, totalPackages: allPkgs.length });
          });
        });
      return items;
    }
    const order = PLS.store.getOrderById(studio.orderId);
    if (!order) return [];
    initOrderSelectionIfChanged(order);
    const allPkgs = PLS.store.getPackagesByOrder(order.id);
    return allPkgs
      .filter((p) => studio.selectedPkgIds.has(p.id))
      .map((pkg) => ({ order, pkg, totalPackages: allPkgs.length }));
  }

  function renderQueueHtml(items) {
    return items.map(({ order, pkg, totalPackages }) => {
      const sender = PLS.store.getSenderById(order.senderProfileId);
      const service = PLS.store.getServiceByCode(order.serviceCode);
      return {
        order,
        pkg,
        totalPackages,
        html: PLS.labelEngine.renderLabel(studio.templateId, {
          order, pkg, totalPackages, sender, service, options: studio.options
        })
      };
    });
  }

  function checkWarnings(items, tpl) {
    const warnings = [];
    if (items.length > 1) {
      const hasBox = items.some((i) => (i.pkg.packageType || 'box') === 'box');
      const hasEnv = items.some((i) => i.pkg.packageType === 'envelope');
      if (hasBox && hasEnv) {
        warnings.push('คิวนี้มีทั้ง "กล่องพัสดุ" และ "ซองจดหมาย" ปนกันบนม้วนสติกเกอร์ขนาดเดียว แนะนำกรองแยกประเภทก่อนสั่งพิมพ์');
      }
    }
    if (tpl.heightMm <= 80) {
      const longAddr = items.find((i) => {
        const full = `${i.order.recipientAddress} ${i.order.subdistrict} ${i.order.district} ${i.order.province}`;
        return full.length > 85;
      });
      if (longAddr) {
        warnings.push(`พบที่อยู่ผู้รับยาว (${longAddr.order.orderNumber}) บนสติกเกอร์ขนาดเล็ก ${tpl.widthMm}×${tpl.heightMm} mm กรุณาตรวจพรีวิวก่อนพิมพ์จริง`);
      }
    }
    return warnings;
  }

  function updatePreviewOnly() {
    const stage = document.getElementById('lbl-preview-stage');
    const warnWrap = document.getElementById('lbl-warnings-wrap');
    if (!stage) return;
    const tpl = getActiveTemplate();
    const items = getQueueItems();

    if (warnWrap) {
      const warnings = checkWarnings(items, tpl);
      warnWrap.innerHTML = warnings.map((w) => `<div class="alert alert-warning text-xs mb-2">${escapeHtml(w)}</div>`).join('');
    }

    const rendered = renderQueueHtml(items);
    stage.innerHTML = rendered.length
      ? rendered.map(({ order, pkg, totalPackages, html }, idx) => `
          <div class="preview-page-wrap">
            <div class="preview-page-caption">หน้า ${idx + 1}/${rendered.length} — ${escapeHtml(order.orderNumber)} (${pkg.packageType === 'envelope' ? 'ซอง' : 'กล่อง'} ${pkg.packageNumber}/${totalPackages}) • ${tpl.widthMm}×${tpl.heightMm} mm</div>
            ${html}
          </div>
        `).join('')
      : `<div class="empty-state"><div class="empty-state-title">ยังไม่มีใบปะหน้าในคิวพรีวิว</div><div>เลือกอย่างน้อย 1 ชิ้นงานทางด้านซ้ายเพื่อแสดงพรีวิว</div></div>`;
  }

  function recordBatchDocuments(items, isReprint) {
    const byOrder = new Map();
    items.forEach(({ order, pkg }) => {
      if (!byOrder.has(order.id)) byOrder.set(order.id, []);
      byOrder.get(order.id).push(pkg.id);
    });
    byOrder.forEach((pkgIds, orderId) => {
      PLS.store.recordLabelDocument({
        orderId,
        packageIds: pkgIds,
        templateId: studio.templateId,
        isReprint: Boolean(isReprint)
      });
    });
  }

  function triggerPrint(items, isReprint, container, ctx) {
    if (!items.length) {
      showToast('กรุณาเลือกอย่างน้อย 1 ชิ้นงานเพื่อพิมพ์', 'error');
      return;
    }
    const unbooked = items.find((i) => i.order.trackingStatus !== 'booked');
    if (unbooked) {
      showToast(`ออเดอร์ ${unbooked.order.orderNumber} ยังไม่ได้จองเลข Tracking`, 'error');
      return;
    }
    const tpl = getActiveTemplate();
    setDynamicPrintPageSize(tpl.widthMm, tpl.heightMm);

    const rendered = renderQueueHtml(items);
    const printRoot = document.getElementById('print-root');
    printRoot.innerHTML = rendered.map((r) => `<div class="print-label-page" style="--lbl-w:${tpl.widthMm}mm;--lbl-h:${tpl.heightMm}mm;">${r.html}</div>`).join('');

    let recorded = false;
    const finalizeAfterPrint = () => {
      if (recorded) return;
      recorded = true;
      recordBatchDocuments(items, isReprint);
      if (container && ctx) render(container, ctx);
    };
    window.addEventListener('afterprint', finalizeAfterPrint, { once: true });

    showToast(
      isReprint
        ? `เปิดหน้าต่างพิมพ์ซ้ำ ${items.length} หน้า (${tpl.widthMm}×${tpl.heightMm} mm)`
        : `เปิดหน้าต่างพิมพ์ ${items.length} หน้า (${tpl.widthMm}×${tpl.heightMm} mm)`,
      'success'
    );
    setTimeout(() => window.print(), 120);
  }

  async function triggerDownloadPdf(items, container, ctx) {
    if (!items.length) {
      showToast('กรุณาเลือกอย่างน้อย 1 ชิ้นงานเพื่อดาวน์โหลด PDF', 'error');
      return;
    }
    const tpl = getActiveTemplate();
    const rendered = renderQueueHtml(items);

    if (typeof window.html2pdf === 'function') {
      const temp = document.createElement('div');
      temp.style.width = `${tpl.widthMm}mm`;
      temp.innerHTML = rendered.map((r, idx) =>
        `<div style="width:${tpl.widthMm}mm;height:${tpl.heightMm}mm;overflow:hidden;${idx < rendered.length - 1 ? 'page-break-after:always;' : ''}">${r.html}</div>`
      ).join('');
      document.body.appendChild(temp);
      try {
        const orientation = tpl.widthMm > tpl.heightMm ? 'landscape' : 'portrait';
        const orderSet = new Set(items.map((i) => i.order.id));
        const baseName = studio.mode === 'batch' ? `batch-${orderSet.size}-orders` : items[0].order.orderNumber;
        await window.html2pdf().set({
          margin: 0,
          filename: `${baseName}-${tpl.widthMm}x${tpl.heightMm}mm.pdf`,
          image: { type: 'png', quality: 1 },
          html2canvas: { scale: 4, useCORS: true, letterRendering: true },
          jsPDF: { unit: 'mm', format: [tpl.widthMm, tpl.heightMm], orientation }
        }).from(temp).save();
        recordBatchDocuments(items, false);
        showToast(`ดาวน์โหลด PDF ความละเอียดสูง (${tpl.widthMm}×${tpl.heightMm} mm) สำเร็จ`, 'success');
        if (container && ctx) render(container, ctx);
      } catch (e) {
        showToast('สร้าง PDF ไม่สำเร็จ กำลังเปิดหน้า Print → Save as PDF (Vector)', 'pending');
        triggerPrint(items, false, container, ctx);
      } finally {
        temp.remove();
      }
    } else {
      showToast('กรุณาเลือก Save as PDF ในหน้าต่างพิมพ์ (ได้บาร์โค้ด Vector คมชัดที่สุด)', 'pending');
      triggerPrint(items, false, container, ctx);
    }
  }

  function openCustomTemplateModal(ctx, onSaved) {
    ctx.openModal({
      title: 'เพิ่ม Template / กำหนดขนาดกระดาษเอง',
      body: `
        <div class="flex flex-col gap-3">
          <div>
            <div class="text-xs text-muted mb-2">Preset ขนาดสติกเกอร์ซองจดหมายยอดนิยม:</div>
            <div class="flex gap-2 flex-wrap">
              <button type="button" class="btn btn-sm btn-secondary" data-preset="100,75,ซองจดหมาย DL (100×75)">100 × 75 mm</button>
              <button type="button" class="btn btn-sm btn-secondary" data-preset="100,60,ซองขนาดกลาง (100×60)">100 × 60 mm</button>
              <button type="button" class="btn btn-sm btn-secondary" data-preset="80,55,สติกเกอร์ซองเล็ก (80×55)">80 × 55 mm</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">ชื่อ Template <span class="req">*</span></label>
            <input id="tpl-name" class="form-control" placeholder="เช่น ซองจดหมาย DL แนวนอน" />
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">ความกว้าง (40–160 mm) <span class="req">*</span></label>
              <input id="tpl-w" type="number" min="40" max="160" value="100" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label">ความสูง (55–220 mm) <span class="req">*</span></label>
              <input id="tpl-h" type="number" min="55" max="220" value="75" class="form-control" />
            </div>
          </div>
          <div class="text-xs text-muted">
            กำหนดความสูงขั้นต่ำ 55 mm เพื่อให้ที่อยู่และบาร์โค้ด Code 128 สแกนได้ไม่ตกขอบ
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>
        <button type="button" class="btn btn-primary" id="tpl-save-btn">บันทึก Template</button>
      `
    });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [w, h, n] = btn.dataset.preset.split(',');
        document.getElementById('tpl-w').value = w;
        document.getElementById('tpl-h').value = h;
        document.getElementById('tpl-name').value = n;
      });
    });

    document.getElementById('tpl-save-btn').addEventListener('click', () => {
      const name = document.getElementById('tpl-name').value.trim();
      const widthMm = Number(document.getElementById('tpl-w').value);
      const heightMm = Number(document.getElementById('tpl-h').value);
      if (!name || !(widthMm >= 40 && widthMm <= 160) || !(heightMm >= 55 && heightMm <= 220)) {
        showToast('กรุณากรอกชื่อและขนาดกระดาษ (กว้าง 40–160 mm, สูง 55–220 mm)', 'error');
        return;
      }
      const created = PLS.store.saveLabelTemplate({ name, widthMm, heightMm });
      studio.templateId = created.id;
      ctx.closeModal();
      showToast(`เพิ่ม Template "${created.name}" (${widthMm}×${heightMm} mm) แล้ว`, 'success');
      onSaved();
    });
  }

  function render(container, ctx, params) {
    const orders = PLS.store.getOrders();
    const bookedOrders = orders.filter((o) => o.trackingStatus === 'booked');
    if (params && params.orderId) {
      studio.mode = 'single';
      studio.orderId = params.orderId;
      studio.initializedOrderId = null;
    }
    if (!studio.orderId && orders.length) {
      studio.orderId = bookedOrders.length ? bookedOrders[0].id : orders[0].id;
    }

    const singleOrder = PLS.store.getOrderById(studio.orderId);
    if (studio.mode === 'single') initOrderSelectionIfChanged(singleOrder);

    const activeTpl = getActiveTemplate();
    const isMinimal = activeTpl.rendererType !== 'postal-placeholder' && activeTpl.id !== 'postal-placeholder';
    const queueItems = getQueueItems();
    const singleAllPkgs = singleOrder ? PLS.store.getPackagesByOrder(singleOrder.id) : [];
    const singleUnbooked = studio.mode === 'single' && singleOrder && singleOrder.trackingStatus !== 'booked';
    const canPrint = queueItems.length > 0 && !singleUnbooked;
    const templates = PLS.store.getLabelTemplates();

    ctx.setTopbarActions(`
      <div class="inline-flex gap-2 flex-wrap">
        <button type="button" class="btn btn-secondary" id="lbl-reprint-btn" ${canPrint ? '' : 'disabled'}>Reprint (พิมพ์ซ้ำ)</button>
        <button type="button" class="btn btn-secondary" id="lbl-pdf-btn" ${canPrint ? '' : 'disabled'}>Download PDF (PNG 4x)</button>
        <button type="button" class="btn btn-primary" id="lbl-print-btn" ${canPrint ? '' : 'disabled'}>Print Vector (${queueItems.length} หน้า)</button>
      </div>
    `);

    const orderSelectionHtml = studio.mode === 'single'
      ? `
        <div class="form-group">
          <label class="form-label" for="lbl-order-select">Order</label>
          <select id="lbl-order-select" class="form-control">
            ${orders.map((o) => {
              const cnt = PLS.store.getPackagesByOrder(o.id).length;
              return `<option value="${o.id}" ${o.id === studio.orderId ? 'selected' : ''}>${escapeHtml(o.orderNumber)} — ${escapeHtml(o.recipientName)} (${cnt} ชิ้น) [${o.trackingStatus}]</option>`;
            }).join('')}
          </select>
        </div>
        ${singleUnbooked ? `
          <div class="alert alert-error text-xs flex flex-col gap-2">
            <div><strong>ออเดอร์นี้ยังไม่ได้จองเลข Tracking:</strong> กรุณาจองเลขก่อนพิมพ์ใบปะหน้า</div>
            <button type="button" class="btn btn-sm btn-primary" id="lbl-goto-book">ไปจองเลข Tracking →</button>
          </div>
        ` : ''}
        <div class="flex items-center justify-between">
          <span class="form-label">Packages (${studio.selectedPkgIds.size}/${singleAllPkgs.length})</span>
          <div class="inline-flex gap-2">
            <button type="button" class="btn btn-sm btn-ghost" id="lbl-sel-all">เลือกทั้งหมด</button>
            <button type="button" class="btn btn-sm btn-ghost" id="lbl-sel-none">ล้าง</button>
          </div>
        </div>
        <div class="flex flex-col gap-2">
          ${singleAllPkgs.map((p) => `
            <label class="check-item" style="cursor:pointer;">
              <span class="flex items-center gap-2">
                <input type="checkbox" data-pkg-check="${p.id}" ${studio.selectedPkgIds.has(p.id) ? 'checked' : ''} />
                <span class="font-semibold">${p.packageType === 'envelope' ? 'ซอง' : 'กล่อง'} #${p.packageNumber}</span>
              </span>
              <span class="font-mono text-xs text-muted">${escapeHtml(p.trackingNumber || 'รอจอง')}</span>
            </label>
          `).join('')}
        </div>
      `
      : `
        <div class="form-group">
          <label class="form-label" for="batch-pkg-type">กรองประเภทชิ้นงานให้ตรงม้วนกระดาษ</label>
          <select id="batch-pkg-type" class="form-control">
            <option value="all" ${studio.batchPkgType === 'all' ? 'selected' : ''}>ทุกประเภท (กล่อง + ซอง)</option>
            <option value="box" ${studio.batchPkgType === 'box' ? 'selected' : ''}>เฉพาะกล่องพัสดุ (Box)</option>
            <option value="envelope" ${studio.batchPkgType === 'envelope' ? 'selected' : ''}>เฉพาะซองจดหมาย (Envelope)</option>
          </select>
        </div>
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="form-label">ออเดอร์ที่จองแล้ว (${studio.batchOrderIds.size}/${bookedOrders.length})</span>
          <div class="inline-flex gap-1">
            <button type="button" class="btn btn-sm btn-ghost" id="batch-sel-pending">เฉพาะรอพิมพ์</button>
            <button type="button" class="btn btn-sm btn-ghost" id="batch-sel-all">ทั้งหมด</button>
            <button type="button" class="btn btn-sm btn-ghost" id="batch-sel-none">ล้าง</button>
          </div>
        </div>
        <div class="flex flex-col gap-2" style="max-height:210px;overflow-y:auto;">
          ${bookedOrders.map((o) => {
            const cnt = PLS.store.getPackagesByOrder(o.id).length;
            return `
              <label class="check-item" style="cursor:pointer;">
                <span class="flex items-center gap-2">
                  <input type="checkbox" data-batch-order="${o.id}" ${studio.batchOrderIds.has(o.id) ? 'checked' : ''} />
                  <span class="font-mono text-xs font-semibold">${escapeHtml(o.orderNumber)}</span>
                </span>
                <span class="text-xs text-muted">${cnt} ชิ้น • ${o.labelStatus === 'pending' ? 'รอพิมพ์' : 'พิมพ์แล้ว'}</span>
              </label>
            `;
          }).join('')}
        </div>
      `;

    container.innerHTML = `
      <div class="studio-layout">
        <div class="flex flex-col gap-4">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">1. เลือกออเดอร์และชิ้นงาน</h2>
              <div class="inline-flex gap-1">
                <button type="button" class="btn btn-sm ${studio.mode === 'single' ? 'btn-primary' : 'btn-secondary'}" data-mode="single">เดี่ยว</button>
                <button type="button" class="btn btn-sm ${studio.mode === 'batch' ? 'btn-primary' : 'btn-secondary'}" data-mode="batch">Batch</button>
              </div>
            </div>
            <div class="card-body flex flex-col gap-3">${orderSelectionHtml}</div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">2. Template & ขนาดกระดาษ</h2>
              <button type="button" class="btn btn-sm btn-secondary" id="lbl-add-tpl-btn">+ เพิ่มขนาดเอง</button>
            </div>
            <div class="card-body flex flex-col gap-2">
              ${templates.map((t) => `
                <div class="check-item" style="align-items:flex-start;">
                  <label class="flex items-start gap-2 flex-1" style="cursor:pointer;">
                    <input type="radio" name="lbl-template" value="${t.id}" ${studio.templateId === t.id ? 'checked' : ''} style="margin-top:3px;" />
                    <span>
                      <div class="font-semibold flex items-center gap-2 flex-wrap">
                        <span>${escapeHtml(t.name)}</span>
                        <span class="badge badge-neutral font-mono" style="font-size:10px;">${t.widthMm}×${t.heightMm} mm</span>
                      </div>
                      <div class="text-xs text-muted">${escapeHtml(t.description)}</div>
                    </span>
                  </label>
                  ${!t.isSystem ? `<button type="button" class="btn btn-sm btn-ghost text-error" data-del-tpl="${t.id}" title="ลบ">✕</button>` : ''}
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">3. ปรับแต่งใบปะหน้า</h2>
              ${!isMinimal ? badgeHtml('เฉพาะ Custom', 'badge-neutral') : ''}
            </div>
            <div class="card-body flex flex-col gap-3 ${!isMinimal ? 'text-muted' : ''}">
              <div class="form-group">
                <label class="form-label">Layout</label>
                <select id="opt-layout" class="form-control" ${!isMinimal ? 'disabled' : ''}>
                  <option value="standard" ${studio.options.layoutVariant === 'standard' ? 'selected' : ''}>Standard (สมดุล)</option>
                  <option value="compact" ${studio.options.layoutVariant === 'compact' ? 'selected' : ''}>Compact (ขอบชิด)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">ขนาดตัวอักษร (<span id="val-font">${studio.options.fontSize}</span> pt)</label>
                <input id="opt-font" type="range" min="8" max="12" step="0.5" value="${studio.options.fontSize}" ${!isMinimal ? 'disabled' : ''} />
              </div>
              <div class="form-group">
                <label class="form-label">ขนาด Barcode (<span id="val-barcode">${studio.options.barcodeHeight}</span> mm)</label>
                <input id="opt-barcode" type="range" min="10" max="28" step="1" value="${studio.options.barcodeHeight}" ${!isMinimal ? 'disabled' : ''} />
              </div>
              <div class="form-group">
                <label class="form-label">ขนาดโลโก้ (<span id="val-logo">${studio.options.logoSize}</span> mm)</label>
                <input id="opt-logo-size" type="range" min="8" max="18" step="1" value="${studio.options.logoSize}" ${!isMinimal ? 'disabled' : ''} />
              </div>
              <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                <input type="checkbox" id="opt-show-logo" ${studio.options.showLogo ? 'checked' : ''} ${!isMinimal ? 'disabled' : ''} />
                <span>แสดงโลโก้ร้าน</span>
              </label>
              <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                <input type="checkbox" id="opt-show-order" ${studio.options.showOrderNumber ? 'checked' : ''} ${!isMinimal ? 'disabled' : ''} />
                <span>แสดง Order Number</span>
              </label>
              <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                <input type="checkbox" id="opt-show-pkg" ${studio.options.showPackageNumber ? 'checked' : ''} ${!isMinimal ? 'disabled' : ''} />
                <span>แสดง Package Number (กล่อง/ซอง X/Y)</span>
              </label>
              <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                <input type="checkbox" id="opt-show-fragile" ${studio.options.showFragile ? 'checked' : ''} ${!isMinimal ? 'disabled' : ''} />
                <span>แสดงป้าย FRAGILE / ระวังแตก (ตามออเดอร์)</span>
              </label>
              <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                <input type="checkbox" id="opt-mask-phone" ${studio.options.maskSenderPhone ? 'checked' : ''} ${!isMinimal ? 'disabled' : ''} />
                <span>ซ่อนเบอร์โทรผู้ส่งบางส่วน (Privacy)</span>
              </label>
              <div class="form-group">
                <label class="form-label">ข้อความผู้ส่งกำหนดเอง (พรีวิวสดทันที)</label>
                <textarea id="opt-sender-override" class="form-control" rows="2" placeholder="เว้นว่างเพื่อใช้ค่าจาก Snapshot / Sender Profile..." ${!isMinimal ? 'disabled' : ''}>${escapeHtml(studio.options.senderOverrideText)}</textarea>
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <div class="text-sm font-semibold">Live Preview — ขนาดจริง ${activeTpl.widthMm} × ${activeTpl.heightMm} mm</div>
              <div class="text-xs text-muted">คำแนะนำ: กด <strong>Print Vector</strong> แล้วเลือก Save as PDF จะได้บาร์โค้ด Vector คมชัดสูงสุด</div>
            </div>
            <div class="inline-flex gap-2">
              <button type="button" class="btn btn-sm ${studio.zoom === '80' ? 'btn-primary' : 'btn-secondary'}" data-zoom="80">80%</button>
              <button type="button" class="btn btn-sm ${studio.zoom === '100' ? 'btn-primary' : 'btn-secondary'}" data-zoom="100">100% (ขนาดจริง)</button>
            </div>
          </div>

          <div id="lbl-warnings-wrap"></div>
          <div class="preview-stage ${studio.zoom === '80' ? 'zoom-80' : ''}" id="lbl-preview-stage"></div>
        </div>
      </div>
    `;

    updatePreviewOnly();

    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.mode = btn.dataset.mode;
        if (studio.mode === 'batch' && studio.batchOrderIds.size === 0) {
          bookedOrders.filter((o) => o.labelStatus === 'pending').forEach((o) => studio.batchOrderIds.add(o.id));
        }
        render(container, ctx);
      });
    });

    if (studio.mode === 'single') {
      document.getElementById('lbl-order-select').addEventListener('change', (e) => {
        studio.orderId = e.target.value;
        studio.initializedOrderId = null;
        render(container, ctx);
      });
      const goBookBtn = document.getElementById('lbl-goto-book');
      if (goBookBtn) goBookBtn.addEventListener('click', () => ctx.navigate('booking', { orderId: studio.orderId }));
      document.getElementById('lbl-sel-all').addEventListener('click', () => {
        studio.selectedPkgIds = new Set(singleAllPkgs.map((p) => p.id));
        render(container, ctx);
      });
      document.getElementById('lbl-sel-none').addEventListener('click', () => {
        studio.selectedPkgIds = new Set();
        render(container, ctx);
      });
      container.querySelectorAll('[data-pkg-check]').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          if (e.target.checked) studio.selectedPkgIds.add(chk.dataset.pkgCheck);
          else studio.selectedPkgIds.delete(chk.dataset.pkgCheck);
          render(container, ctx);
        });
      });
    } else {
      document.getElementById('batch-pkg-type').addEventListener('change', (e) => {
        studio.batchPkgType = e.target.value;
        if (studio.batchPkgType === 'envelope' && studio.templateId === 'custom-minimal') {
          studio.templateId = 'envelope-compact';
        } else if (studio.batchPkgType === 'box' && studio.templateId === 'envelope-compact') {
          studio.templateId = 'custom-minimal';
        }
        render(container, ctx);
      });
      document.getElementById('batch-sel-pending').addEventListener('click', () => {
        studio.batchOrderIds = new Set(bookedOrders.filter((o) => o.labelStatus === 'pending').map((o) => o.id));
        render(container, ctx);
      });
      document.getElementById('batch-sel-all').addEventListener('click', () => {
        studio.batchOrderIds = new Set(bookedOrders.map((o) => o.id));
        render(container, ctx);
      });
      document.getElementById('batch-sel-none').addEventListener('click', () => {
        studio.batchOrderIds = new Set();
        render(container, ctx);
      });
      container.querySelectorAll('[data-batch-order]').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          if (e.target.checked) studio.batchOrderIds.add(chk.dataset.batchOrder);
          else studio.batchOrderIds.delete(chk.dataset.batchOrder);
          render(container, ctx);
        });
      });
    }

    document.getElementById('lbl-add-tpl-btn').addEventListener('click', () => {
      openCustomTemplateModal(ctx, () => render(container, ctx));
    });
    container.querySelectorAll('[data-del-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delTpl;
        const tpl = PLS.store.getTemplateById(id);
        ctx.confirmModal({
          title: 'ลบ Template นี้?',
          message: `ต้องการลบ Template "${tpl ? tpl.name : id}" ใช่หรือไม่?`,
          confirmText: 'ลบ Template',
          danger: true,
          onConfirm: () => {
            PLS.store.deleteLabelTemplate(id);
            if (studio.templateId === id) studio.templateId = 'custom-minimal';
            showToast('ลบ Template แล้ว', 'pending');
            render(container, ctx);
          }
        });
      });
    });

    container.querySelectorAll('input[name="lbl-template"]').forEach((rad) => {
      rad.addEventListener('change', (e) => {
        studio.templateId = e.target.value;
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studio.zoom = btn.dataset.zoom;
        render(container, ctx);
      });
    });

    if (isMinimal) {
      document.getElementById('opt-layout').addEventListener('change', (e) => { studio.options.layoutVariant = e.target.value; updatePreviewOnly(); });
      document.getElementById('opt-font').addEventListener('input', (e) => {
        studio.options.fontSize = Number(e.target.value);
        document.getElementById('val-font').textContent = e.target.value;
        updatePreviewOnly();
      });
      document.getElementById('opt-barcode').addEventListener('input', (e) => {
        studio.options.barcodeHeight = Number(e.target.value);
        document.getElementById('val-barcode').textContent = e.target.value;
        updatePreviewOnly();
      });
      document.getElementById('opt-logo-size').addEventListener('input', (e) => {
        studio.options.logoSize = Number(e.target.value);
        document.getElementById('val-logo').textContent = e.target.value;
        updatePreviewOnly();
      });
      document.getElementById('opt-show-logo').addEventListener('change', (e) => { studio.options.showLogo = e.target.checked; updatePreviewOnly(); });
      document.getElementById('opt-show-order').addEventListener('change', (e) => { studio.options.showOrderNumber = e.target.checked; updatePreviewOnly(); });
      document.getElementById('opt-show-pkg').addEventListener('change', (e) => { studio.options.showPackageNumber = e.target.checked; updatePreviewOnly(); });
      document.getElementById('opt-show-fragile').addEventListener('change', (e) => { studio.options.showFragile = e.target.checked; updatePreviewOnly(); });
      document.getElementById('opt-mask-phone').addEventListener('change', (e) => { studio.options.maskSenderPhone = e.target.checked; updatePreviewOnly(); });
      document.getElementById('opt-sender-override').addEventListener('input', (e) => {
        studio.options.senderOverrideText = e.target.value;
        updatePreviewOnly();
      });
    }

    document.getElementById('lbl-print-btn').addEventListener('click', () => triggerPrint(getQueueItems(), false, container, ctx));
    document.getElementById('lbl-reprint-btn').addEventListener('click', () => triggerPrint(getQueueItems(), true, container, ctx));
    document.getElementById('lbl-pdf-btn').addEventListener('click', () => triggerDownloadPdf(getQueueItems(), container, ctx));
  }

  PLS.views = PLS.views || {};
  PLS.views['label-studio'] = { render };
})(window.PLS = window.PLS || {});
