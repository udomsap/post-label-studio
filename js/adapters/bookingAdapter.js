/* ==========================================================================
   Booking API Adapter Interface & MockPostOneAdapter
   Phase 1 uses MockPostOneAdapter for UI testing only.
   Phase 2 replaces this adapter with a Server-Side PostOne API Adapter.
   ========================================================================== */
(function (PLS) {
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  const MockPostOneAdapter = {
    name: 'MockPostOneAdapter (Demo Mode)',
    isDemo: true,

    async createBooking({ order, packages, service, carrierAccount, simulateFailure }) {
      await delay(550);
      const timestamp = new Date().toISOString();
      const bookingId = PLS.helpers.uuid('bk');
      const acctId = carrierAccount ? carrierAccount.id : 'thp-acct-default';

      if (simulateFailure) {
        return {
          success: false,
          isDemo: true,
          adapter: this.name,
          bookingId,
          code: 'MOCK_503',
          message: 'จำลองข้อผิดพลาด: PostOne API ไม่ตอบสนองชั่วคราว (Simulated Error)',
          disclaimer: 'ผลลัพธ์นี้เป็นข้อมูลจำลองใน Prototype เท่านั้น ไม่ใช่ข้อผิดพลาดจากไปรษณีย์ไทยจริง',
          timestamp,
          requestSummary: {
            orderNumber: order.orderNumber,
            carrierAccountId: acctId,
            serviceCode: service.code,
            requestedTrackingCount: packages.length
          },
          assignments: []
        };
      }

      const assignments = packages.map((pkg) => {
        const seq = String(PLS.store.nextDemoTrackingSeq()).padStart(4, '0');
        return {
          packageId: pkg.id,
          packageNumber: pkg.packageNumber,
          trackingNumber: `DEMO-${service.code}-${seq}TH`,
          isMock: true
        };
      });

      return {
        success: true,
        isDemo: true,
        adapter: this.name,
        bookingId,
        code: 'MOCK_200',
        message: `จำลองการจองหมายเลข Tracking สำเร็จ ${assignments.length} กล่อง (Demo Only)`,
        disclaimer: 'หมายเลขขึ้นต้นด้วย DEMO- เป็นเพียงข้อมูลตัวอย่างสำหรับทดสอบ UI เท่านั้น ไม่ใช่เลขจริงจากไปรษณีย์ไทย',
        timestamp,
        requestSummary: {
          orderNumber: order.orderNumber,
          carrierAccountId: acctId,
          serviceCode: service.code,
          requestedTrackingCount: packages.length
        },
        assignments
      };
    },

    async testConnection(apiConfig) {
      await delay(450);
      const hasEndpoint = Boolean(apiConfig && apiConfig.endpoint && apiConfig.endpoint.trim());
      if (!hasEndpoint) {
        return {
          ok: false,
          isDemo: true,
          message: 'กรุณาระบุ API Endpoint ก่อนทดสอบ'
        };
      }
      return {
        ok: true,
        isDemo: true,
        environment: apiConfig.environment || 'sandbox',
        message: 'จำลองการเชื่อมต่อสำเร็จ (UI Prototype เท่านั้น — ยังไม่มีการเรียกเครือข่ายจริงไปยัง PostOne API)',
        testedAt: new Date().toISOString()
      };
    }
  };

  PLS.bookingAdapter = MockPostOneAdapter;
})(window.PLS = window.PLS || {});
