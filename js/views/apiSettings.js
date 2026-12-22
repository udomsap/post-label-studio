/* ==========================================================================
   View 8: API Settings (Multi-Account PostOne + Multi-Client Gateway UI)
   Credentials are NEVER persisted to LocalStorage (memory-only in Phase 1).
   ========================================================================== */
(function (PLS) {
  const { escapeHtml, formatDateTime, badgeHtml, showToast, copyText } = PLS.helpers;

  let activeTab = 'accounts'; // 'accounts' | 'clients' | 'routes'
  let testingAccountId = null;

  function openAccountModal(ctx, onSaved, existing) {
    const services = PLS.store.getState().services;
    const data = existing || {
      id: null,
      code: '',
      name: '',
      contractRef: '',
      environment: 'sandbox',
      endpoint: 'https://api.example.invalid/postone/v1',
      authType: 'Bearer Token / OAuth2',
      username: '',
      password: '',
      isDefault: false,
      enabled: true,
      allowedServices: ['EMS']
    };

    ctx.openModal({
      title: existing ? `แก้ไขบัญชี PostOne: ${data.name}` : 'เพิ่มบัญชี PostOne (Outbound)',
      large: true,
      body: `
        <div class="alert alert-warning text-xs mb-4">
          ใน Production ข้อมูล Credentials ต้องเก็บบน Server / Secret Manager เท่านั้น — ใน Prototype นี้เก็บชั่วคราวใน Memory เท่านั้น
        </div>
        <div class="flex flex-col gap-3">
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Account Code <span class="req">*</span></label>
              <input id="ac-code" class="form-control font-mono" placeholder="เช่น BKK, PTM, CNX" value="${escapeHtml(data.code)}" />
            </div>
            <div class="form-group col-span-2">
              <label class="form-label">ชื่อบัญชี (Account Name) <span class="req">*</span></label>
              <input id="ac-name" class="form-control" placeholder="เช่น PostOne สาขากรุงเทพฯ" value="${escapeHtml(data.name)}" />
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">เลขสัญญา / Contract Ref</label>
              <input id="ac-contract" class="form-control font-mono" placeholder="CONTRACT-XXX" value="${escapeHtml(data.contractRef)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Environment</label>
              <select id="ac-env" class="form-control">
                <option value="sandbox" ${data.environment === 'sandbox' ? 'selected' : ''}>Sandbox / Staging</option>
                <option value="production" ${data.environment === 'production' ? 'selected' : ''}>Production (Disabled in Phase 1)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Auth Type</label>
              <select id="ac-auth" class="form-control">
                <option value="Bearer Token / OAuth2" ${data.authType === 'Bearer Token / OAuth2' ? 'selected' : ''}>Bearer Token / OAuth2</option>
                <option value="API Key Header" ${data.authType === 'API Key Header' ? 'selected' : ''}>API Key Header</option>
                <option value="Basic Auth (Server Vault)" ${data.authType === 'Basic Auth (Server Vault)' ? 'selected' : ''}>Basic Auth (Server Vault)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">API Endpoint</label>
            <input id="ac-endpoint" class="form-control font-mono" value="${escapeHtml(data.endpoint)}" placeholder="https://api.example.invalid/postone/v1" />
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Username / Client ID (Memory Only)</label>
              <input id="ac-user" class="form-control" autocomplete="off" value="${escapeHtml(data.username)}" placeholder="ไม่บันทึกลง Local Storage" />
            </div>
            <div class="form-group">
              <label class="form-label">Password / Secret (Memory Only)</label>
              <input id="ac-pass" type="password" class="form-control" autocomplete="new-password" value="${escapeHtml(data.password)}" placeholder="••••••••" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">บริการที่บัญชีนี้ได้รับสิทธิ์ (Allowed Services)</label>
            <div class="flex gap-3 flex-wrap mt-1">
              ${services.map((s) => `
                <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                  <input type="checkbox" class="ac-svc-chk" value="${s.code}" ${(data.allowedServices || []).includes(s.code) ? 'checked' : ''} />
                  <span><strong>${escapeHtml(s.code)}</strong> (${escapeHtml(s.nameEn)})</span>
                </label>
              `).join('')}
            </div>
          </div>

          <label class="flex items-center gap-2 text-sm mt-1" style="cursor:pointer;">
            <input type="checkbox" id="ac-default" ${data.isDefault ? 'checked' : ''} />
            <span>ตั้งเป็น Default PostOne Account</span>
          </label>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>
        <button type="button" class="btn btn-primary" id="ac-save-btn">บันทึกบัญชี (Memory)</button>
      `
    });

    document.getElementById('ac-save-btn').addEventListener('click', () => {
      const code = document.getElementById('ac-code').value.trim();
      const name = document.getElementById('ac-name').value.trim();
      if (!code || !name) {
        showToast('กรุณาระบุ Account Code และชื่อบัญชี', 'error');
        return;
      }
      const allowedServices = Array.from(document.querySelectorAll('.ac-svc-chk:checked')).map((el) => el.value);
      PLS.store.saveCarrierAccount({
        id: data.id,
        code,
        name,
        contractRef: document.getElementById('ac-contract').value.trim(),
        environment: document.getElementById('ac-env').value,
        authType: document.getElementById('ac-auth').value,
        endpoint: document.getElementById('ac-endpoint').value.trim(),
        username: document.getElementById('ac-user').value,
        password: document.getElementById('ac-pass').value,
        allowedServices,
        isDefault: document.getElementById('ac-default').checked,
        enabled: data.enabled !== false
      });
      ctx.closeModal();
      showToast('บันทึกบัญชี PostOne เรียบร้อย (Memory Only)', 'success');
      onSaved();
    });
  }

  function openClientModal(ctx, onSaved, existing) {
    const senders = PLS.store.getState().senderProfiles;
    const accounts = PLS.store.getCarrierAccounts();
    const data = existing || {
      id: null,
      code: '',
      name: '',
      defaultSenderProfileId: senders[0] ? senders[0].id : '',
      defaultCarrierAccountId: accounts[0] ? accounts[0].id : '',
      allowedCarrierAccountIds: accounts[0] ? [accounts[0].id] : [],
      webhookUrl: '',
      enabled: true
    };

    ctx.openModal({
      title: existing ? `แก้ไข API Client: ${data.code}` : 'เพิ่ม Inbound API Client (POS / Web / ERP)',
      large: true,
      body: `
        <div class="flex flex-col gap-3">
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Client Code <span class="req">*</span></label>
              <input id="cl-code" class="form-control font-mono" placeholder="เช่น POS-BKK" value="${escapeHtml(data.code)}" />
            </div>
            <div class="form-group col-span-2">
              <label class="form-label">ชื่อระบบ (Client Name) <span class="req">*</span></label>
              <input id="cl-name" class="form-control" placeholder="เช่น POS สาขากรุงเทพฯ" value="${escapeHtml(data.name)}" />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Default Sender Profile</label>
              <select id="cl-sender" class="form-control">
                ${senders.map((s) => `<option value="${s.id}" ${data.defaultSenderProfileId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Default PostOne Account</label>
              <select id="cl-def-acct" class="form-control">
                ${accounts.map((a) => `<option value="${a.id}" ${data.defaultCarrierAccountId === a.id ? 'selected' : ''}>${escapeHtml(a.name)} (${escapeHtml(a.id)})</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">บัญชี PostOne ที่อนุญาตให้ใช้งาน (Allowed Accounts)</label>
            <div class="flex gap-3 flex-wrap mt-1">
              ${accounts.map((a) => `
                <label class="flex items-center gap-2 text-sm" style="cursor:pointer;">
                  <input type="checkbox" class="cl-acct-chk" value="${a.id}" ${(data.allowedCarrierAccountIds || []).includes(a.id) ? 'checked' : ''} />
                  <span><strong>${escapeHtml(a.code)}</strong> — ${escapeHtml(a.name)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Webhook URL (Optional — แจ้งกลับเลข Tracking อัตโนมัติ)</label>
            <input id="cl-webhook" class="form-control font-mono" value="${escapeHtml(data.webhookUrl)}" placeholder="https://pos.example.invalid/webhooks/tracking" />
          </div>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>
        <button type="button" class="btn btn-primary" id="cl-save-btn">บันทึก API Client</button>
      `
    });

    document.getElementById('cl-save-btn').addEventListener('click', () => {
      const code = document.getElementById('cl-code').value.trim();
      const name = document.getElementById('cl-name').value.trim();
      if (!code || !name) {
        showToast('กรุณาระบุ Client Code และชื่อระบบ', 'error');
        return;
      }
      const allowedCarrierAccountIds = Array.from(document.querySelectorAll('.cl-acct-chk:checked')).map((el) => el.value);
      PLS.store.saveApiClient({
        id: data.id,
        code,
        name,
        defaultSenderProfileId: document.getElementById('cl-sender').value,
        defaultCarrierAccountId: document.getElementById('cl-def-acct').value,
        allowedCarrierAccountIds,
        webhookUrl: document.getElementById('cl-webhook').value.trim(),
        enabled: data.enabled !== false
      });
      ctx.closeModal();
      showToast('บันทึก API Client เรียบร้อย', 'success');
      onSaved();
    });
  }

  function renderAccountsTab(accounts) {
    return `
      <div class="grid gap-4" style="grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));">
        ${accounts.map((a) => {
          const isConn = a.connectionStatus === 'connected';
          const isTesting = testingAccountId === a.id;
          return `
            <div class="card">
              <div class="card-header">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="badge badge-navy font-mono">${escapeHtml(a.code)}</span>
                  <span class="font-bold truncate">${escapeHtml(a.name)}</span>
                </div>
                <div class="inline-flex gap-1">
                  ${a.isDefault ? badgeHtml('Default', 'badge-navy') : ''}
                  ${badgeHtml(isConn ? 'Mock Connected' : 'Disconnected', isConn ? 'badge-success' : 'badge-neutral')}
                </div>
              </div>
              <div class="card-body flex flex-col gap-3 text-sm">
                <div class="flex justify-between">
                  <span class="text-muted">Account ID</span>
                  <span class="font-mono text-xs font-semibold">${escapeHtml(a.id)}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-muted">Contract Ref</span>
                  <span class="font-mono text-xs">${escapeHtml(a.contractRef || '-')}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-muted">Environment / Auth</span>
                  <span class="text-xs">${escapeHtml(a.environment)} • ${escapeHtml(a.authType)}</span>
                </div>
                <div>
                  <div class="text-xs text-muted mb-1">Endpoint</div>
                  <div class="font-mono text-xs truncate" title="${escapeHtml(a.endpoint)}">${escapeHtml(a.endpoint || '-')}</div>
                </div>
                <div class="flex gap-1 flex-wrap">
                  ${(a.allowedServices || []).map((svc) => `<span class="badge badge-neutral">${escapeHtml(svc)}</span>`).join('')}
                </div>
                ${a.lastTestedAt ? `<div class="text-xs text-muted">ทดสอบล่าสุด: ${formatDateTime(a.lastTestedAt)}</div>` : ''}
                <hr class="divider" style="margin:4px 0;" />
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <label class="switch" aria-label="เปิดปิดบัญชี ${escapeHtml(a.code)}">
                    <input type="checkbox" data-acct-toggle="${a.id}" ${a.enabled ? 'checked' : ''} />
                    <span class="switch-track"></span>
                    <span class="text-xs font-medium">${a.enabled ? 'เปิดใช้' : 'ปิด'}</span>
                  </label>
                  <div class="inline-flex gap-1 flex-wrap">
                    <button type="button" class="btn btn-sm btn-primary" data-acct-test="${a.id}" ${isTesting ? 'disabled' : ''}>
                      ${isTesting ? 'กำลังทดสอบ...' : 'Test'}
                    </button>
                    ${!a.isDefault ? `<button type="button" class="btn btn-sm btn-secondary" data-acct-default="${a.id}">ตั้งหลัก</button>` : ''}
                    <button type="button" class="btn btn-sm btn-secondary" data-acct-edit="${a.id}">แก้ไข</button>
                    <button type="button" class="btn btn-sm btn-danger-outline" data-acct-delete="${a.id}" ${accounts.length <= 1 ? 'disabled' : ''}>ลบ</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderClientsTab(clients) {
    const rows = clients.map((c) => {
      const sender = PLS.store.getSenderById(c.defaultSenderProfileId);
      return `
        <tr>
          <td>
            <div class="font-bold">${escapeHtml(c.code)}</div>
            <div class="text-xs text-muted">${escapeHtml(c.name)}</div>
          </td>
          <td>
            <span class="key-pill">
              <span>${escapeHtml(c.keyPrefix)}</span>
              <button type="button" class="btn btn-sm btn-ghost" style="height:20px;padding:0 4px;" data-cli-copy="${escapeHtml(c.keyPrefix)}">คัดลอก</button>
            </span>
          </td>
          <td class="text-xs text-secondary">${escapeHtml(sender ? sender.name.slice(0, 24) : '-')}</td>
          <td>
            <div class="flex gap-1 flex-wrap">
              ${(c.allowedCarrierAccountIds || []).map((id) => `<span class="badge badge-neutral font-mono">${escapeHtml(id)}</span>`).join('')}
            </div>
          </td>
          <td class="text-xs font-mono text-muted">${c.webhookUrl ? escapeHtml(c.webhookUrl.slice(0, 28)) + '...' : '-'}</td>
          <td>
            <label class="switch" aria-label="เปิดปิด Client ${escapeHtml(c.code)}">
              <input type="checkbox" data-cli-toggle="${c.id}" ${c.enabled ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </td>
          <td class="text-right">
            <div class="inline-flex gap-1">
              <button type="button" class="btn btn-sm btn-ghost" data-cli-rotate="${c.id}">Rotate Key</button>
              <button type="button" class="btn btn-sm btn-secondary" data-cli-edit="${c.id}">แก้ไข</button>
              <button type="button" class="btn btn-sm btn-danger-outline" data-cli-delete="${c.id}">ลบ</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">ระบบภายนอกที่เข้ามาเชื่อม (Inbound API Clients)</h2>
            <p class="card-subtitle">ทุกระบบเรียก Endpoint ชุดเดียวกัน แล้วแยกสิทธิ์ด้วย API Key รายระบบ</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Client</th>
                <th>API Key (Masked)</th>
                <th>Default Sender</th>
                <th>Allowed PostOne Accounts</th>
                <th>Webhook URL</th>
                <th>สถานะ</th>
                <th class="text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderRoutesTab() {
    const sampleCurl = `curl -X POST https://your-gateway.example/api/v1/bookings \\
  -H "Authorization: Bearer pls_demo_pos_8f92..." \\
  -H "Idempotency-Key: POS-INV-2026-00981" \\
  -H "Content-Type: application/json" \\
  -d '{
    "externalOrderId": "POS-INV-2026-00981",
    "senderProfileId": "snd-001",
    "serviceCode": "EMS",
    "packages": [
      { "weightKg": 1.2, "widthCm": 20, "lengthCm": 30, "heightCm": 12 }
    ]
  }'`;

    return `
      <div class="flex flex-col gap-5">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Standard Inbound API Routes</h2>
              <p class="card-subtitle">ออกแบบสำหรับให้ POS, Web Store และ ERP เรียกใช้ชุดเดียวกัน</p>
            </div>
            <a href="api-gateway-demo.html" target="_blank" class="btn btn-primary btn-sm">เปิด API Gateway Simulator ↗</a>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Route</th>
                  <th>หน้าที่</th>
                  <th>หมายเหตุ</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><span class="badge badge-navy font-mono">POST</span></td><td class="font-mono text-xs">/api/v1/orders</td><td>ส่งออเดอร์มารอแพ็ก (แนวทางที่ 2)</td><td class="text-xs text-muted">ยังไม่เรียก PostOne API</td></tr>
                <tr><td><span class="badge badge-navy font-mono">POST</span></td><td class="font-mono text-xs">/api/v1/bookings</td><td>ขอจองเลข Tracking ทันที (แนวทางที่ 1)</td><td class="text-xs text-muted">บังคับ Idempotency-Key</td></tr>
                <tr><td><span class="badge badge-neutral font-mono">GET</span></td><td class="font-mono text-xs">/api/v1/orders/:orderId/labels/pdf</td><td>ดาวน์โหลด PDF 100×150 mm</td><td class="text-xs text-muted">รวมหลายกล่องได้</td></tr>
                <tr><td><span class="badge badge-navy font-mono">POST</span></td><td class="font-mono text-xs">/api/v1/orders/:orderId/labels/reprint</td><td>พิมพ์ซ้ำโดยไม่จองเลขใหม่</td><td class="text-xs text-muted">นับ reprintCount</td></tr>
                <tr><td><span class="badge badge-neutral font-mono">GET</span></td><td class="font-mono text-xs">/api/v1/services</td><td>ดูบริการที่บัญชีมีสิทธิ์ใช้งาน</td><td class="text-xs text-muted">EMS, REG, PAR, ECO</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="split-grid">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">ตัวอย่างคำขอ (cURL Sample)</h2>
              <button type="button" class="btn btn-sm btn-secondary" id="copy-curl-btn">คัดลอก cURL</button>
            </div>
            <div class="card-body">
              <pre class="code-block">${escapeHtml(sampleCurl)}</pre>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">ลำดับการเลือกบัญชีไปรษณีย์ไทย (Account Resolution)</h2>
            </div>
            <div class="card-body flex flex-col gap-2 text-sm">
              <div class="check-item ok"><span>1. Request Override</span><span class="font-mono text-xs">carrierAccountId</span></div>
              <div class="check-item ok"><span>2. Sender Profile</span><span class="font-mono text-xs">SenderProfile.carrierAccountId</span></div>
              <div class="check-item"><span>3. Client Default</span><span class="font-mono text-xs">Client.defaultCarrierAccountId</span></div>
              <p class="text-xs text-muted mt-2">
                ทุกคำขอจะตรวจสอบว่า <code>Client.allowedCarrierAccountIds</code> มีสิทธิ์ใช้งานบัญชีที่ถูกเลือกหรือไม่ก่อนเรียก PostOne API
              </p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render(container, ctx) {
    const accounts = PLS.store.getCarrierAccounts();
    const clients = PLS.store.getApiClients();
    const activeAccts = accounts.filter((a) => a.enabled).length;
    const activeClients = clients.filter((c) => c.enabled).length;

    if (activeTab === 'accounts') {
      ctx.setTopbarActions(`<button type="button" class="btn btn-primary" id="api-add-acct-btn">+ เพิ่มบัญชี PostOne</button>`);
    } else if (activeTab === 'clients') {
      ctx.setTopbarActions(`<button type="button" class="btn btn-primary" id="api-add-cli-btn">+ เพิ่ม API Client</button>`);
    } else {
      ctx.setTopbarActions(`<a href="api-gateway-demo.html" target="_blank" class="btn btn-secondary">เปิด Simulator ↗</a>`);
    }

    let tabBody = '';
    if (activeTab === 'accounts') tabBody = renderAccountsTab(accounts);
    if (activeTab === 'clients') tabBody = renderClientsTab(clients);
    if (activeTab === 'routes') tabBody = renderRoutesTab();

    container.innerHTML = `
      <div class="alert alert-error mb-5" role="alert">
        <div>
          <strong>คำเตือนด้านความปลอดภัย (Production Security Warning):</strong>
          ข้อมูล <strong>API Credentials (Username / Password / Token)</strong> ต้องเก็บบน <strong>Server / Secret Manager เท่านั้น</strong>
          ห้ามเก็บลง Local Storage หรือส่งให้ Browser โดยเด็ดขาด — หน้านี้เป็น UI Prototype ที่เก็บค่าชั่วคราวใน Memory เท่านั้น
        </div>
      </div>

      <section class="api-kpi-grid mb-5" aria-label="สรุปสถานะ API">
        <div class="kpi-card">
          <span class="kpi-label">PostOne Accounts</span>
          <span class="kpi-value">${activeAccts}<span class="text-sm text-muted"> / ${accounts.length}</span></span>
          <span class="kpi-meta">บัญชีขาออกที่เปิดใช้งาน</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Inbound API Clients</span>
          <span class="kpi-value">${activeClients}<span class="text-sm text-muted"> / ${clients.length}</span></span>
          <span class="kpi-meta">POS / Web / ERP ที่เชื่อมได้</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Active Adapter</span>
          <span class="font-bold text-sm" style="margin-top:6px;">MockPostOneAdapter</span>
          <span class="kpi-meta">พร้อมสลับเป็น PostOne API จริง</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Credential Policy</span>
          <span class="font-bold text-sm text-success" style="margin-top:6px;">Server-Side Vault</span>
          <span class="kpi-meta">Prototype: Memory Only</span>
        </div>
      </section>

      <div class="tabs" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'accounts' ? 'active' : ''}" data-tab="accounts" role="tab">1. PostOne Accounts (${accounts.length})</button>
        <button type="button" class="tab-btn ${activeTab === 'clients' ? 'active' : ''}" data-tab="clients" role="tab">2. Inbound API Clients (${clients.length})</button>
        <button type="button" class="tab-btn ${activeTab === 'routes' ? 'active' : ''}" data-tab="routes" role="tab">3. API Routes & Integration Guide</button>
      </div>

      ${tabBody}
    `;

    // Tab switching
    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        render(container, ctx);
      });
    });

    // Topbar actions
    const addAcctBtn = document.getElementById('api-add-acct-btn');
    if (addAcctBtn) addAcctBtn.addEventListener('click', () => openAccountModal(ctx, () => render(container, ctx), null));

    const addCliBtn = document.getElementById('api-add-cli-btn');
    if (addCliBtn) addCliBtn.addEventListener('click', () => openClientModal(ctx, () => render(container, ctx), null));

    // Account actions
    container.querySelectorAll('[data-acct-toggle]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        PLS.store.toggleCarrierAccount(inp.dataset.acctToggle, e.target.checked);
        showToast('อัปเดตสถานะบัญชี PostOne แล้ว', 'success');
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-acct-default]').forEach((btn) => {
      btn.addEventListener('click', () => {
        PLS.store.setDefaultCarrierAccount(btn.dataset.acctDefault);
        showToast('เปลี่ยน Default PostOne Account แล้ว', 'success');
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-acct-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acct = accounts.find((a) => a.id === btn.dataset.acctEdit);
        if (acct) openAccountModal(ctx, () => render(container, ctx), acct);
      });
    });
    container.querySelectorAll('[data-acct-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acct = accounts.find((a) => a.id === btn.dataset.acctDelete);
        ctx.confirmModal({
          title: 'ลบบัญชี PostOne?',
          message: `ต้องการลบบัญชี "${acct ? acct.name : ''}" ใช่หรือไม่?`,
          confirmText: 'ลบบัญชี',
          danger: true,
          onConfirm: () => {
            const res = PLS.store.deleteCarrierAccount(btn.dataset.acctDelete);
            if (!res || !res.ok) {
              showToast((res && res.reason) || 'ไม่สามารถลบบัญชีนี้ได้', 'error');
              return;
            }
            showToast('ลบบัญชี PostOne แล้ว', 'pending');
            render(container, ctx);
          }
        });
      });
    });
    container.querySelectorAll('[data-acct-test]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.acctTest;
        const acct = accounts.find((a) => a.id === id);
        if (!acct) return;
        testingAccountId = id;
        render(container, ctx);
        const res = await PLS.bookingAdapter.testConnection(acct);
        PLS.store.updateCarrierAccountTestResult(id, res.ok, res.testedAt);
        testingAccountId = null;
        showToast(`[${acct.code}] ${res.message}`, res.ok ? 'success' : 'error');
        render(container, ctx);
      });
    });

    // Client actions
    container.querySelectorAll('[data-cli-toggle]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        PLS.store.toggleApiClient(inp.dataset.cliToggle, e.target.checked);
        showToast('อัปเดตสถานะ API Client แล้ว', 'success');
      });
    });
    container.querySelectorAll('[data-cli-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.cliCopy, 'คัดลอก Masked Key Prefix แล้ว'));
    });
    container.querySelectorAll('[data-cli-rotate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextKey = PLS.store.rotateApiClientKey(btn.dataset.cliRotate);
        showToast(`สร้าง Demo Key ใหม่แล้ว: ${nextKey}`, 'success');
        render(container, ctx);
      });
    });
    container.querySelectorAll('[data-cli-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cli = clients.find((c) => c.id === btn.dataset.cliEdit);
        if (cli) openClientModal(ctx, () => render(container, ctx), cli);
      });
    });
    container.querySelectorAll('[data-cli-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cli = clients.find((c) => c.id === btn.dataset.cliDelete);
        ctx.confirmModal({
          title: 'ลบ API Client?',
          message: `ต้องการลบ Client "${cli ? cli.code : ''}" ใช่หรือไม่?`,
          confirmText: 'ลบ Client',
          danger: true,
          onConfirm: () => {
            PLS.store.deleteApiClient(btn.dataset.cliDelete);
            showToast('ลบ API Client แล้ว', 'pending');
            render(container, ctx);
          }
        });
      });
    });

    // Routes tab copy cURL
    const copyCurlBtn = document.getElementById('copy-curl-btn');
    if (copyCurlBtn) {
      copyCurlBtn.addEventListener('click', () => {
        const pre = container.querySelector('pre.code-block');
        if (pre) copyText(pre.textContent, 'คัดลอกตัวอย่าง cURL แล้ว');
      });
    }
  }

  PLS.views = PLS.views || {};
  PLS.views['api-settings'] = { render };
})(window.PLS = window.PLS || {});
