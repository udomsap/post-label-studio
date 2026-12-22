/* ==========================================================================
   Centralized Postal Service Configuration
   Decoupled from Booking Logic. Confirm exact codes with PostOne API in Phase 2.
   ========================================================================== */
(function (PLS) {
  PLS.defaultServices = [
    {
      id: 'svc-ems',
      code: 'EMS',
      nameTh: 'ไปรษณีย์ด่วนพิเศษในประเทศ',
      nameEn: 'EMS Domestic',
      enabled: true,
      maxWeightKg: 20,
      estimatedDays: '1–2 วันทำการ',
      codeStatus: 'Configurable / Pending PostOne Spec',
      notes: 'บริการหลักสำหรับพัสดุด่วนทั่วประเทศ'
    },
    {
      id: 'svc-reg',
      code: 'REG',
      nameTh: 'ไปรษณีย์ลงทะเบียน',
      nameEn: 'Registered Mail',
      enabled: true,
      maxWeightKg: 2,
      estimatedDays: '3–5 วันทำการ',
      codeStatus: 'Configurable / Pending PostOne Spec',
      notes: 'เหมาะสำหรับพัสดุน้ำหนักไม่เกิน 2 กก.'
    },
    {
      id: 'svc-par',
      code: 'PAR',
      nameTh: 'พัสดุไปรษณีย์',
      nameEn: 'Parcel Post',
      enabled: true,
      maxWeightKg: 20,
      estimatedDays: '4–7 วันทำการ',
      codeStatus: 'Configurable / Pending PostOne Spec',
      notes: 'บริการพัสดุธรรมดาราคาประหยัด'
    },
    {
      id: 'svc-eco',
      code: 'ECO',
      nameTh: 'eCo-Post',
      nameEn: 'eCo-Post',
      enabled: true,
      maxWeightKg: 10,
      estimatedDays: '3–5 วันทำการ',
      codeStatus: 'Configurable / Pending PostOne Spec',
      notes: 'สำหรับธุรกิจอีคอมเมิร์ซ น้ำหนักไม่เกิน 10 กก.'
    },
    {
      id: 'svc-jumbo',
      code: 'JMB',
      nameTh: 'EMS Jumbo (บริการอื่น ๆ)',
      nameEn: 'EMS Jumbo / Other',
      enabled: false,
      maxWeightKg: 200,
      estimatedDays: '1–3 วันทำการ',
      codeStatus: 'Configurable / Pending PostOne Spec',
      notes: 'ปิดไว้เป็นค่าเริ่มต้น — ต้องยืนยันสิทธิ์บัญชีใน Production'
    }
  ];
})(window.PLS = window.PLS || {});
