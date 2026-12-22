/* ==========================================================================
   Centralized State Store (Sanitized Non-Credential Persistence + Integrity)
   API Credentials (username / password) are NEVER stored in LocalStorage.
   ========================================================================== */
(function (PLS) {
  const STORAGE_KEY = 'pls_prototype_state_v2';
  const listeners = new Set();

  function stripCredentialsForStorage(rawState) {
    const copy = PLS.helpers.clone(rawState);
    if (Array.isArray(copy.carrierAccounts)) {
      copy.carrierAccounts = copy.carrierAccounts.map((a) => ({
        ...a,
        username: '',
        password: ''
      }));
    }
    return copy;
  }

  function loadInitialState() {
    const fresh = PLS.mockData.buildInitialData();
    try {
      const saved = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.packages)) {
          return Object.assign(fresh, parsed);
        }
      }
    } catch (e) {
      // Fallback gracefully to in-memory state if localStorage is unavailable
    }
    return fresh;
  }

  function persistSanitizedState(currentState) {
    try {
      if (window.localStorage) {
        const safeCopy = stripCredentialsForStorage(currentState);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeCopy));
      }
    } catch (e) {
      // Ignore quota / file:// storage restrictions gracefully
    }
  }

  let state = loadInitialState();

  function emit() {
    persistSanitizedState(state);
    listeners.forEach((fn) => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function resetMockData() {
    try {
      if (window.localStorage) window.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    state = PLS.mockData.buildInitialData();
    emit();
  }

  // Queries
  function getOrders() {
    return [...state.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getOrderById(orderId) {
    return state.orders.find((o) => o.id === orderId) || null;
  }

  function getPackagesByOrder(orderId) {
    return state.packages
      .filter((p) => p.orderId === orderId)
      .sort((a, b) => a.packageNumber - b.packageNumber);
  }

  function getSenderById(senderId) {
    return (
      state.senderProfiles.find((s) => s.id === senderId) ||
      state.senderProfiles.find((s) => s.isDefault) ||
      state.senderProfiles[0] ||
      null
    );
  }

  function getServiceByCode(code) {
    return state.services.find((s) => s.code === code) || null;
  }

  function getEnabledServices() {
    return state.services.filter((s) => s.enabled);
  }

  function getSummaryStats() {
    const totalOrders = state.orders.length;
    const pendingBooking = state.orders.filter((o) => o.trackingStatus === 'pending').length;
    const successfulBooking = state.orders.filter((o) => o.trackingStatus === 'booked').length;
    const failedBooking = state.orders.filter((o) => o.trackingStatus === 'failed').length;
    const totalPackages = state.packages.length;
    // Count only orders that already have booked tracking numbers and await label printing
    const pendingLabels = state.orders.filter((o) => o.trackingStatus === 'booked' && o.labelStatus === 'pending').length;
    return { totalOrders, pendingBooking, successfulBooking, failedBooking, totalPackages, pendingLabels };
  }

  // Monotonic Order Numbering & Uniqueness
  function peekNextOrderNumber() {
    const year = new Date().getFullYear();
    let seq = Number(state.nextOrderSeq) || (state.orders.length + 1);
    let candidate = `ORD-${year}-${String(seq).padStart(4, '0')}`;
    while (isOrderNumberTaken(candidate, null)) {
      seq += 1;
      candidate = `ORD-${year}-${String(seq).padStart(4, '0')}`;
    }
    state.nextOrderSeq = seq;
    return candidate;
  }

  function isOrderNumberTaken(orderNumber, excludeOrderId) {
    const norm = String(orderNumber || '').trim().toLowerCase();
    if (!norm) return false;
    return state.orders.some((o) => o.id !== excludeOrderId && String(o.orderNumber || '').trim().toLowerCase() === norm);
  }

  // Order CRUD
  function saveOrder(orderPayload, packagePayloads) {
    const now = new Date().toISOString();
    let order = orderPayload.id ? getOrderById(orderPayload.id) : null;

    if (order) {
      if (order.trackingStatus === 'booked') {
        // Locked order: only notes & fragile flag may be updated without resetting booking
        order.notes = orderPayload.notes || '';
        order.fragile = Boolean(orderPayload.fragile);
        if (Array.isArray(packagePayloads)) {
          const existingPkgs = getPackagesByOrder(order.id);
          existingPkgs.forEach((ep, idx) => {
            if (packagePayloads[idx] && typeof packagePayloads[idx].description === 'string') {
              ep.description = packagePayloads[idx].description;
            }
          });
        }
        emit();
        return order;
      }
      Object.assign(order, orderPayload);
    } else {
      order = {
        id: PLS.helpers.uuid('ord'),
        orderNumber: orderPayload.orderNumber,
        orderDate: orderPayload.orderDate || now,
        senderProfileId: orderPayload.senderProfileId,
        carrierAccountId: '',
        serviceCode: orderPayload.serviceCode || 'EMS',
        recipientName: orderPayload.recipientName,
        recipientPhone: orderPayload.recipientPhone,
        recipientAddress: orderPayload.recipientAddress,
        subdistrict: orderPayload.subdistrict,
        district: orderPayload.district,
        province: orderPayload.province,
        postalCode: orderPayload.postalCode,
        notes: orderPayload.notes || '',
        source: orderPayload.source || 'manual',
        externalOrderId: orderPayload.externalOrderId || '',
        fragile: Boolean(orderPayload.fragile),
        trackingStatus: 'pending',
        labelStatus: 'pending',
        handedOverAt: null,
        bookedSnapshot: null,
        createdAt: now
      };
      state.orders.push(order);
      state.nextOrderSeq = (Number(state.nextOrderSeq) || state.orders.length) + 1;
    }

    const existingById = new Map(getPackagesByOrder(order.id).map((p) => [p.id, p]));
    state.packages = state.packages.filter((p) => p.orderId !== order.id);

    packagePayloads.forEach((p, idx) => {
      const prev = p.id ? existingById.get(p.id) : null;
      state.packages.push({
        id: prev ? prev.id : PLS.helpers.uuid('pkg'),
        orderId: order.id,
        packageNumber: idx + 1,
        packageType: p.packageType || 'box',
        weightKg: Number(p.weightKg) || 0,
        widthCm: Number(p.widthCm) || 0,
        lengthCm: Number(p.lengthCm) || 0,
        heightCm: Number(p.heightCm) || 0,
        description: p.description || '',
        trackingNumber: prev ? prev.trackingNumber : '',
        status: prev ? prev.status : 'pending'
      });
    });

    const updatedPkgs = getPackagesByOrder(order.id);
    if (order.trackingStatus === 'booked' && updatedPkgs.some((p) => !p.trackingNumber)) {
      order.trackingStatus = 'pending';
      order.labelStatus = 'pending';
      order.bookedSnapshot = null;
    }

    emit();
    return order;
  }

  function resetOrderBooking(orderId) {
    const order = getOrderById(orderId);
    if (!order) return false;
    // Mark previous active bookings & assignments as voided
    state.trackingBookings.forEach((b) => {
      if (b.orderId === orderId && b.status === 'booked') {
        b.status = 'voided';
      }
    });
    state.trackingAssignments.forEach((a) => {
      if (a.orderId === orderId) {
        a.isVoided = true;
      }
    });
    state.packages.forEach((p) => {
      if (p.orderId === orderId) {
        p.trackingNumber = '';
        p.status = 'pending';
      }
    });
    order.trackingStatus = 'pending';
    order.labelStatus = 'pending';
    order.handedOverAt = null;
    order.bookedSnapshot = null;
    emit();
    return true;
  }

  function deleteOrder(orderId) {
    const order = getOrderById(orderId);
    if (!order) return { ok: false, reason: 'ไม่พบออเดอร์' };
    if (order.trackingStatus === 'booked') {
      return { ok: false, reason: 'ห้ามลบออเดอร์ที่จองเลขแล้ว กรุณารีเซ็ต/ยกเลิกการจองก่อน' };
    }
    state.orders = state.orders.filter((o) => o.id !== orderId);
    state.packages = state.packages.filter((p) => p.orderId !== orderId);
    state.trackingBookings = state.trackingBookings.filter((b) => b.orderId !== orderId);
    state.trackingAssignments = state.trackingAssignments.filter((a) => a.orderId !== orderId);
    state.labelDocuments = state.labelDocuments.filter((d) => d.orderId !== orderId);
    emit();
    return { ok: true };
  }

  // Booking persistence (stores carrierAccountId + immutable bookedSnapshot)
  function recordBookingResult({ orderId, serviceCode, carrierAccountId, response }) {
    const order = getOrderById(orderId);
    if (!order) return null;

    const orderPkgs = getPackagesByOrder(orderId);
    const resolvedAcctId = carrierAccountId || (response.requestSummary && response.requestSummary.carrierAccountId) || '';
    const booking = {
      id: response.bookingId || PLS.helpers.uuid('bk'),
      orderId: order.id,
      orderNumber: order.orderNumber,
      carrierAccountId: resolvedAcctId,
      serviceCode,
      packageCount: orderPkgs.length,
      status: response.success ? 'booked' : 'failed',
      createdAt: response.timestamp || new Date().toISOString(),
      apiResult: {
        code: response.code,
        message: response.message,
        isDemo: true
      }
    };
    state.trackingBookings.unshift(booking);

    order.serviceCode = serviceCode;
    order.trackingStatus = response.success ? 'booked' : 'failed';

    if (response.success && Array.isArray(response.assignments)) {
      const senderSnap = PLS.helpers.clone(getSenderById(order.senderProfileId));
      order.carrierAccountId = resolvedAcctId;
      order.bookedSnapshot = {
        sender: senderSnap,
        serviceCode,
        carrierAccountId: resolvedAcctId
      };
      response.assignments.forEach((a) => {
        const pkg = state.packages.find((p) => p.id === a.packageId);
        if (pkg) {
          pkg.trackingNumber = a.trackingNumber;
          pkg.status = 'assigned';
        }
        state.trackingAssignments.push({
          id: PLS.helpers.uuid('asn'),
          bookingId: booking.id,
          orderId: order.id,
          packageId: a.packageId,
          trackingNumber: a.trackingNumber,
          isMock: true,
          isVoided: false,
          assignedAt: booking.createdAt
        });
      });
    } else {
      orderPkgs.forEach((pkg) => {
        if (!pkg.trackingNumber) pkg.status = 'failed';
      });
    }

    emit();
    return booking;
  }

  function markOrdersHandedOver(orderIds) {
    const idSet = new Set(orderIds || []);
    const now = new Date().toISOString();
    let count = 0;
    state.orders.forEach((o) => {
      if (idSet.has(o.id) && o.trackingStatus === 'booked') {
        o.handedOverAt = now;
        count += 1;
      }
    });
    emit();
    return count;
  }

  function nextDemoTrackingSeq() {
    const seq = state.nextDemoSeq;
    state.nextDemoSeq += 1;
    return seq;
  }

  // Label Documents (cumulative reprintCount & automatic reprint detection)
  function recordLabelDocument({ orderId, packageIds, templateId, isReprint }) {
    const order = getOrderById(orderId);
    const prevDocs = state.labelDocuments.filter((d) => d.orderId === orderId);
    const hasPrintedBefore = prevDocs.length > 0 || (order && order.labelStatus !== 'pending');
    const actualReprint = Boolean(isReprint || hasPrintedBefore);
    const maxPrev = prevDocs.reduce((m, d) => Math.max(m, Number(d.reprintCount) || 0), 0);
    const nextReprintCount = actualReprint ? (prevDocs.length ? maxPrev + 1 : 1) : 0;

    const doc = {
      id: PLS.helpers.uuid('doc'),
      orderId,
      packageIds: [...packageIds],
      templateId,
      generatedAt: new Date().toISOString(),
      reprintCount: nextReprintCount
    };
    state.labelDocuments.unshift(doc);
    if (order) {
      order.labelStatus = actualReprint ? 'reprinted' : 'generated';
    }
    emit();
    return doc;
  }

  // Sender Profiles CRUD
  function saveSenderProfile(payload) {
    if (payload.isDefault) {
      state.senderProfiles.forEach((s) => { s.isDefault = false; });
    }
    let existing = payload.id ? state.senderProfiles.find((s) => s.id === payload.id) : null;
    if (existing) {
      Object.assign(existing, payload);
    } else {
      existing = {
        id: PLS.helpers.uuid('snd'),
        name: payload.name,
        phone: payload.phone,
        address: payload.address,
        subdistrict: payload.subdistrict,
        district: payload.district,
        province: payload.province,
        postalCode: payload.postalCode,
        logoDataUrl: payload.logoDataUrl || '',
        carrierAccountId: payload.carrierAccountId || '',
        isDefault: Boolean(payload.isDefault) || state.senderProfiles.length === 0
      };
      state.senderProfiles.push(existing);
    }
    emit();
    return existing;
  }

  function setDefaultSender(senderId) {
    state.senderProfiles.forEach((s) => {
      s.isDefault = s.id === senderId;
    });
    emit();
  }

  function deleteSenderProfile(senderId) {
    if (state.senderProfiles.length <= 1) {
      return { ok: false, reason: 'ต้องมี Sender Profile อย่างน้อย 1 รายการ' };
    }
    const inUse = state.orders.some((o) => o.senderProfileId === senderId);
    if (inUse) {
      return { ok: false, reason: 'ไม่สามารถลบได้ เนื่องจากมีออเดอร์ที่ผูกกับผู้ส่งนี้อยู่' };
    }
    state.senderProfiles = state.senderProfiles.filter((s) => s.id !== senderId);
    if (!state.senderProfiles.some((s) => s.isDefault)) {
      state.senderProfiles[0].isDefault = true;
    }
    emit();
    return { ok: true };
  }

  // Services
  function toggleService(serviceCode, enabled) {
    const svc = getServiceByCode(serviceCode);
    if (svc) {
      svc.enabled = Boolean(enabled);
      emit();
    }
  }

  // Label Templates
  function getLabelTemplates() {
    return state.labelTemplates || [];
  }

  function getTemplateById(templateId) {
    const list = getLabelTemplates();
    return list.find((t) => t.id === templateId) || list[0] || null;
  }

  function saveLabelTemplate(payload) {
    const list = state.labelTemplates;
    let existing = payload.id ? list.find((t) => t.id === payload.id) : null;
    if (existing) {
      Object.assign(existing, payload);
    } else {
      existing = {
        id: PLS.helpers.uuid('tpl'),
        name: payload.name,
        widthMm: Number(payload.widthMm) || 100,
        heightMm: Number(payload.heightMm) || 75,
        rendererType: 'minimal',
        isSystem: false,
        description: payload.description || `ขนาดกำหนดเอง ${payload.widthMm}×${payload.heightMm} mm`,
        status: 'ready'
      };
      list.push(existing);
    }
    emit();
    return existing;
  }

  function deleteLabelTemplate(templateId) {
    const tpl = getTemplateById(templateId);
    if (!tpl || tpl.isSystem) return false;
    state.labelTemplates = state.labelTemplates.filter((t) => t.id !== templateId);
    emit();
    return true;
  }

  // Outbound PostOne Carrier Accounts (memory-only credentials)
  function getCarrierAccounts() {
    return state.carrierAccounts || [];
  }

  function getCarrierAccountById(accountId) {
    const list = getCarrierAccounts();
    return list.find((a) => a.id === accountId) || list.find((a) => a.isDefault) || list[0] || null;
  }

  function saveCarrierAccount(payload) {
    const list = state.carrierAccounts;
    if (payload.isDefault) {
      list.forEach((a) => { a.isDefault = false; });
    }
    let existing = payload.id ? list.find((a) => a.id === payload.id) : null;
    if (existing) {
      Object.assign(existing, payload);
    } else {
      existing = {
        id: PLS.helpers.uuid('thp-acct'),
        code: (payload.code || 'NEW').toUpperCase(),
        name: payload.name,
        contractRef: payload.contractRef || '',
        environment: payload.environment || 'sandbox',
        endpoint: payload.endpoint || '',
        authType: payload.authType || 'Bearer Token / OAuth2',
        username: payload.username || '',
        password: payload.password || '',
        connectionStatus: 'disconnected',
        lastTestedAt: null,
        enabled: payload.enabled !== false,
        isDefault: Boolean(payload.isDefault) || list.length === 0,
        allowedServices: Array.isArray(payload.allowedServices) ? payload.allowedServices : ['EMS']
      };
      list.push(existing);
    }
    emit();
    return existing;
  }

  function setDefaultCarrierAccount(accountId) {
    state.carrierAccounts.forEach((a) => { a.isDefault = a.id === accountId; });
    emit();
  }

  function toggleCarrierAccount(accountId, enabled) {
    const acct = state.carrierAccounts.find((a) => a.id === accountId);
    if (acct) {
      acct.enabled = Boolean(enabled);
      emit();
    }
  }

  function updateCarrierAccountTestResult(accountId, ok, testedAt) {
    const acct = state.carrierAccounts.find((a) => a.id === accountId);
    if (acct) {
      acct.connectionStatus = ok ? 'connected' : 'disconnected';
      acct.lastTestedAt = testedAt || new Date().toISOString();
      emit();
    }
  }

  function deleteCarrierAccount(accountId) {
    if (state.carrierAccounts.length <= 1) {
      return { ok: false, reason: 'ต้องมีบัญชี PostOne อย่างน้อย 1 บัญชี' };
    }
    const usedBySender = state.senderProfiles.some((s) => s.carrierAccountId === accountId);
    const usedByBooking = state.trackingBookings.some((b) => b.carrierAccountId === accountId);
    const usedByClient = state.apiClients.some(
      (c) => c.defaultCarrierAccountId === accountId || (c.allowedCarrierAccountIds || []).includes(accountId)
    );
    if (usedBySender || usedByBooking || usedByClient) {
      return { ok: false, reason: 'ไม่สามารถลบได้ เนื่องจากมีผู้ส่ง / API Client / ประวัติการจองอ้างอิงบัญชีนี้อยู่' };
    }
    state.carrierAccounts = state.carrierAccounts.filter((a) => a.id !== accountId);
    if (!state.carrierAccounts.some((a) => a.isDefault)) {
      state.carrierAccounts[0].isDefault = true;
    }
    emit();
    return { ok: true };
  }

  // Inbound API Clients
  function getApiClients() {
    return state.apiClients || [];
  }

  function saveApiClient(payload) {
    const list = state.apiClients;
    let existing = payload.id ? list.find((c) => c.id === payload.id) : null;
    if (existing) {
      Object.assign(existing, payload);
    } else {
      const code = (payload.code || 'CLIENT').toUpperCase().replace(/\s+/g, '-');
      existing = {
        id: PLS.helpers.uuid('cli'),
        code,
        name: payload.name,
        keyPrefix: `pls_demo_${Math.random().toString(16).slice(2, 6)}...`,
        defaultSenderProfileId: payload.defaultSenderProfileId || '',
        defaultCarrierAccountId: payload.defaultCarrierAccountId || '',
        allowedCarrierAccountIds: Array.isArray(payload.allowedCarrierAccountIds) ? payload.allowedCarrierAccountIds : [],
        webhookUrl: payload.webhookUrl || '',
        enabled: payload.enabled !== false,
        lastUsedAt: null
      };
      list.push(existing);
    }
    emit();
    return existing;
  }

  function toggleApiClient(clientId, enabled) {
    const cli = state.apiClients.find((c) => c.id === clientId);
    if (cli) {
      cli.enabled = Boolean(enabled);
      emit();
    }
  }

  function rotateApiClientKey(clientId) {
    const cli = state.apiClients.find((c) => c.id === clientId);
    if (cli) {
      cli.keyPrefix = `pls_demo_${Math.random().toString(16).slice(2, 6)}...`;
      emit();
      return cli.keyPrefix;
    }
    return null;
  }

  function deleteApiClient(clientId) {
    state.apiClients = state.apiClients.filter((c) => c.id !== clientId);
    emit();
  }

  // System Settings
  function updateSystemSettings(patch) {
    Object.assign(state.systemSettings, patch);
    emit();
  }

  function getSanitizedSnapshot() {
    const copy = PLS.helpers.clone(state);
    if (Array.isArray(copy.carrierAccounts)) {
      copy.carrierAccounts = copy.carrierAccounts.map((a) => ({
        ...a,
        username: a.username ? '***REDACTED***' : '',
        password: a.password ? '***REDACTED***' : ''
      }));
    }
    return copy;
  }

  PLS.store = {
    getState,
    subscribe,
    resetMockData,
    getOrders,
    getOrderById,
    getPackagesByOrder,
    getSenderById,
    getServiceByCode,
    getEnabledServices,
    getSummaryStats,
    peekNextOrderNumber,
    isOrderNumberTaken,
    saveOrder,
    resetOrderBooking,
    deleteOrder,
    recordBookingResult,
    markOrdersHandedOver,
    nextDemoTrackingSeq,
    recordLabelDocument,
    getLabelTemplates,
    getTemplateById,
    saveLabelTemplate,
    deleteLabelTemplate,
    saveSenderProfile,
    setDefaultSender,
    deleteSenderProfile,
    toggleService,
    getCarrierAccounts,
    getCarrierAccountById,
    saveCarrierAccount,
    setDefaultCarrierAccount,
    toggleCarrierAccount,
    updateCarrierAccountTestResult,
    deleteCarrierAccount,
    getApiClients,
    saveApiClient,
    toggleApiClient,
    rotateApiClientKey,
    deleteApiClient,
    updateSystemSettings,
    getSanitizedSnapshot
  };
})(window.PLS = window.PLS || {});
