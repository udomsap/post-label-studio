/* ==========================================================================
   View 9: System Settings
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, badgeHtml, showToast } = PLS.helpers;

  function render(container, ctx) {
    const sys = PLS.store.getState().systemSettings;
    const stats = PLS.store.getSummaryStats();
    ctx.setTopbarActions('');

    container.innerHTML = `
      <div class="split-grid">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">ข้อมูลระบบและมาตรฐานกระดาษ</h2>
            ${badgeHtml('DEMO MODE', 'badge-pending')}
          </div>
          <div class="card-body flex flex-col gap-4 text-sm">
            <div class="flex justify-between">
              <span class="text-muted">Application</span>
              <span class="font-bold">${escapeHtml(PLS.config.appName)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-muted">Version</span>
              <span class="font-mono">${escapeHtml(PLS.config.version)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-muted">ขนาดกระดาษหลัก</span>
              <span class="font-bold">${sys.paperWidthMm} × ${sys.paperHeightMm} mm</span>
            </div>
            <div class="flex justify-between">
              <span class="text-muted">Default Template</span>
              <span class="font-mono">${escapeHtml(sys.defaultTemplateId)}</span>
            </div>
            <hr class="divider" style="margin:4px 0;" />
            <div class="text-xs text-muted">
              ข้อมูลใน Prototype ปัจจุบัน: ${stats.totalOrders} Orders • ${stats.totalPackages} Packages • ${PLS.store.getState().trackingBookings.length} Bookings
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">เครื่องมือทดสอบ Prototype</h2>
          </div>
          <div class="card-body flex flex-col gap-3">
            <button type="button" class="btn btn-secondary w-full" id="sys-inspect-btn">ดูโครงสร้างข้อมูลปัจจุบัน (Sanitized JSON)</button>
            <button type="button" class="btn btn-danger-outline w-full" id="sys-reset-btn">รีเซ็ต Mock Data กลับค่าเริ่มต้น</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('sys-inspect-btn').addEventListener('click', () => {
      const snap = PLS.store.getSanitizedSnapshot();
      ctx.openModal({
        title: 'Sanitized Application State (ไม่มี Credentials)',
        large: true,
        body: `<pre class="code-block">${escapeHtml(JSON.stringify(snap, null, 2))}</pre>`,
        footer: `<button type="button" class="btn btn-primary" data-modal-close>ปิด</button>`
      });
    });

    document.getElementById('sys-reset-btn').addEventListener('click', () => {
      ctx.confirmModal({
        title: 'รีเซ็ต Mock Data ทั้งหมด?',
        message: 'ข้อมูลออเดอร์ การจอง และ Template ที่คุณสร้างไว้ในเซสชันนี้จะถูกล้างกลับเป็นค่าเริ่มต้น',
        confirmText: 'ยืนยันรีเซ็ต',
        danger: true,
        onConfirm: () => {
          PLS.store.resetMockData();
          showToast('รีเซ็ต Mock Data กลับเป็นค่าเริ่มต้นเรียบร้อย', 'success');
          render(container, ctx);
        }
      });
    });
  }

  PLS.views = PLS.views || {};
  PLS.views['system-settings'] = { render };
})(window.PLS = window.PLS || {});
