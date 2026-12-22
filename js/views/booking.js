/* ==========================================================================
   View 3: Tracking Booking (Account Service Filtering, Max Weight, Lock)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatWeight, badgeHtml, showToast } = PLS.helpers;

  let selectedOrderId = null;
  let initializedOrderId = null;
  let selectedServiceCode = '';
  let selectedAccountId = '';
  let simulateFailure = false;
  let lastMockResponse = null;
  let isSubmitting = false;

  function render(container, ctx, params) {
    const orders = PLS.store.getOrders();
    if (params && params.orderId) {
      selectedOrderId = params.orderId;
      initializedOrderId = null;
      lastMockResponse = null;
    }
    if (!selectedOrderId && orders.length) {
      const pending = orders.find((o) => o.trackingStatus === 'pending');
      selectedOrderId = pending ? pending.id : orders[0].id;
    }

    const order = PLS.store.getOrderById(selectedOrderId);
    const packages = order ? PLS.store.getPackagesByOrder(order.id) : [];
    const accounts = PLS.store.getCarrierAccounts().filter((a) => a.enabled);
    const sender = order ? PLS.store.getSenderById(order.senderProfileId) : null;

    const isNewOrderContext = order && initializedOrderId !== order.id;
    if (isNewOrderContext) {
      initializedOrderId = order.id;
      const mapped = sender && sender.carrierAccountId ? accounts.find((a) => a.id === sender.carrierAccountId) : null;
      const fallback = mapped || accounts.find((a) => a.isDefault) || accounts[0] || null;
      selectedAccountId = fallback ? fallback.id : '';
      selectedServiceCode = order.serviceCode || '';
    } else if (!selectedAccountId || !accounts.some((a) => a.id === selectedAccountId)) {
      const fallback = accounts.find((a) => a.isDefault) || accounts[0] || null;
      selectedAccountId = fallback ? fallback.id : '';
    }
    const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || null;

    // Two-tier service check: System enabled AND Account allowedServices
    const systemEnabled = PLS.store.getEnabledServices();
    const accountAllowed = selectedAccount && Array.isArray(selectedAccount.allowedServices)
      ? selectedAccount.allowedServices
      : null;
    const availableServices = accountAllowed
      ? systemEnabled.filter((s) => accountAllowed.includes(s.code))
      : systemEnabled;

    if (availableServices.length && !availableServices.some((s) => s.code === selectedServiceCode)) {
      selectedServiceCode = availableServices.some((s) => order && s.code === order.serviceCode)
        ? order.serviceCode
        : availableServices[0].code;
    }
    const selectedService = availableServices.find((s) => s.code === selectedServiceCode) || null;

    const rVal = PLS.validators.validateRecipient(order);
    const pVal = PLS.validators.validatePackages(packages, selectedService);
    const alreadyBooked = Boolean(order && order.trackingStatus === 'booked');
    const canConfirm = Boolean(order && !alreadyBooked && rVal.valid && pVal.valid && selectedService && !isSubmitting);

    ctx.setTopbarActions('');

    container.innerHTML = `
      <div class="alert alert-warning mb-6" role="alert">
        <div>
          <strong>DEMO MODE — Mock API Adapter:</strong>
          การจองในหน้านี้เป็นการจำลองผลลัพธ์ผ่าน <code>MockPostOneAdapter</code> เท่านั้น
          หมายเลขที่สร้างจะขึ้นต้นด้วย <code>DEMO-</code> เพื่อใช้ทดสอบ UI และไม่สามารถนำไปใช้งานจริงกับไปรษณีย์ไทยได้
        </div>
      </div>

      <div class="split-grid">
        <div class="flex flex-col gap-5">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">1. เลือกออเดอร์ บัญชี และบริการ</h2>
            </div>
            <div class="card-body flex flex-col gap-4">
              <div class="form-group">
                <label class="form-label" for="bk-order-select">Order</label>
                <select id="bk-order-select" class="form-control">
                  ${orders.map((o) => {
                    const cnt = PLS.store.getPackagesByOrder(o.id).length;
                    return `<option value="${o.id}" ${o.id === selectedOrderId ? 'selected' : ''}>${escapeHtml(o.orderNumber)} — ${escapeHtml(o.recipientName)} (${cnt} ชิ้น) [${o.trackingStatus}]</option>`;
                  }).join('')}
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="bk-account-select">PostOne Account (บัญชีไปรษณีย์ไทยขาออก)</label>
                <select id="bk-account-select" class="form-control" ${alreadyBooked ? 'disabled' : ''}>
                  ${accounts.map((a) => `<option value="${a.id}" ${a.id === selectedAccountId ? 'selected' : ''}>${escapeHtml(a.code)} — ${escapeHtml(a.name)} (${escapeHtml(a.id)})</option>`).join('')}
                </select>
                <span class="form-hint">สิทธิ์บริการของบัญชีนี้: ${selectedAccount ? escapeHtml((selectedAccount.allowedServices || []).join(', ')) : '-'}</span>
              </div>

              <div class="form-group">
                <label class="form-label" for="bk-service-select">Shipping Service (เปิดในระบบ + บัญชีมีสิทธิ์ใช้)</label>
                <select id="bk-service-select" class="form-control" ${alreadyBooked || !availableServices.length ? 'disabled' : ''}>
                  ${availableServices.length
                    ? availableServices.map((s) => `<option value="${s.code}" ${s.code === selectedServiceCode ? 'selected' : ''}>${escapeHtml(s.code)} — ${escapeHtml(s.nameTh)} (สูงสุด ${s.maxWeightKg} kg)</option>`).join('')
                    : `<option value="">บัญชีนี้ไม่มีบริการที่เปิดใช้งาน</option>`}
                </select>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">2. ตรวจสอบข้อมูลก่อนจอง (Validation)</h2>
              ${rVal.valid && pVal.valid ? badgeHtml('พร้อมจอง', 'badge-success') : badgeHtml('ไม่ผ่านเงื่อนไข', 'badge-error')}
            </div>
            <div class="card-body flex flex-col gap-4">
              <div>
                <div class="font-semibold text-sm mb-2">ข้อมูลผู้รับ (Recipient)</div>
                <div class="checklist">
                  ${rVal.checks.map((c) => `
                    <div class="check-item ${c.ok ? 'ok' : 'fail'}">
                      <span>${escapeHtml(c.label)}</span>
                      <span class="text-xs font-semibold">${c.ok ? '✓ ' : '✗ '}${escapeHtml(c.message)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
              <div>
                <div class="font-semibold text-sm mb-2">ข้อมูลพัสดุ & ข้อจำกัดบริการ</div>
                <div class="checklist">
                  ${pVal.checks.map((c) => `
                    <div class="check-item ${c.ok ? 'ok' : 'fail'}">
                      <span>${escapeHtml(c.label)}</span>
                      <span class="text-xs font-semibold">${c.ok ? '✓ ' : '✗ '}${escapeHtml(c.message)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">รายละเอียดชิ้นงานที่จะขอ Tracking (${packages.length} ชิ้น)</h2>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>ชิ้นที่</th>
                    <th>ประเภท</th>
                    <th>น้ำหนัก</th>
                    <th>ขนาด (cm)</th>
                    <th>Tracking ปัจจุบัน</th>
                  </tr>
                </thead>
                <tbody>
                  ${packages.map((p) => `
                    <tr>
                      <td class="font-semibold">#${p.packageNumber}</td>
                      <td>${p.packageType === 'envelope' ? 'ซองจดหมาย' : 'กล่องพัสดุ'}</td>
                      <td>${formatWeight(p.weightKg)} kg</td>
                      <td>${p.widthCm} × ${p.lengthCm} × ${p.heightCm}</td>
                      <td class="font-mono text-xs">${escapeHtml(p.trackingNumber || 'รอจอง')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-5">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">3. สรุปและยืนยันการจอง (Booking Confirmation)</h2>
            </div>
            <div class="card-body flex flex-col gap-4">
              <div class="flex justify-between text-sm">
                <span class="text-muted">Order Number</span>
                <span class="font-mono font-bold">${escapeHtml(order ? order.orderNumber : '-')}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-muted">PostOne Account</span>
                <span class="font-mono font-bold">${escapeHtml(selectedAccount ? `${selectedAccount.code} (${selectedAccount.id})` : '-')}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-muted">Shipping Service</span>
                <span class="font-bold">${escapeHtml(selectedService ? selectedService.code : '-')}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-muted">Requested Tracking Count</span>
                <span class="font-bold">${packages.length} หมายเลข</span>
              </div>

              <hr class="divider" style="margin:4px 0;" />

              ${alreadyBooked ? `
                <div class="alert alert-success text-xs">
                  <strong>ล็อกป้องกันการจองซ้ำ:</strong> ตามกฎ 1 Booking ต่อ 1 Order ออเดอร์นี้ได้เลข Tracking แล้ว
                </div>
                <button type="button" class="btn btn-primary btn-lg w-full" id="bk-goto-label-btn">ไปที่ Label Studio เพื่อพิมพ์ใบปะหน้า →</button>
                <button type="button" class="btn btn-secondary w-full" id="bk-reset-btn">รีเซ็ตเลขเดิมเพื่อทดสอบจองใหม่</button>
              ` : `
                <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                  <input type="checkbox" id="bk-sim-fail" ${simulateFailure ? 'checked' : ''} />
                  <span>จำลองกรณี API เกิดข้อผิดพลาด (Simulate Failure)</span>
                </label>
                <button type="button" class="btn btn-primary btn-lg w-full" id="bk-confirm-btn" ${canConfirm ? '' : 'disabled'}>
                  ${isSubmitting ? 'กำลังจำลองการเรียก API...' : 'ยืนยันการจอง (Simulate Booking)'}
                </button>
              `}
            </div>
          </div>

          ${lastMockResponse ? `
            <div class="card">
              <div class="card-header">
                <h2 class="card-title">Mock API Response</h2>
                ${lastMockResponse.success ? badgeHtml('MOCK_200', 'badge-success') : badgeHtml(lastMockResponse.code, 'badge-error')}
              </div>
              <div class="card-body flex flex-col gap-3">
                <div class="alert ${lastMockResponse.success ? 'alert-success' : 'alert-error'} text-sm">
                  <div>
                    <strong>${escapeHtml(lastMockResponse.message)}</strong>
                    <div class="text-xs mt-1">${escapeHtml(lastMockResponse.disclaimer)}</div>
                  </div>
                </div>
                <pre class="code-block">${escapeHtml(JSON.stringify(lastMockResponse, null, 2))}</pre>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('bk-order-select').addEventListener('change', (e) => {
      selectedOrderId = e.target.value;
      initializedOrderId = null;
      lastMockResponse = null;
      render(container, ctx);
    });
    document.getElementById('bk-account-select').addEventListener('change', (e) => {
      selectedAccountId = e.target.value;
      render(container, ctx);
    });
    document.getElementById('bk-service-select').addEventListener('change', (e) => {
      selectedServiceCode = e.target.value;
      render(container, ctx);
    });

    const gotoLbl = document.getElementById('bk-goto-label-btn');
    if (gotoLbl) gotoLbl.addEventListener('click', () => ctx.navigate('label-studio', { orderId: selectedOrderId }));

    const resetBtn = document.getElementById('bk-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        ctx.confirmModal({
          title: 'รีเซ็ตเลข Tracking เดิม?',
          message: `ต้องการล้างเลข Tracking ตัวอย่างของ ${order.orderNumber} เพื่อทดสอบจองใหม่ใช่หรือไม่?`,
          confirmText: 'ยืนยันรีเซ็ต',
          danger: true,
          onConfirm: () => {
            PLS.store.resetOrderBooking(order.id);
            lastMockResponse = null;
            showToast('รีเซ็ตเลข Tracking ตัวอย่างแล้ว', 'pending');
            render(container, ctx);
          }
        });
      });
    }

    const simFailEl = document.getElementById('bk-sim-fail');
    if (simFailEl) simFailEl.addEventListener('change', (e) => { simulateFailure = e.target.checked; });

    const confirmBtn = document.getElementById('bk-confirm-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        if (!order || !selectedService) return;
        isSubmitting = true;
        render(container, ctx);

        const response = await PLS.bookingAdapter.createBooking({
          order,
          packages,
          service: selectedService,
          carrierAccount: selectedAccount,
          simulateFailure
        });
        PLS.store.recordBookingResult({
          orderId: order.id,
          serviceCode: selectedService.code,
          carrierAccountId: selectedAccount ? selectedAccount.id : '',
          response
        });
        lastMockResponse = response;
        isSubmitting = false;
        showToast(response.message, response.success ? 'success' : 'error');
        render(container, ctx);
      });
    }
  }

  PLS.views = PLS.views || {};
  PLS.views.booking = { render };
})(window.PLS = window.PLS || {});
