/* ==========================================================================
   View 4: Tracking History (Account Ref, Voided Status, Batch Handover Manifest)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatDateTime, formatWeight, badgeHtml, copyText, exportCsv, setDynamicPrintPageSize, showToast } = PLS.helpers;

  const filters = {
    search: '',
    status: 'all',
    service: 'all',
    sort: 'newest'
  };

  function statusBadgeForBooking(status) {
    if (status === 'booked') return badgeHtml('สำเร็จ (Demo)', 'badge-success');
    if (status === 'voided') return badgeHtml('ยกเลิกเลขแล้ว (Voided)', 'badge-neutral');
    return badgeHtml('ไม่สำเร็จ', 'badge-error');
  }

  function getBookings() {
    const state = PLS.store.getState();
    return state.trackingBookings.map((b) => {
      const assignments = state.trackingAssignments.filter((a) => a.bookingId === b.id);
      return { ...b, trackingNumbers: assignments.map((a) => a.trackingNumber) };
    });
  }

  function getFilteredBookings() {
    const bookings = getBookings();
    const filtered = bookings.filter((b) => {
      if (filters.status !== 'all' && b.status !== filters.status) return false;
      if (filters.service !== 'all' && b.serviceCode !== filters.service) return false;
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const hit =
          b.id.toLowerCase().includes(q) ||
          b.orderNumber.toLowerCase().includes(q) ||
          (b.carrierAccountId || '').toLowerCase().includes(q) ||
          b.trackingNumbers.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (filters.sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (filters.sort === 'order') return a.orderNumber.localeCompare(b.orderNumber);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return filtered;
  }

  function updateTable(ctx) {
    const filtered = getFilteredBookings();
    const titleEl = document.getElementById('hist-title');
    if (titleEl) titleEl.textContent = `ประวัติการจองทั้งหมด (${filtered.length})`;
    const tbody = document.getElementById('hist-tbody');
    if (!tbody) return;

    tbody.innerHTML = filtered.length
      ? filtered.map((b) => {
          const isVoided = b.status === 'voided';
          const firstTracking = b.trackingNumbers[0] || '';
          const trackingCell = b.trackingNumbers.length
            ? `<div class="flex items-center gap-2 flex-wrap">
                 <span class="font-mono text-xs font-semibold" style="${isVoided ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(firstTracking)}</span>
                 ${b.trackingNumbers.length > 1 ? `<span class="badge badge-neutral">+${b.trackingNumbers.length - 1}</span>` : ''}
               </div>`
            : `<span class="text-xs text-muted">-</span>`;

          return `
            <tr>
              <td class="font-mono text-xs font-semibold">${escapeHtml(b.id)}</td>
              <td class="font-mono font-semibold">${escapeHtml(b.orderNumber)}</td>
              <td class="font-mono text-xs text-secondary">${escapeHtml(b.carrierAccountId || '-')}</td>
              <td><span class="badge badge-neutral">${escapeHtml(b.serviceCode)}</span></td>
              <td>${b.packageCount} ชิ้น</td>
              <td>${trackingCell}</td>
              <td>${statusBadgeForBooking(b.status)}</td>
              <td class="text-xs text-secondary">${formatDateTime(b.createdAt)}</td>
              <td class="text-right">
                <div class="inline-flex gap-1">
                  ${firstTracking && !isVoided ? `<button type="button" class="btn btn-sm btn-ghost" data-copy="${escapeHtml(b.trackingNumbers.join(', '))}">คัดลอก</button>` : ''}
                  <button type="button" class="btn btn-sm btn-secondary" data-detail="${b.id}">ดูรายละเอียด</button>
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="9"><div class="empty-state"><div class="empty-state-title">ไม่พบประวัติการจอง</div></div></td></tr>`;

    tbody.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, 'คัดลอกหมายเลข Tracking (Demo) แล้ว'));
    });

    tbody.querySelectorAll('[data-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = getBookings().find((x) => x.id === btn.dataset.detail);
        if (!item) return;
        ctx.openModal({
          title: `รายละเอียดการจอง ${item.id}`,
          body: `
            <div class="flex flex-col gap-3 text-sm">
              <div class="form-grid">
                <div><strong>Order Number:</strong> <span class="font-mono">${escapeHtml(item.orderNumber)}</span></div>
                <div><strong>PostOne Account:</strong> <span class="font-mono">${escapeHtml(item.carrierAccountId || '-')}</span></div>
                <div><strong>Service:</strong> ${escapeHtml(item.serviceCode)}</div>
                <div><strong>จำนวนชิ้นงาน:</strong> ${item.packageCount} ชิ้น</div>
                <div><strong>สถานะ:</strong> ${statusBadgeForBooking(item.status)}</div>
                <div><strong>วันที่จอง:</strong> ${formatDateTime(item.createdAt)}</div>
              </div>
              <div>
                <strong>Tracking Numbers (Demo):</strong>
                <div class="mt-2 flex flex-col gap-1">
                  ${item.trackingNumbers.length
                    ? item.trackingNumbers.map((t) => `<div style="padding:6px 10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;"><span class="font-mono font-semibold" style="${item.status === 'voided' ? 'text-decoration:line-through;opacity:0.6;' : ''}">${escapeHtml(t)}</span></div>`).join('')
                    : '<span class="text-muted">ไม่มีหมายเลข Tracking</span>'}
                </div>
              </div>
              <div>
                <strong>Mock API Result:</strong>
                <pre class="code-block mt-1">${escapeHtml(JSON.stringify(item.apiResult, null, 2))}</pre>
              </div>
            </div>
          `,
          footer: `<button type="button" class="btn btn-primary" data-modal-close>ปิด</button>`
        });
      });
    });
  }

  function openManifestModal(ctx) {
    const services = PLS.store.getState().services;
    const accounts = PLS.store.getCarrierAccounts();
    let batchFilter = 'pending_handover'; // 'pending_handover' | 'handed_over' | 'all'
    let acctFilter = 'all';
    let svcFilter = 'all';

    function buildRows() {
      const bookedOrders = PLS.store.getOrders().filter((o) => {
        if (o.trackingStatus !== 'booked') return false;
        if (batchFilter === 'pending_handover' && o.handedOverAt) return false;
        if (batchFilter === 'handed_over' && !o.handedOverAt) return false;
        if (acctFilter !== 'all' && o.carrierAccountId !== acctFilter) return false;
        if (svcFilter !== 'all' && o.serviceCode !== svcFilter) return false;
        return true;
      });
      const rows = [];
      bookedOrders.forEach((o) => {
        PLS.store.getPackagesByOrder(o.id).forEach((p) => {
          rows.push({ order: o, pkg: p });
        });
      });
      return { bookedOrders, rows };
    }

    function renderModalBody() {
      const { bookedOrders, rows } = buildRows();
      const totalWt = rows.reduce((s, r) => s + Number(r.pkg.weightKg || 0), 0);
      const wrap = document.getElementById('mf-content');
      if (!wrap) return;
      wrap.innerHTML = `
        <div class="flex items-center justify-between flex-wrap gap-2 mb-3 text-sm">
          <div>รวม <strong>${bookedOrders.length}</strong> ออเดอร์ • <strong>${rows.length}</strong> ชิ้น • น้ำหนักรวม <strong>${formatWeight(totalWt)}</strong> kg</div>
        </div>
        <div class="table-wrap" style="max-height:300px;overflow-y:auto;border:1px solid #E2E8F0;border-radius:8px;">
          <table class="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Order</th>
                <th>Tracking (Demo)</th>
                <th>ผู้รับ</th>
                <th>บัญชี</th>
                <th>บริการ</th>
                <th>น้ำหนัก</th>
                <th>ส่งมอบ</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((r, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td class="font-mono text-xs">${escapeHtml(r.order.orderNumber)}</td>
                  <td class="font-mono text-xs font-semibold">${escapeHtml(r.pkg.trackingNumber)}</td>
                  <td class="text-xs">${escapeHtml(r.order.recipientName)} (${escapeHtml(r.order.postalCode)})</td>
                  <td class="font-mono text-xs">${escapeHtml(r.order.carrierAccountId || '-')}</td>
                  <td><span class="badge badge-neutral">${escapeHtml(r.order.serviceCode)}</span></td>
                  <td class="text-xs">${formatWeight(r.pkg.weightKg)} kg</td>
                  <td class="text-xs">${r.order.handedOverAt ? badgeHtml('ส่งมอบแล้ว', 'badge-success') : badgeHtml('รอส่งมอบ', 'badge-pending')}</td>
                </tr>
              `).join('') : `<tr><td colspan="8" class="text-center text-muted" style="padding:20px;">ไม่มีรายการในรอบส่งมอบนี้</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    function executePrint(markHandedOver) {
      const { bookedOrders, rows } = buildRows();
      if (!rows.length) {
        showToast('ไม่มีรายการสำหรับพิมพ์ใบสรุปส่งมอบ', 'error');
        return;
      }
      if (markHandedOver) {
        const count = PLS.store.markOrdersHandedOver(bookedOrders.map((o) => o.id));
        showToast(`บันทึกส่งมอบ ${count} ออเดอร์เรียบร้อย กำลังเปิดหน้าพิมพ์`, 'success');
      }
      const totalWt = rows.reduce((s, r) => s + Number(r.pkg.weightKg || 0), 0);
      const printRoot = document.getElementById('print-root');
      printRoot.innerHTML = `
        <div class="print-manifest-page">
          <div class="manifest-title">ใบสรุปส่งมอบพัสดุ (HANDOVER MANIFEST — DEMO)</div>
          <div class="manifest-meta">
            <div>วันที่พิมพ์: ${formatDateTime(new Date().toISOString())}<br/>บัญชี PostOne: ${acctFilter === 'all' ? 'ทุกบัญชี' : escapeHtml(acctFilter)} | บริการ: ${svcFilter === 'all' ? 'ทุกบริการ' : escapeHtml(svcFilter)}</div>
            <div style="text-align:right;">จำนวนออเดอร์: <strong>${bookedOrders.length}</strong><br/>จำนวนชิ้น: <strong>${rows.length}</strong> ชิ้น | น้ำหนักรวม: <strong>${formatWeight(totalWt)}</strong> kg</div>
          </div>
          <table class="manifest-table">
            <thead>
              <tr>
                <th style="width:8mm;">#</th>
                <th>Order No.</th>
                <th>Tracking (Demo)</th>
                <th>ผู้รับ</th>
                <th>รหัส ปณ.</th>
                <th>บริการ</th>
                <th>น้ำหนัก</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>${escapeHtml(r.order.orderNumber)}</td>
                  <td><strong>${escapeHtml(r.pkg.trackingNumber)}</strong></td>
                  <td>${escapeHtml(r.order.recipientName)}</td>
                  <td>${escapeHtml(r.order.postalCode)}</td>
                  <td>${escapeHtml(r.order.serviceCode)}</td>
                  <td>${formatWeight(r.pkg.weightKg)} kg</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="manifest-signatures">
            <div class="manifest-sign-box">
              <div><strong>ผู้ส่งมอบ (Sender)</strong></div>
              <div style="margin-top:12mm;border-top:0.25mm solid #000;padding-top:2mm;">(................................................) วันที่ ......../......../........</div>
            </div>
            <div class="manifest-sign-box">
              <div><strong>เจ้าหน้าที่รับมอบ (Thailand Post)</strong></div>
              <div style="margin-top:12mm;border-top:0.25mm solid #000;padding-top:2mm;">(................................................) วันที่ ......../......../........</div>
            </div>
          </div>
        </div>
      `;
      setDynamicPrintPageSize(210, 297);
      ctx.closeModal();
      setTimeout(() => window.print(), 120);
    }

    ctx.openModal({
      title: 'ใบสรุปส่งมอบพัสดุ (Handover Manifest — A4)',
      large: true,
      body: `
        <div class="flex items-center justify-between gap-2 flex-wrap mb-3">
          <select id="mf-batch" class="form-control" style="width:auto;height:34px;">
            <option value="pending_handover">เฉพาะรอรอบส่งมอบ (ยังไม่ส่งมอบ)</option>
            <option value="handed_over">ส่งมอบแล้ว (พิมพ์ย้อนหลัง)</option>
            <option value="all">ทั้งหมด</option>
          </select>
          <select id="mf-account" class="form-control" style="width:auto;height:34px;">
            <option value="all">ทุกบัญชี PostOne</option>
            ${accounts.map((a) => `<option value="${a.id}">${escapeHtml(a.code)} (${escapeHtml(a.id)})</option>`).join('')}
          </select>
          <select id="mf-service" class="form-control" style="width:auto;height:34px;">
            <option value="all">ทุกบริการ</option>
            ${services.map((s) => `<option value="${s.code}">${escapeHtml(s.code)} — ${escapeHtml(s.nameEn)}</option>`).join('')}
          </select>
        </div>
        <div id="mf-content"></div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ปิด</button>
        <button type="button" class="btn btn-secondary" id="mf-preview-print-btn">พิมพ์ตัวอย่าง (ไม่ตัดรอบ)</button>
        <button type="button" class="btn btn-primary" id="mf-confirm-print-btn">ยืนยันส่งมอบรอบนี้ & พิมพ์ (A4)</button>
      `
    });

    renderModalBody();

    document.getElementById('mf-batch').addEventListener('change', (e) => { batchFilter = e.target.value; renderModalBody(); });
    document.getElementById('mf-account').addEventListener('change', (e) => { acctFilter = e.target.value; renderModalBody(); });
    document.getElementById('mf-service').addEventListener('change', (e) => { svcFilter = e.target.value; renderModalBody(); });
    document.getElementById('mf-preview-print-btn').addEventListener('click', () => executePrint(false));
    document.getElementById('mf-confirm-print-btn').addEventListener('click', () => executePrint(true));
  }

  function render(container, ctx) {
    const services = PLS.store.getState().services;

    ctx.setTopbarActions(`
      <div class="inline-flex gap-2 flex-wrap">
        <button type="button" class="btn btn-primary" id="hist-manifest-btn">พิมพ์ใบสรุปส่งมอบ (Manifest)</button>
        <button type="button" class="btn btn-secondary" id="hist-export-btn">Export CSV</button>
      </div>
    `);

    container.innerHTML = `
      <div class="alert alert-info mb-4 text-sm">
        หมายเหตุ: หมายเลข Tracking ที่แสดงใน Prototype นี้เป็นเลขตัวอย่าง (<code>DEMO-...</code>) เพื่อใช้ทดสอบ Workflow เท่านั้น
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title" id="hist-title">ประวัติการจองทั้งหมด</h2>
          </div>
          <div class="toolbar">
            <input type="search" class="form-control search-input" id="hist-search" placeholder="ค้นหา Booking ID, Order, Account, Tracking..." value="${escapeHtml(filters.search)}" />
            <select class="form-control filter-select" id="hist-status">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>ทุกสถานะ</option>
              <option value="booked" ${filters.status === 'booked' ? 'selected' : ''}>สำเร็จ (Demo)</option>
              <option value="failed" ${filters.status === 'failed' ? 'selected' : ''}>ไม่สำเร็จ</option>
              <option value="voided" ${filters.status === 'voided' ? 'selected' : ''}>ยกเลิกเลขแล้ว (Voided)</option>
            </select>
            <select class="form-control filter-select" id="hist-service">
              <option value="all" ${filters.service === 'all' ? 'selected' : ''}>ทุกบริการ</option>
              ${services.map((s) => `<option value="${s.code}" ${filters.service === s.code ? 'selected' : ''}>${escapeHtml(s.code)}</option>`).join('')}
            </select>
            <select class="form-control filter-select" id="hist-sort">
              <option value="newest" ${filters.sort === 'newest' ? 'selected' : ''}>ใหม่สุดก่อน</option>
              <option value="oldest" ${filters.sort === 'oldest' ? 'selected' : ''}>เก่าสุดก่อน</option>
              <option value="order" ${filters.sort === 'order' ? 'selected' : ''}>เรียงตาม Order</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Order Number</th>
                <th>Account</th>
                <th>Service</th>
                <th>Items</th>
                <th>Tracking Numbers (Demo)</th>
                <th>Status</th>
                <th>Created Date</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="hist-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    updateTable(ctx);

    document.getElementById('hist-search').addEventListener('input', (e) => { filters.search = e.target.value; updateTable(ctx); });
    document.getElementById('hist-status').addEventListener('change', (e) => { filters.status = e.target.value; updateTable(ctx); });
    document.getElementById('hist-service').addEventListener('change', (e) => { filters.service = e.target.value; updateTable(ctx); });
    document.getElementById('hist-sort').addEventListener('change', (e) => { filters.sort = e.target.value; updateTable(ctx); });
    document.getElementById('hist-manifest-btn').addEventListener('click', () => openManifestModal(ctx));
    document.getElementById('hist-export-btn').addEventListener('click', () => {
      const filtered = getFilteredBookings();
      const headers = ['Booking ID', 'Order Number', 'PostOne Account', 'Service', 'Packages', 'Tracking Numbers (DEMO)', 'Status', 'Created Date', 'API Code', 'API Message'];
      const rows = filtered.map((b) => [
        b.id, b.orderNumber, b.carrierAccountId || '', b.serviceCode, b.packageCount,
        b.trackingNumbers.join(' | '), b.status, b.createdAt,
        b.apiResult ? b.apiResult.code : '', b.apiResult ? b.apiResult.message : ''
      ]);
      exportCsv('post-label-studio-tracking-history-demo.csv', headers, rows);
    });
  }

  PLS.views = PLS.views || {};
  PLS.views.history = { render };
})(window.PLS = window.PLS || {});
