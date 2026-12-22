/* ==========================================================================
   View 2: Order Management (Search/Filter, Box/Envelope, Duplicate, Lock)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatDate, formatWeight, badgeHtml, showToast } = PLS.helpers;

  const listFilters = {
    search: '',
    source: 'all',
    trackingStatus: 'all'
  };

  let draftOrder = null;
  let draftPackages = [];
  let weightUnit = 'kg'; // 'kg' | 'g'

  function startCreate() {
    const defaultSender = PLS.store.getSenderById(null);
    draftOrder = {
      id: null,
      orderNumber: PLS.store.peekNextOrderNumber(),
      orderDate: new Date().toISOString().slice(0, 10),
      senderProfileId: defaultSender ? defaultSender.id : '',
      serviceCode: 'EMS',
      recipientName: '',
      recipientPhone: '',
      recipientAddress: '',
      subdistrict: '',
      district: '',
      province: '',
      postalCode: '',
      notes: '',
      source: 'manual',
      externalOrderId: '',
      fragile: false,
      trackingStatus: 'pending'
    };
    draftPackages = [
      { id: null, packageType: 'box', weightKg: 1.0, widthCm: 20, lengthCm: 25, heightCm: 12, description: '', trackingNumber: '', status: 'pending' }
    ];
    weightUnit = 'kg';
  }

  function startEdit(orderId) {
    const existing = PLS.store.getOrderById(orderId);
    if (!existing) return startCreate();
    draftOrder = {
      ...existing,
      orderDate: (existing.orderDate || existing.createdAt || '').slice(0, 10),
      source: existing.source || 'manual',
      fragile: Boolean(existing.fragile)
    };
    draftPackages = PLS.store.getPackagesByOrder(orderId).map((p) => ({
      ...p,
      packageType: p.packageType || 'box'
    }));
    if (draftPackages.length === 0) {
      draftPackages.push({ id: null, packageType: 'box', weightKg: 1.0, widthCm: 20, lengthCm: 25, heightCm: 12, description: '', trackingNumber: '', status: 'pending' });
    }
    weightUnit = 'kg';
  }

  function updateOrderTable(container, ctx) {
    const orders = PLS.store.getOrders();
    const filtered = orders.filter((o) => {
      const src = o.source || 'manual';
      if (listFilters.source !== 'all' && src !== listFilters.source) return false;
      if (listFilters.trackingStatus !== 'all' && o.trackingStatus !== listFilters.trackingStatus) return false;
      if (listFilters.search.trim()) {
        const q = listFilters.search.trim().toLowerCase();
        const hit =
          o.orderNumber.toLowerCase().includes(q) ||
          o.recipientName.toLowerCase().includes(q) ||
          o.recipientPhone.toLowerCase().includes(q) ||
          o.province.toLowerCase().includes(q) ||
          (o.externalOrderId || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const sub = document.getElementById('ord-list-subtitle');
    if (sub) sub.textContent = `แสดง ${filtered.length} จาก ${orders.length} ออเดอร์`;
    const tbody = document.getElementById('ord-tbody');
    if (!tbody) return;

    tbody.innerHTML = filtered.length
      ? filtered.map((o) => {
          const pkgs = PLS.store.getPackagesByOrder(o.id);
          const totalWt = pkgs.reduce((s, p) => s + Number(p.weightKg || 0), 0);
          const envCount = pkgs.filter((p) => p.packageType === 'envelope').length;
          const boxCount = pkgs.length - envCount;
          const itemDesc = [boxCount ? `${boxCount} กล่อง` : '', envCount ? `${envCount} ซอง` : ''].filter(Boolean).join(' • ');
          const tMeta = PLS.config.trackingStatuses[o.trackingStatus] || PLS.config.trackingStatuses.pending;
          const srcBadge = o.source === 'pos-api'
            ? badgeHtml('POS API', 'badge-navy')
            : badgeHtml('Manual', 'badge-neutral');
          return `
            <tr>
              <td>
                <div class="font-semibold font-mono">${escapeHtml(o.orderNumber)}</div>
                <div class="text-xs text-muted">${formatDate(o.orderDate || o.createdAt)}${o.externalOrderId ? ` • ${escapeHtml(o.externalOrderId)}` : ''}</div>
              </td>
              <td>${srcBadge}</td>
              <td>
                <div class="font-medium">${escapeHtml(o.recipientName)} ${o.fragile ? '<span class="badge badge-error" style="font-size:10px;padding:1px 6px;">ระวังแตก</span>' : ''}</div>
                <div class="text-xs text-muted">${escapeHtml(o.recipientPhone)} • ${escapeHtml(o.province)} ${escapeHtml(o.postalCode)}</div>
              </td>
              <td>
                <span class="font-semibold">${itemDesc || '0 ชิ้น'}</span>
                <div class="text-xs text-muted">รวม ${formatWeight(totalWt)} kg</div>
              </td>
              <td>${badgeHtml(tMeta.label, tMeta.badge)}</td>
              <td class="text-right">
                <div class="inline-flex gap-1">
                  <button type="button" class="btn btn-sm btn-secondary" data-edit="${o.id}">แก้ไข</button>
                  ${o.trackingStatus !== 'booked'
                    ? `<button type="button" class="btn btn-sm btn-primary" data-book="${o.id}">จองเลข</button>`
                    : `<button type="button" class="btn btn-sm btn-secondary" data-label="${o.id}">ใบปะหน้า</button>`}
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-title">ไม่พบออเดอร์ที่ตรงกับเงื่อนไข</div></div></td></tr>`;

    tbody.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        startEdit(b.dataset.edit);
        renderForm(container, ctx);
      });
    });
    tbody.querySelectorAll('[data-book]').forEach((b) => {
      b.addEventListener('click', () => ctx.navigate('booking', { orderId: b.dataset.book }));
    });
    tbody.querySelectorAll('[data-label]').forEach((b) => {
      b.addEventListener('click', () => ctx.navigate('label-studio', { orderId: b.dataset.label }));
    });
  }

  function renderList(container, ctx) {
    ctx.setTopbarActions(`
      <button type="button" class="btn btn-primary" id="ord-create-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
        เพิ่มออเดอร์ใหม่
      </button>
    `);

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">รายการออเดอร์ทั้งหมด</h2>
            <p class="card-subtitle" id="ord-list-subtitle"></p>
          </div>
          <div class="toolbar">
            <input type="search" class="form-control search-input" id="ord-search" placeholder="ค้นหา Order, เลขบิล POS, ผู้รับ, เบอร์โทร..." value="${escapeHtml(listFilters.search)}" />
            <select class="form-control filter-select" id="ord-filter-source">
              <option value="all" ${listFilters.source === 'all' ? 'selected' : ''}>ทุกแหล่งที่มา</option>
              <option value="manual" ${listFilters.source === 'manual' ? 'selected' : ''}>Manual (คีย์มือ)</option>
              <option value="pos-api" ${listFilters.source === 'pos-api' ? 'selected' : ''}>POS API</option>
            </select>
            <select class="form-control filter-select" id="ord-filter-status">
              <option value="all" ${listFilters.trackingStatus === 'all' ? 'selected' : ''}>ทุกสถานะจอง</option>
              <option value="pending" ${listFilters.trackingStatus === 'pending' ? 'selected' : ''}>รอดำเนินการ</option>
              <option value="booked" ${listFilters.trackingStatus === 'booked' ? 'selected' : ''}>จองสำเร็จ (Demo)</option>
              <option value="failed" ${listFilters.trackingStatus === 'failed' ? 'selected' : ''}>จองไม่สำเร็จ</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>ที่มา</th>
                <th>ผู้รับ (Recipient)</th>
                <th>รายการพัสดุ / น้ำหนักรวม</th>
                <th>สถานะ Tracking</th>
                <th class="text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody id="ord-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    updateOrderTable(container, ctx);

    document.getElementById('ord-create-btn').addEventListener('click', () => {
      startCreate();
      renderForm(container, ctx);
    });
    document.getElementById('ord-search').addEventListener('input', (e) => {
      listFilters.search = e.target.value;
      updateOrderTable(container, ctx);
    });
    document.getElementById('ord-filter-source').addEventListener('change', (e) => {
      listFilters.source = e.target.value;
      updateOrderTable(container, ctx);
    });
    document.getElementById('ord-filter-status').addEventListener('change', (e) => {
      listFilters.trackingStatus = e.target.value;
      updateOrderTable(container, ctx);
    });
  }

  function syncDraftFromDom() {
    const getVal = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : '';
    };
    if (!draftOrder) return;
    const isLocked = Boolean(draftOrder.id && draftOrder.trackingStatus === 'booked');
    draftOrder.notes = getVal('f-notes').trim();
    const fragEl = document.getElementById('f-fragile');
    draftOrder.fragile = Boolean(fragEl && fragEl.checked);

    if (isLocked) {
      document.querySelectorAll('[data-pkg-idx]').forEach((card) => {
        const i = Number(card.dataset.pkgIdx);
        if (!draftPackages[i]) return;
        draftPackages[i].description = card.querySelector('[data-field="description"]').value.trim();
      });
      return;
    }

    draftOrder.orderNumber = getVal('f-orderNumber').trim();
    draftOrder.orderDate = getVal('f-orderDate');
    draftOrder.senderProfileId = getVal('f-senderProfileId');
    draftOrder.serviceCode = getVal('f-serviceCode');
    draftOrder.recipientName = getVal('f-recipientName').trim();
    draftOrder.recipientPhone = getVal('f-recipientPhone').trim();
    draftOrder.recipientAddress = getVal('f-recipientAddress').trim();
    draftOrder.subdistrict = getVal('f-subdistrict').trim();
    draftOrder.district = getVal('f-district').trim();
    draftOrder.province = getVal('f-province').trim();
    draftOrder.postalCode = getVal('f-postalCode').trim();

    document.querySelectorAll('[data-pkg-idx]').forEach((card) => {
      const i = Number(card.dataset.pkgIdx);
      if (!draftPackages[i]) return;
      const typeEl = card.querySelector('[data-field="packageType"]');
      if (typeEl) draftPackages[i].packageType = typeEl.value;
      const rawWt = Number(card.querySelector('[data-field="weight"]').value) || 0;
      draftPackages[i].weightKg = weightUnit === 'g' ? Number((rawWt / 1000).toFixed(4)) : rawWt;
      draftPackages[i].widthCm = Number(card.querySelector('[data-field="widthCm"]').value) || 0;
      draftPackages[i].lengthCm = Number(card.querySelector('[data-field="lengthCm"]').value) || 0;
      draftPackages[i].heightCm = Number(card.querySelector('[data-field="heightCm"]').value) || 0;
      draftPackages[i].description = card.querySelector('[data-field="description"]').value.trim();
    });
  }

  function renderForm(container, ctx) {
    const senders = PLS.store.getState().senderProfiles;
    const services = PLS.store.getState().services;
    const totalWeight = draftPackages.reduce((s, p) => s + Number(p.weightKg || 0), 0);
    const isLocked = draftOrder.id && draftOrder.trackingStatus === 'booked';

    ctx.setTopbarActions(`
      <button type="button" class="btn btn-secondary" id="ord-back-btn">← กลับหน้ารายการ</button>
    `);

    const pkgCardsHtml = draftPackages.map((p, idx) => {
      const pMeta = PLS.config.packageStatuses[p.status] || PLS.config.packageStatuses.pending;
      const displayWt = weightUnit === 'g' ? Math.round(Number(p.weightKg || 0) * 1000) : p.weightKg;
      const isEnv = p.packageType === 'envelope';
      return `
        <div class="pkg-card" data-pkg-idx="${idx}">
          <div class="pkg-card-head flex-wrap gap-2">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-bold">${isEnv ? 'ซองจดหมาย' : 'กล่องพัสดุ'} #${idx + 1}</span>
              ${badgeHtml(pMeta.label, pMeta.badge)}
              ${p.trackingNumber ? `<span class="font-mono text-xs font-semibold">${escapeHtml(p.trackingNumber)}</span>` : ''}
            </div>
            <div class="inline-flex gap-1">
              <button type="button" class="btn btn-sm btn-secondary" data-pkg-dup="${idx}" ${isLocked ? 'disabled' : ''}>คัดลอก</button>
              <button type="button" class="btn btn-sm btn-danger-outline" data-pkg-remove="${idx}" ${isLocked || draftPackages.length <= 1 ? 'disabled' : ''}>ลบ</button>
            </div>
          </div>

          <div class="form-grid mb-2">
            <div class="form-group">
              <label class="form-label">ประเภทชิ้นงาน</label>
              <select class="form-control" data-field="packageType" ${isLocked ? 'disabled' : ''}>
                <option value="box" ${!isEnv ? 'selected' : ''}>กล่องพัสดุ (Box)</option>
                <option value="envelope" ${isEnv ? 'selected' : ''}>ซองจดหมาย / เอกสาร (Envelope)</option>
              </select>
            </div>
            ${isEnv ? `
              <div class="form-group">
                <label class="form-label">ขนาดซองมาตรฐาน (Preset)</label>
                <select class="form-control" data-env-preset="${idx}" ${isLocked ? 'disabled' : ''}>
                  <option value="">เลือกขนาดซองด่วน...</option>
                  <option value="22x11x1">ซองยาว DL (22 × 11 × 1 cm)</option>
                  <option value="23x16x1">ซองครึ่ง A4 / C5 (23 × 16 × 1 cm)</option>
                  <option value="32x23x1">ซอง A4 / C4 (32 × 23 × 1 cm)</option>
                </select>
              </div>
            ` : `<div></div>`}
          </div>

          <div class="form-grid-4">
            <div class="form-group">
              <label class="form-label">น้ำหนัก (${weightUnit === 'g' ? 'กรัม g' : 'kg'}) <span class="req">*</span></label>
              <input type="number" step="${weightUnit === 'g' ? '1' : '0.01'}" min="${weightUnit === 'g' ? '1' : '0.01'}" class="form-control" data-field="weight" value="${displayWt}" ${isLocked ? 'disabled' : ''} />
            </div>
            <div class="form-group">
              <label class="form-label">กว้าง (cm) <span class="req">*</span></label>
              <input type="number" step="0.5" min="1" class="form-control" data-field="widthCm" value="${p.widthCm}" ${isLocked ? 'disabled' : ''} />
            </div>
            <div class="form-group">
              <label class="form-label">ยาว (cm) <span class="req">*</span></label>
              <input type="number" step="0.5" min="1" class="form-control" data-field="lengthCm" value="${p.lengthCm}" ${isLocked ? 'disabled' : ''} />
            </div>
            <div class="form-group">
              <label class="form-label">สูง/หนา (cm) <span class="req">*</span></label>
              <input type="number" step="0.5" min="0.1" class="form-control" data-field="heightCm" value="${p.heightCm}" ${isLocked ? 'disabled' : ''} />
            </div>
          </div>
          <div class="form-group mt-2">
            <label class="form-label">รายละเอียดสินค้า / เอกสาร (Optional)</label>
            <input type="text" class="form-control" data-field="description" placeholder="เช่น กล่องที่ 1 - อุปกรณ์สำนักงาน หรือ ซองเอกสารสัญญา" value="${escapeHtml(p.description)}" />
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <form id="order-form" class="flex flex-col gap-6" novalidate>
        ${isLocked ? `
          <div class="alert alert-warning flex items-center justify-between flex-wrap gap-3">
            <div>
              <strong>ออเดอร์นี้จองเลข Tracking แล้ว (Locked):</strong>
              ข้อมูลผู้ส่ง ผู้รับ บริการ และจำนวน/ขนาดพัสดุถูกล็อกไว้ให้ตรงกับข้อมูลที่จอง (แก้ไขได้เฉพาะหมายเหตุและป้ายระวังแตก)
            </div>
            <button type="button" class="btn btn-sm btn-secondary" id="ord-unlock-btn">รีเซ็ตการจองเพื่อแก้ไข/ลบ</button>
          </div>
        ` : ''}

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${draftOrder.id ? `แก้ไขออเดอร์ ${escapeHtml(draftOrder.orderNumber)}` : 'สร้างออเดอร์ใหม่'}</h2>
              <p class="card-subtitle">กรอกข้อมูลผู้รับและเลือกโปรไฟล์ผู้ส่ง</p>
            </div>
            <div class="inline-flex gap-2">
              ${draftOrder.source === 'pos-api' ? badgeHtml('POS API', 'badge-navy') : badgeHtml('Manual', 'badge-neutral')}
              ${draftOrder.id ? `<span class="badge badge-neutral font-mono">${escapeHtml(draftOrder.id)}</span>` : ''}
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid-3 mb-4">
              <div class="form-group">
                <label class="form-label" for="f-orderNumber">Order Number <span class="req">*</span></label>
                <input id="f-orderNumber" class="form-control font-mono" value="${escapeHtml(draftOrder.orderNumber)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-orderDate">Order Date</label>
                <input id="f-orderDate" type="date" class="form-control" value="${escapeHtml(draftOrder.orderDate)}" ${isLocked ? 'disabled' : ''} />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-serviceCode">บริการเริ่มต้น (Service)</label>
                <select id="f-serviceCode" class="form-control" ${isLocked ? 'disabled' : ''}>
                  ${services.map((s) => `<option value="${s.code}" ${draftOrder.serviceCode === s.code ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.nameTh)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-grid mb-4">
              <div class="form-group">
                <label class="form-label" for="f-senderProfileId">Sender Profile</label>
                <select id="f-senderProfileId" class="form-control" ${isLocked ? 'disabled' : ''}>
                  ${senders.map((s) => `<option value="${s.id}" ${draftOrder.senderProfileId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}${s.isDefault ? ' (Default)' : ''}</option>`).join('')}
                </select>
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <label class="flex items-center gap-2 text-sm" style="cursor:pointer; height:38px;">
                  <input type="checkbox" id="f-fragile" ${draftOrder.fragile ? 'checked' : ''} />
                  <span><strong>ระวังแตก (FRAGILE)</strong> — แสดงป้ายเตือนบนใบปะหน้าอัตโนมัติ</span>
                </label>
              </div>
            </div>

            <hr class="divider" />
            <h3 class="font-bold mb-3">ข้อมูลผู้รับ (Recipient Information)</h3>

            <div class="form-grid mb-4">
              <div class="form-group">
                <label class="form-label" for="f-recipientName">ชื่อผู้รับ <span class="req">*</span></label>
                <input id="f-recipientName" class="form-control" placeholder="เช่น สมชาย ใจดี" value="${escapeHtml(draftOrder.recipientName)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-recipientPhone">เบอร์โทรศัพท์ผู้รับ <span class="req">*</span></label>
                <input id="f-recipientPhone" class="form-control" placeholder="เช่น 081-234-5678" value="${escapeHtml(draftOrder.recipientPhone)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group col-span-2">
                <label class="form-label" for="f-recipientAddress">ที่อยู่ <span class="req">*</span></label>
                <input id="f-recipientAddress" class="form-control" placeholder="บ้านเลขที่ หมู่ ซอย ถนน" value="${escapeHtml(draftOrder.recipientAddress)}" ${isLocked ? 'disabled' : ''} required />
              </div>
            </div>

            <div class="form-grid-4 mb-4">
              <div class="form-group">
                <label class="form-label" for="f-subdistrict">แขวง/ตำบล <span class="req">*</span></label>
                <input id="f-subdistrict" class="form-control" value="${escapeHtml(draftOrder.subdistrict)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-district">เขต/อำเภอ <span class="req">*</span></label>
                <input id="f-district" class="form-control" value="${escapeHtml(draftOrder.district)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-province">จังหวัด <span class="req">*</span></label>
                <input id="f-province" class="form-control" value="${escapeHtml(draftOrder.province)}" ${isLocked ? 'disabled' : ''} required />
              </div>
              <div class="form-group">
                <label class="form-label" for="f-postalCode">รหัสไปรษณีย์ <span class="req">*</span></label>
                <input id="f-postalCode" class="form-control font-mono" maxlength="5" placeholder="10110" value="${escapeHtml(draftOrder.postalCode)}" ${isLocked ? 'disabled' : ''} required />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="f-notes">หมายเหตุ (Notes)</label>
              <textarea id="f-notes" class="form-control" placeholder="หมายเหตุเพิ่มเติมสำหรับการจัดส่ง...">${escapeHtml(draftOrder.notes)}</textarea>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">การจัดการพัสดุ / ซองจดหมาย — ทั้งหมด <span id="pkg-count-live">${draftPackages.length}</span> ชิ้น</h2>
              <p class="card-subtitle">น้ำหนักรวม: <strong id="pkg-weight-live">${formatWeight(totalWeight)}</strong> kg</p>
            </div>
            <div class="inline-flex gap-2 flex-wrap">
              <select id="wt-unit-select" class="form-control" style="width:auto;height:34px;">
                <option value="kg" ${weightUnit === 'kg' ? 'selected' : ''}>หน่วย: kg</option>
                <option value="g" ${weightUnit === 'g' ? 'selected' : ''}>หน่วย: กรัม (g)</option>
              </select>
              <button type="button" class="btn btn-secondary" id="add-pkg-btn" ${isLocked ? 'disabled' : ''}>+ เพิ่มชิ้นงาน</button>
            </div>
          </div>
          <div class="card-body flex flex-col gap-3">
            ${pkgCardsHtml}
          </div>
        </div>

        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-2">
            ${draftOrder.id ? `<button type="button" class="btn btn-danger-outline" id="ord-delete-btn" ${isLocked ? 'disabled title="ต้องรีเซ็ตการจองก่อนลบออเดอร์"' : ''}>ลบออเดอร์</button>` : ''}
            ${isLocked ? `<span class="text-xs text-muted">ห้ามลบออเดอร์ที่จองเลขแล้ว</span>` : ''}
          </div>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="btn btn-secondary" id="ord-cancel-btn">ยกเลิก</button>
            <button type="submit" class="btn ${isLocked ? 'btn-primary' : 'btn-secondary'} btn-lg" data-submit-mode="save">บันทึกออเดอร์</button>
            ${!isLocked ? `<button type="button" class="btn btn-primary btn-lg" id="ord-save-book-btn">บันทึกและจองเลขทันที →</button>` : ''}
          </div>
        </div>
      </form>
    `;

    const backToList = () => renderList(container, ctx);

    document.getElementById('ord-back-btn').addEventListener('click', backToList);
    document.getElementById('ord-cancel-btn').addEventListener('click', backToList);

    const unlockBtn = document.getElementById('ord-unlock-btn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        ctx.confirmModal({
          title: 'รีเซ็ตสถานะการจองเลข Tracking?',
          message: `ออเดอร์ ${draftOrder.orderNumber} จะถูกปลดล็อกและล้างเลข Tracking ตัวอย่างเดิม เพื่อให้แก้ไขจำนวนกล่องและจองเลขใหม่ได้`,
          confirmText: 'ยืนยันรีเซ็ต',
          danger: true,
          onConfirm: () => {
            PLS.store.resetOrderBooking(draftOrder.id);
            startEdit(draftOrder.id);
            showToast('รีเซ็ตสถานะการจองแล้ว สามารถแก้ไขกล่องได้', 'pending');
            renderForm(container, ctx);
          }
        });
      });
    }

    document.getElementById('wt-unit-select').addEventListener('change', (e) => {
      syncDraftFromDom();
      weightUnit = e.target.value;
      renderForm(container, ctx);
    });

    document.getElementById('add-pkg-btn').addEventListener('click', () => {
      syncDraftFromDom();
      draftPackages.push({
        id: null, packageType: 'box', weightKg: 1.0, widthCm: 20, lengthCm: 25, heightCm: 12,
        description: '', trackingNumber: '', status: 'pending'
      });
      renderForm(container, ctx);
    });

    container.querySelectorAll('[data-field="packageType"]').forEach((sel) => {
      sel.addEventListener('change', () => {
        syncDraftFromDom();
        renderForm(container, ctx);
      });
    });

    container.querySelectorAll('[data-env-preset]').forEach((sel) => {
      sel.addEventListener('change', () => {
        if (!sel.value) return;
        syncDraftFromDom();
        const idx = Number(sel.dataset.envPreset);
        const [l, w, h] = sel.value.split('x').map(Number);
        if (draftPackages[idx]) {
          draftPackages[idx].lengthCm = l;
          draftPackages[idx].widthCm = w;
          draftPackages[idx].heightCm = h;
          if (draftPackages[idx].weightKg > 0.5) draftPackages[idx].weightKg = 0.08;
        }
        renderForm(container, ctx);
      });
    });

    container.querySelectorAll('[data-pkg-dup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        const idx = Number(btn.dataset.pkgDup);
        const src = draftPackages[idx];
        if (!src) return;
        draftPackages.splice(idx + 1, 0, {
          ...src,
          id: null,
          trackingNumber: '',
          status: 'pending'
        });
        showToast(`คัดลอกชิ้นงาน #${idx + 1} แล้ว`, 'success');
        renderForm(container, ctx);
      });
    });

    container.querySelectorAll('[data-pkg-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        draftPackages.splice(Number(btn.dataset.pkgRemove), 1);
        renderForm(container, ctx);
      });
    });

    container.querySelectorAll('[data-field="weight"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        let sumKg = 0;
        container.querySelectorAll('[data-field="weight"]').forEach((el) => {
          const val = Number(el.value) || 0;
          sumKg += weightUnit === 'g' ? val / 1000 : val;
        });
        const live = document.getElementById('pkg-weight-live');
        if (live) live.textContent = formatWeight(sumKg);
      });
    });

    const delBtn = document.getElementById('ord-delete-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        ctx.confirmModal({
          title: 'ยืนยันการลบออเดอร์',
          message: `คุณต้องการลบออเดอร์ ${draftOrder.orderNumber} และพัสดุทั้งหมดในออเดอร์นี้ใช่หรือไม่?`,
          confirmText: 'ลบออเดอร์',
          danger: true,
          onConfirm: () => {
            const res = PLS.store.deleteOrder(draftOrder.id);
            if (!res || !res.ok) {
              showToast((res && res.reason) || 'ไม่สามารถลบออเดอร์ได้', 'error');
              return;
            }
            showToast(`ลบออเดอร์ ${draftOrder.orderNumber} แล้ว`, 'pending');
            backToList();
          }
        });
      });
    }

    const doSave = (goToBooking) => {
      syncDraftFromDom();
      if (!draftOrder.orderNumber) {
        showToast('กรุณาระบุ Order Number', 'error');
        return;
      }
      if (PLS.store.isOrderNumberTaken(draftOrder.orderNumber, draftOrder.id)) {
        showToast(`Order Number "${draftOrder.orderNumber}" ซ้ำกับออเดอร์ที่มีอยู่แล้ว`, 'error');
        return;
      }
      const rCheck = PLS.validators.validateRecipient(draftOrder);
      const svc = PLS.store.getServiceByCode(draftOrder.serviceCode);
      const pCheck = PLS.validators.validatePackages(draftPackages, goToBooking ? svc : null);
      if (!rCheck.valid || !pCheck.valid) {
        const firstErr = [...rCheck.checks, ...pCheck.checks].find((c) => !c.ok);
        showToast(firstErr ? `${firstErr.label}: ${firstErr.message}` : 'ข้อมูลไม่ครบถ้วน', 'error');
        return;
      }
      const saved = PLS.store.saveOrder(draftOrder, draftPackages);
      showToast(`บันทึกออเดอร์ ${saved.orderNumber} (${draftPackages.length} ชิ้น) สำเร็จ`, 'success');
      if (goToBooking) {
        ctx.navigate('booking', { orderId: saved.id });
      } else {
        backToList();
      }
    };

    document.getElementById('order-form').addEventListener('submit', (e) => {
      e.preventDefault();
      doSave(false);
    });

    const saveBookBtn = document.getElementById('ord-save-book-btn');
    if (saveBookBtn) {
      saveBookBtn.addEventListener('click', () => doSave(true));
    }
  }

  function render(container, ctx, params) {
    if (params && params.mode === 'create') {
      startCreate();
      return renderForm(container, ctx);
    }
    if (params && params.mode === 'edit' && params.orderId) {
      startEdit(params.orderId);
      return renderForm(container, ctx);
    }
    renderList(container, ctx);
  }

  PLS.views = PLS.views || {};
  PLS.views.orders = { render };
})(window.PLS = window.PLS || {});
