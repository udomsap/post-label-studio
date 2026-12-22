/* ==========================================================================
   View 1: Dashboard (Action Queue + No Search Focus Loss)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatDate, badgeHtml } = PLS.helpers;

  const filters = {
    scope: 'action_required', // 'action_required' | 'recent' | 'all'
    search: '',
    serviceCode: 'all'
  };

  function getFilteredOrders() {
    const allOrders = PLS.store.getOrders();
    let list = allOrders.filter((o) => {
      if (filters.scope === 'action_required') {
        const needsAction =
          o.trackingStatus === 'pending' ||
          o.trackingStatus === 'failed' ||
          (o.trackingStatus === 'booked' && o.labelStatus === 'pending');
        if (!needsAction) return false;
      }
      if (filters.serviceCode !== 'all' && o.serviceCode !== filters.serviceCode) return false;
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const hit =
          o.orderNumber.toLowerCase().includes(q) ||
          o.recipientName.toLowerCase().includes(q) ||
          o.province.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    if (filters.scope === 'recent') list = list.slice(0, 8);
    return { list, total: allOrders.length };
  }

  function updateTable(container, ctx) {
    const { list, total } = getFilteredOrders();
    const tbody = document.getElementById('dash-tbody');
    const sub = document.getElementById('dash-subtitle');
    if (sub) sub.textContent = `แสดง ${list.length} จาก ${total} ออเดอร์`;
    if (!tbody) return;

    tbody.innerHTML = list.length
      ? list.map((o) => {
          const pkgs = PLS.store.getPackagesByOrder(o.id);
          const tMeta = PLS.config.trackingStatuses[o.trackingStatus] || PLS.config.trackingStatuses.pending;
          const lMeta = PLS.config.labelStatuses[o.labelStatus] || PLS.config.labelStatuses.pending;
          const canLabel = o.trackingStatus === 'booked';
          return `
            <tr>
              <td>
                <span class="font-semibold font-mono">${escapeHtml(o.orderNumber)}</span>
                ${o.source === 'pos-api' ? `<div class="text-xs text-muted">API</div>` : ''}
              </td>
              <td>
                <div class="font-medium">${escapeHtml(o.recipientName)}</div>
                <div class="text-xs text-muted">${escapeHtml(o.province)} ${escapeHtml(o.postalCode)}</div>
              </td>
              <td><span class="badge badge-neutral">${escapeHtml(o.serviceCode)}</span></td>
              <td>${pkgs.length} ชิ้น</td>
              <td>${badgeHtml(tMeta.label, tMeta.badge)}</td>
              <td>${badgeHtml(lMeta.label, lMeta.badge)}</td>
              <td class="text-sm text-secondary">${formatDate(o.createdAt)}</td>
              <td class="text-right">
                <div class="inline-flex gap-1">
                  <button type="button" class="btn btn-sm btn-secondary" data-action="edit" data-id="${o.id}">แก้ไข</button>
                  ${!canLabel
                    ? `<button type="button" class="btn btn-sm btn-primary" data-action="book" data-id="${o.id}">จองเลข</button>`
                    : `<button type="button" class="btn btn-sm btn-secondary" data-action="label" data-id="${o.id}">ใบปะหน้า</button>`}
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-title">ไม่มีรายการที่ตรงกับเงื่อนไข</div><div>ลองเปลี่ยนตัวกรองมุมมองเป็น "ทั้งหมด" หรือดูที่หน้า Orders</div></div></td></tr>`;

    tbody.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (action === 'edit') ctx.navigate('orders', { mode: 'edit', orderId: id });
        if (action === 'book') ctx.navigate('booking', { orderId: id });
        if (action === 'label') ctx.navigate('label-studio', { orderId: id });
      });
    });
  }

  function render(container, ctx) {
    const stats = PLS.store.getSummaryStats();
    const services = PLS.store.getState().services;

    ctx.setTopbarActions(`
      <button type="button" class="btn btn-primary" id="dash-new-order-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
        สร้างออเดอร์ใหม่
      </button>
    `);

    container.innerHTML = `
      <section class="kpi-grid mb-6" aria-label="สรุปภาพรวม">
        <div class="kpi-card">
          <span class="kpi-label">Total Orders</span>
          <span class="kpi-value">${stats.totalOrders}</span>
          <span class="kpi-meta">คำสั่งซื้อทั้งหมด</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Booking</span>
          <span class="kpi-value pending">${stats.pendingBooking}</span>
          <span class="kpi-meta">รอจองเลข Tracking</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Successful Booking</span>
          <span class="kpi-value success">${stats.successfulBooking}</span>
          <span class="kpi-meta">จองสำเร็จ (Demo)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Failed Booking</span>
          <span class="kpi-value error">${stats.failedBooking}</span>
          <span class="kpi-meta">ต้องตรวจสอบ/จองใหม่</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Total Packages</span>
          <span class="kpi-value">${stats.totalPackages}</span>
          <span class="kpi-meta">กล่อง/ซองรวมทั้งหมด</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Pending Labels</span>
          <span class="kpi-value pending">${stats.pendingLabels}</span>
          <span class="kpi-meta">ออเดอร์ที่รอพิมพ์ใบปะหน้า</span>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Action Queue & Recent Orders</h2>
            <p class="card-subtitle" id="dash-subtitle"></p>
          </div>
          <div class="toolbar">
            <select class="form-control filter-select" id="dash-filter-scope" aria-label="มุมมองรายการ">
              <option value="action_required" ${filters.scope === 'action_required' ? 'selected' : ''}>ต้องดำเนินการ (รอจอง/ล้มเหลว/รอพิมพ์)</option>
              <option value="recent" ${filters.scope === 'recent' ? 'selected' : ''}>ออเดอร์ล่าสุด 8 รายการ</option>
              <option value="all" ${filters.scope === 'all' ? 'selected' : ''}>ทั้งหมด</option>
            </select>
            <input type="search" class="form-control search-input" id="dash-search" placeholder="ค้นหา Order Number, ผู้รับ, จังหวัด..." value="${escapeHtml(filters.search)}" />
            <select class="form-control filter-select" id="dash-filter-service" aria-label="กรองตามบริการ">
              <option value="all">ทุกบริการ</option>
              ${services.map((s) => `<option value="${s.code}" ${filters.serviceCode === s.code ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.nameEn)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Recipient</th>
                <th>Service</th>
                <th>Items</th>
                <th>Tracking Status</th>
                <th>Label Status</th>
                <th>Created Date</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="dash-tbody"></tbody>
          </table>
        </div>
      </section>
    `;

    updateTable(container, ctx);

    document.getElementById('dash-new-order-btn').addEventListener('click', () => {
      ctx.navigate('orders', { mode: 'create' });
    });
    document.getElementById('dash-search').addEventListener('input', (e) => {
      filters.search = e.target.value;
      updateTable(container, ctx);
    });
    document.getElementById('dash-filter-scope').addEventListener('change', (e) => {
      filters.scope = e.target.value;
      updateTable(container, ctx);
    });
    document.getElementById('dash-filter-service').addEventListener('change', (e) => {
      filters.serviceCode = e.target.value;
      updateTable(container, ctx);
    });
  }

  PLS.views = PLS.views || {};
  PLS.views.dashboard = { render };
})(window.PLS = window.PLS || {});
