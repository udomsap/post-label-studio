/* ==========================================================================
   View 7: Service Settings (Decoupled from Booking Logic)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, badgeHtml, showToast } = PLS.helpers;

  function render(container, ctx) {
    const services = PLS.store.getState().services;
    ctx.setTopbarActions('');

    container.innerHTML = `
      <div class="alert alert-warning mb-6 text-sm">
        <div>
          <strong>การแบ่งบทบาทสิทธิ์บริการ (2 ระดับ):</strong>
          หน้านี้กำหนด <strong>สเปกกลางระดับระบบ</strong> (เปิด/ปิดทั้งระบบ และน้ำหนักสูงสุด <code>maxWeightKg</code>)
          ส่วนสิทธิ์บริการรายสัญญาให้กำหนดที่แต่ละบัญชีใน <strong>API Settings → PostOne Accounts</strong>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">รายการบริการไปรษณีย์ (Shipping Services)</h2>
            <p class="card-subtitle">การเปิด/ปิดบริการจะมีผลทันทีกับตัวเลือกในหน้า Create Booking</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Service Code</th>
                <th>ชื่อบริการ (TH / EN)</th>
                <th>น้ำหนักสูงสุด</th>
                <th>ระยะเวลาประมาณการ</th>
                <th>สถานะรหัส</th>
                <th class="text-right">เปิดใช้งาน</th>
              </tr>
            </thead>
            <tbody>
              ${services.map((s) => `
                <tr>
                  <td><span class="badge badge-navy font-mono">${escapeHtml(s.code)}</span></td>
                  <td>
                    <div class="font-semibold">${escapeHtml(s.nameTh)}</div>
                    <div class="text-xs text-muted">${escapeHtml(s.nameEn)} — ${escapeHtml(s.notes)}</div>
                  </td>
                  <td>${s.maxWeightKg} kg</td>
                  <td class="text-sm text-secondary">${escapeHtml(s.estimatedDays)}</td>
                  <td>${badgeHtml(s.codeStatus, 'badge-pending')}</td>
                  <td class="text-right">
                    <label class="switch" aria-label="เปิดปิดบริการ ${escapeHtml(s.code)}">
                      <input type="checkbox" data-svc-toggle="${s.code}" ${s.enabled ? 'checked' : ''} />
                      <span class="switch-track"></span>
                    </label>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-svc-toggle]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const code = inp.dataset.svcToggle;
        PLS.store.toggleService(code, e.target.checked);
        showToast(`${e.target.checked ? 'เปิด' : 'ปิด'}ใช้งานบริการ ${code} แล้ว`, 'success');
      });
    });
  }

  PLS.views = PLS.views || {};
  PLS.views['service-settings'] = { render };
})(window.PLS = window.PLS || {});
