/* ==========================================================================
   Centralized Application Configuration
   ========================================================================== */
(function (PLS) {
  PLS.config = {
    appName: 'POST LABEL STUDIO',
    version: '1.0.0-prototype',
    phase: 'Phase 1: HTML Prototype',
    demoMode: true,
    paper: {
      widthMm: 100,
      heightMm: 150,
      label: '100 × 150 mm'
    },
    trackingStatuses: {
      pending: { label: 'รอดำเนินการ', en: 'Pending', badge: 'badge-pending' },
      booked: { label: 'จองสำเร็จ (Demo)', en: 'Booked (Demo)', badge: 'badge-success' },
      failed: { label: 'จองไม่สำเร็จ', en: 'Failed', badge: 'badge-error' },
      voided: { label: 'ยกเลิกเลขแล้ว (Voided)', en: 'Voided', badge: 'badge-neutral' }
    },
    labelStatuses: {
      pending: { label: 'รอสร้างใบปะหน้า', en: 'Pending Label', badge: 'badge-pending' },
      generated: { label: 'สร้างแล้ว', en: 'Generated', badge: 'badge-success' },
      reprinted: { label: 'พิมพ์ซ้ำแล้ว', en: 'Reprinted', badge: 'badge-neutral' }
    },
    packageStatuses: {
      pending: { label: 'รอจองเลข', badge: 'badge-pending' },
      assigned: { label: 'ได้เลขแล้ว (Demo)', badge: 'badge-success' },
      failed: { label: 'จองล้มเหลว', badge: 'badge-error' }
    },
    navItems: [
      { id: 'dashboard', section: 'OVERVIEW', label: 'Dashboard', title: 'Dashboard', subtitle: 'ภาพรวมคำสั่งซื้อ การจอง Tracking และสถานะใบปะหน้า' },
      { id: 'orders', section: 'OPERATIONS', label: 'Orders', title: 'จัดการออเดอร์ (Orders)', subtitle: 'สร้างและจัดการคำสั่งซื้อพร้อมพัสดุหลายกล่องในหนึ่งออเดอร์' },
      { id: 'booking', section: 'OPERATIONS', label: 'Create Booking', title: 'จองหมายเลข Tracking', subtitle: 'จำลองการส่งคำขอจองผ่าน Mock API Adapter (Demo Mode)' },
      { id: 'history', section: 'OPERATIONS', label: 'Tracking History', title: 'ประวัติการจอง Tracking', subtitle: 'ตรวจสอบรายการจอง ผลตอบกลับ Mock API และส่งออก CSV' },
      { id: 'label-studio', section: 'LABELS', label: 'Label Studio', title: 'Label Studio', subtitle: 'ออกแบบและพรีวิวใบปะหน้าพัสดุขนาดจริง 100 × 150 mm' },
      { id: 'sender-settings', section: 'SETTINGS', label: 'Sender Settings', title: 'ตั้งค่าผู้ส่ง (Sender Profiles)', subtitle: 'จัดการโปรไฟล์ผู้ส่งหลายสาขาและอัปโหลดโลโก้ร้าน' },
      { id: 'service-settings', section: 'SETTINGS', label: 'Service Settings', title: 'ตั้งค่าบริการไปรษณีย์', subtitle: 'เปิด/ปิดบริการและจัดการ Service Codes แยกจาก Booking Logic' },
      { id: 'api-settings', section: 'SETTINGS', label: 'API Settings', title: 'ตั้งค่า API (UI Prototype)', subtitle: 'กำหนด Endpoint และทดสอบการเชื่อมต่อ (ไม่เก็บ Credentials ใน Browser)' },
      { id: 'system-settings', section: 'SETTINGS', label: 'System Settings', title: 'ตั้งค่าระบบ', subtitle: 'ข้อมูลขนาดกระดาษ โหมดทดสอบ และรีเซ็ต Mock Data' }
    ]
  };
})(window.PLS = window.PLS || {});
