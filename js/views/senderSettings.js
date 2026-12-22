/* ==========================================================================
   View 6: Sender Settings (Multiple Sender Profiles & Logo Upload)
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, badgeHtml, showToast, isSafeImageDataUrl } = PLS.helpers;

  function openSenderModal(ctx, onSaved, existing) {
    let logoDataUrl = existing && isSafeImageDataUrl(existing.logoDataUrl) ? existing.logoDataUrl : '';
    const accounts = PLS.store.getCarrierAccounts();
    const data = existing || {
      id: null,
      name: '',
      phone: '',
      address: '',
      subdistrict: '',
      district: '',
      province: '',
      postalCode: '',
      carrierAccountId: accounts[0] ? accounts[0].id : '',
      isDefault: false
    };

    ctx.openModal({
      title: existing ? 'แก้ไข Sender Profile' : 'เพิ่ม Sender Profile ใหม่',
      body: `
        <form id="sender-modal-form" class="flex flex-col gap-3">
          <div class="form-group">
            <label class="form-label">ชื่อบริษัท / ผู้ส่ง <span class="req">*</span></label>
            <input id="sf-name" class="form-control" value="${escapeHtml(data.name)}" required />
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">เบอร์โทรศัพท์ <span class="req">*</span></label>
              <input id="sf-phone" class="form-control" value="${escapeHtml(data.phone)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">รหัสไปรษณีย์ <span class="req">*</span></label>
              <input id="sf-postal" class="form-control font-mono" maxlength="5" value="${escapeHtml(data.postalCode)}" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">ที่อยู่ <span class="req">*</span></label>
            <input id="sf-address" class="form-control" value="${escapeHtml(data.address)}" required />
          </div>
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">แขวง/ตำบล</label>
              <input id="sf-sub" class="form-control" value="${escapeHtml(data.subdistrict)}" />
            </div>
            <div class="form-group">
              <label class="form-label">เขต/อำเภอ</label>
              <input id="sf-dist" class="form-control" value="${escapeHtml(data.district)}" />
            </div>
            <div class="form-group">
              <label class="form-label">จังหวัด</label>
              <input id="sf-prov" class="form-control" value="${escapeHtml(data.province)}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">อัปโหลดโลโก้ร้าน (PNG / JPG / SVG)</label>
            <div class="flex items-center gap-3 flex-wrap">
              <input id="sf-logo" type="file" accept="image/*" />
              <button type="button" class="btn btn-sm btn-ghost" id="sf-logo-clear">ล้างโลโก้</button>
            </div>
            <div id="sf-logo-preview" class="mt-2">
              ${logoDataUrl ? `<img src="${escapeHtml(logoDataUrl)}" alt="Logo Preview" style="max-height:48px;border:1px solid #E2E8F0;padding:4px;border-radius:6px;" />` : '<span class="text-xs text-muted">ยังไม่มีโลโก้ (สูงสุด 512 KB)</span>'}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">ผูกบัญชีไปรษณีย์ไทย (PostOne Account)</label>
            <select id="sf-acct" class="form-control">
              <option value="">ใช้ Default PostOne Account</option>
              ${accounts.map((a) => `<option value="${a.id}" ${data.carrierAccountId === a.id ? 'selected' : ''}>${escapeHtml(a.code)} — ${escapeHtml(a.name)}</option>`).join('')}
            </select>
          </div>
          <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
            <input type="checkbox" id="sf-default" ${data.isDefault ? 'checked' : ''} />
            <span>ตั้งเป็น Default Sender</span>
          </label>
        </form>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>
        <button type="button" class="btn btn-primary" id="sf-save-btn">บันทึก</button>
      `
    });

    document.getElementById('sf-logo').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 512 * 1024) {
        showToast('ขนาดไฟล์โลโก้ต้องไม่เกิน 512 KB', 'error');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        if (!isSafeImageDataUrl(result)) {
          showToast('รองรับเฉพาะไฟล์รูปภาพ PNG / JPG / SVG / WebP เท่านั้น', 'error');
          return;
        }
        logoDataUrl = result;
        document.getElementById('sf-logo-preview').innerHTML = `<img src="${escapeHtml(logoDataUrl)}" alt="Logo Preview" style="max-height:48px;border:1px solid #E2E8F0;padding:4px;border-radius:6px;" />`;
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('sf-logo-clear').addEventListener('click', () => {
      logoDataUrl = '';
      document.getElementById('sf-logo-preview').innerHTML = '<span class="text-xs text-muted">ยังไม่มีโลโก้</span>';
    });

    document.getElementById('sf-save-btn').addEventListener('click', () => {
      const name = document.getElementById('sf-name').value.trim();
      const phone = document.getElementById('sf-phone').value.trim();
      const postalCode = document.getElementById('sf-postal').value.trim();
      const address = document.getElementById('sf-address').value.trim();
      if (!name || !phone || !address) {
        showToast('กรุณากรอกชื่อ เบอร์โทร และที่อยู่ผู้ส่ง', 'error');
        return;
      }
      PLS.store.saveSenderProfile({
        id: data.id,
        name,
        phone,
        address,
        subdistrict: document.getElementById('sf-sub').value.trim(),
        district: document.getElementById('sf-dist').value.trim(),
        province: document.getElementById('sf-prov').value.trim(),
        postalCode,
        logoDataUrl,
        carrierAccountId: document.getElementById('sf-acct').value,
        isDefault: document.getElementById('sf-default').checked
      });
      ctx.closeModal();
      showToast('บันทึก Sender Profile เรียบร้อย', 'success');
      onSaved();
    });
  }

  function render(container, ctx) {
    const senders = PLS.store.getState().senderProfiles;

    ctx.setTopbarActions(`
      <button type="button" class="btn btn-primary" id="snd-add-btn">+ เพิ่ม Sender Profile</button>
    `);

    container.innerHTML = `
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));">
        ${senders.map((s) => `
          <div class="card">
            <div class="card-header">
              <div class="font-bold truncate">${escapeHtml(s.name)}</div>
              ${s.isDefault ? badgeHtml('Default', 'badge-navy') : ''}
            </div>
            <div class="card-body flex flex-col gap-3 text-sm">
              <div style="min-height:42px; display:flex; align-items:center;">
                ${isSafeImageDataUrl(s.logoDataUrl)
                  ? `<img src="${escapeHtml(s.logoDataUrl)}" alt="Logo" style="max-height:42px; max-width:160px; object-fit:contain;" />`
                  : `<span class="text-xs text-muted">ยังไม่ได้อัปโหลดโลโก้</span>`}
              </div>
              <div>
                <div><strong>โทร:</strong> ${escapeHtml(s.phone)}</div>
                <div class="text-secondary mt-1">${escapeHtml(`${s.address} ${s.subdistrict} ${s.district} ${s.province} ${s.postalCode}`)}</div>
                <div class="text-xs text-muted mt-2">
                  <strong>PostOne Account:</strong>
                  <span class="font-mono">${escapeHtml(s.carrierAccountId || '(Default)')}</span>
                </div>
              </div>
              <div class="flex items-center gap-2 mt-2 flex-wrap">
                ${!s.isDefault ? `<button type="button" class="btn btn-sm btn-secondary" data-default="${s.id}">ตั้งเป็นค่าเริ่มต้น</button>` : ''}
                <button type="button" class="btn btn-sm btn-secondary" data-edit="${s.id}">แก้ไข</button>
                <button type="button" class="btn btn-sm btn-danger-outline" data-delete="${s.id}" ${senders.length <= 1 ? 'disabled' : ''}>ลบ</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    document.getElementById('snd-add-btn').addEventListener('click', () => {
      openSenderModal(ctx, () => render(container, ctx), null);
    });
    container.querySelectorAll('[data-edit]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = senders.find((x) => x.id === b.dataset.edit);
        if (s) openSenderModal(ctx, () => render(container, ctx), s);
      });
    });
    container.querySelectorAll('[data-default]').forEach((b) => {
      b.addEventListener('click', () => {
        PLS.store.setDefaultSender(b.dataset.default);
        showToast('เปลี่ยน Default Sender แล้ว', 'success');
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-delete]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = senders.find((x) => x.id === b.dataset.delete);
        ctx.confirmModal({
          title: 'ลบ Sender Profile?',
          message: `ต้องการลบโปรไฟล์ผู้ส่ง "${s ? s.name : ''}" ใช่หรือไม่?`,
          confirmText: 'ลบโปรไฟล์',
          danger: true,
          onConfirm: () => {
            const res = PLS.store.deleteSenderProfile(b.dataset.delete);
            if (!res || !res.ok) {
              showToast((res && res.reason) || 'ไม่สามารถลบโปรไฟล์ได้', 'error');
              return;
            }
            showToast('ลบ Sender Profile แล้ว', 'pending');
            render(container, ctx);
          }
        });
      });
    });
  }

  PLS.views = PLS.views || {};
  PLS.views['sender-settings'] = { render };
})(window.PLS = window.PLS || {});
