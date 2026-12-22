/* ==========================================================================
   Normalized Mock Data (Demo Only — Never Real Thailand Post Tracking)
   Entities: SenderProfile, Order, Package, TrackingBooking,
             TrackingAssignment, LabelTemplate, LabelDocument
   ========================================================================== */
(function (PLS) {
  const DEMO_LOGO_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">
        <rect x="2" y="2" width="44" height="44" rx="6" fill="#000000"/>
        <text x="24" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="800" fill="#FFFFFF">PLS</text>
        <text x="56" y="22" font-family="Arial,sans-serif" font-size="13" font-weight="800" fill="#000000">DEMO STORE</text>
        <text x="56" y="37" font-family="Arial,sans-serif" font-size="9" font-weight="600" fill="#000000">BANGKOK TH</text>
      </svg>`
    );

  function buildInitialData() {
    const senderProfiles = [
      {
        id: 'snd-001',
        name: 'บริษัท เดโม คอมเมิร์ซ จำกัด (สำนักงานใหญ่)',
        phone: '02-000-1122',
        address: '88/12 อาคารเดโมทาวเวอร์ ชั้น 5 ถ.สุขุมวิท',
        subdistrict: 'คลองตันเหนือ',
        district: 'วัฒนา',
        province: 'กรุงเทพมหานคร',
        postalCode: '10110',
        logoDataUrl: DEMO_LOGO_SVG,
        carrierAccountId: 'thp-acct-bkk',
        isDefault: true
      },
      {
        id: 'snd-002',
        name: 'เดโม สโตร์ — ศูนย์กระจายสินค้าปทุมธานี',
        phone: '02-000-3344',
        address: '99/5 หมู่ 3 ถ.พหลโยธิน',
        subdistrict: 'คลองหนึ่ง',
        district: 'คลองหลวง',
        province: 'ปทุมธานี',
        postalCode: '12120',
        logoDataUrl: '',
        carrierAccountId: 'thp-acct-ptm',
        isDefault: false
      },
      {
        id: 'snd-003',
        name: 'เดโม สโตร์ — สาขาเชียงใหม่',
        phone: '053-000-556',
        address: '142 ถ.ห้วยแก้ว',
        subdistrict: 'สุเทพ',
        district: 'เมืองเชียงใหม่',
        province: 'เชียงใหม่',
        postalCode: '50200',
        logoDataUrl: '',
        carrierAccountId: 'thp-acct-cnx',
        isDefault: false
      }
    ];

    const orders = [
      {
        id: 'ord-001',
        orderNumber: 'ORD-2026-0001',
        orderDate: '2026-12-20T09:15:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'EMS',
        recipientName: 'สมชาย ใจดี',
        recipientPhone: '081-234-5678',
        recipientAddress: '123/45 หมู่บ้านสุขใจ ถ.ลาดพร้าว',
        subdistrict: 'จอมพล',
        district: 'จตุจักร',
        province: 'กรุงเทพมหานคร',
        postalCode: '10900',
        notes: 'กรุณาโทรแจ้งก่อนจัดส่ง',
        source: 'pos-api',
        externalOrderId: 'POS-INV-2026-00412',
        fragile: false,
        trackingStatus: 'booked',
        labelStatus: 'generated',
        createdAt: '2026-12-20T09:15:00+07:00'
      },
      {
        id: 'ord-002',
        orderNumber: 'ORD-2026-0002',
        orderDate: '2026-12-20T10:05:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'EMS',
        recipientName: 'สุภาพร รัตนชัย',
        recipientPhone: '089-876-5432',
        recipientAddress: '45/8 ถ.นิมมานเหมินท์ ซอย 9',
        subdistrict: 'สุเทพ',
        district: 'เมืองเชียงใหม่',
        province: 'เชียงใหม่',
        postalCode: '50200',
        notes: 'พัสดุมี 2 กล่อง',
        source: 'pos-api',
        externalOrderId: 'POS-INV-2026-00418',
        fragile: true,
        trackingStatus: 'booked',
        labelStatus: 'reprinted',
        createdAt: '2026-12-20T10:05:00+07:00'
      },
      {
        id: 'ord-003',
        orderNumber: 'ORD-2026-0003',
        orderDate: '2026-12-20T11:20:00+07:00',
        senderProfileId: 'snd-002',
        serviceCode: 'PAR',
        recipientName: 'หจก. เจริญกิจการค้า',
        recipientPhone: '086-555-0199',
        recipientAddress: '77 หมู่ 2 ถ.มิตรภาพ',
        subdistrict: 'ในเมือง',
        district: 'เมืองขอนแก่น',
        province: 'ขอนแก่น',
        postalCode: '40000',
        notes: 'ออเดอร์ 3 กล่อง',
        trackingStatus: 'booked',
        labelStatus: 'pending',
        createdAt: '2026-12-20T11:20:00+07:00'
      },
      {
        id: 'ord-004',
        orderNumber: 'ORD-2026-0004',
        orderDate: '2026-12-20T13:40:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'EMS',
        recipientName: 'บริษัท แกรนด์ออฟฟิศ จำกัด',
        recipientPhone: '02-999-8877',
        recipientAddress: '500 ถ.พระราม 9',
        subdistrict: 'ห้วยขวาง',
        district: 'ห้วยขวาง',
        province: 'กรุงเทพมหานคร',
        postalCode: '10310',
        notes: 'ส่งล็อตใหญ่ 5 กล่อง',
        trackingStatus: 'booked',
        labelStatus: 'generated',
        createdAt: '2026-12-20T13:40:00+07:00'
      },
      {
        id: 'ord-005',
        orderNumber: 'ORD-2026-0005',
        orderDate: '2026-12-20T15:10:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'REG',
        recipientName: 'ณัฐพล วงศ์สุวรรณ',
        recipientPhone: '082-111-2233',
        recipientAddress: '19/2 ซอยอารีย์ 4',
        subdistrict: 'สามเสนใน',
        district: 'พญาไท',
        province: 'กรุงเทพมหานคร',
        postalCode: '10400',
        notes: '',
        trackingStatus: 'booked',
        labelStatus: 'pending',
        createdAt: '2026-12-20T15:10:00+07:00'
      },
      {
        id: 'ord-006',
        orderNumber: 'ORD-2026-0006',
        orderDate: '2026-12-20T16:30:00+07:00',
        senderProfileId: 'snd-002',
        serviceCode: 'ECO',
        recipientName: 'กนกวรรณ ศรีสุข',
        recipientPhone: '084-333-4455',
        recipientAddress: '88 ถ.ราษฎร์ยินดี',
        subdistrict: 'หาดใหญ่',
        district: 'หาดใหญ่',
        province: 'สงขลา',
        postalCode: '90110',
        notes: '',
        trackingStatus: 'booked',
        labelStatus: 'generated',
        createdAt: '2026-12-20T16:30:00+07:00'
      },
      {
        id: 'ord-007',
        orderNumber: 'ORD-2026-0007',
        orderDate: '2026-12-21T08:45:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'EMS',
        recipientName: 'ธนากร มั่นคง',
        recipientPhone: '085-444-6677',
        recipientAddress: '211/3 ถ.บางนา-ตราด',
        subdistrict: 'บางนาใต้',
        district: 'บางนา',
        province: 'กรุงเทพมหานคร',
        postalCode: '10260',
        notes: 'รอจองเลข Tracking',
        trackingStatus: 'pending',
        labelStatus: 'pending',
        createdAt: '2026-12-21T08:45:00+07:00'
      },
      {
        id: 'ord-008',
        orderNumber: 'ORD-2026-0008',
        orderDate: '2026-12-21T09:15:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'ECO',
        recipientName: 'ปิยะนุช วัฒนกุล',
        recipientPhone: '087-222-9988',
        recipientAddress: '34/1 ถ.สุขุมวิท',
        subdistrict: 'ศรีราชา',
        district: 'ศรีราชา',
        province: 'ชลบุรี',
        postalCode: '20110',
        notes: '2 กล่อง ระวังแตก',
        source: 'pos-api',
        externalOrderId: 'WEB-2026-00882',
        fragile: true,
        trackingStatus: 'pending',
        labelStatus: 'pending',
        createdAt: '2026-12-21T09:15:00+07:00'
      },
      {
        id: 'ord-009',
        orderNumber: 'ORD-2026-0009',
        orderDate: '2026-12-21T10:00:00+07:00',
        senderProfileId: 'snd-003',
        serviceCode: 'PAR',
        recipientName: 'ศิริพร ชัยมงคล',
        recipientPhone: '091-555-7788',
        recipientAddress: '62 หมู่ 4 ถ.รอบเมือง',
        subdistrict: 'หมากแข้ง',
        district: 'เมืองอุดรธานี',
        province: 'อุดรธานี',
        postalCode: '41000',
        notes: '',
        trackingStatus: 'pending',
        labelStatus: 'pending',
        createdAt: '2026-12-21T10:00:00+07:00'
      },
      {
        id: 'ord-010',
        orderNumber: 'ORD-2026-0010',
        orderDate: '2026-12-21T10:40:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'EMS',
        recipientName: 'วีระศักดิ์ อินทร์แก้ว',
        recipientPhone: '083-777-1122',
        recipientAddress: '9/14 ถ.เพชรเกษม',
        subdistrict: 'หัวหิน',
        district: 'หัวหิน',
        province: 'ประจวบคีรีขันธ์',
        postalCode: '77110',
        notes: '3 กล่อง รอจอง',
        trackingStatus: 'pending',
        labelStatus: 'pending',
        createdAt: '2026-12-21T10:40:00+07:00'
      },
      {
        id: 'ord-011',
        orderNumber: 'ORD-2026-0011',
        orderDate: '2026-12-21T11:15:00+07:00',
        senderProfileId: 'snd-001',
        serviceCode: 'REG',
        recipientName: 'อภิวัฒน์ สว่างจิต',
        recipientPhone: '088-666-3311',
        recipientAddress: '15 ถ.ราชดำเนิน',
        subdistrict: 'พระปฐมเจดีย์',
        district: 'เมืองนครปฐม',
        province: 'นครปฐม',
        postalCode: '73000',
        notes: 'จำลองกรณี API Timeout',
        trackingStatus: 'failed',
        labelStatus: 'pending',
        createdAt: '2026-12-21T11:15:00+07:00'
      },
      {
        id: 'ord-012',
        orderNumber: 'ORD-2026-0012',
        orderDate: '2026-12-21T11:50:00+07:00',
        senderProfileId: 'snd-002',
        serviceCode: 'EMS',
        recipientName: 'มณีรัตน์ พูนผล',
        recipientPhone: '095-123-9876',
        recipientAddress: '202/7 ถ.เทพกระษัตรี',
        subdistrict: 'ตลาดใหญ่',
        district: 'เมืองภูเก็ต',
        province: 'ภูเก็ต',
        postalCode: '83000',
        notes: 'จำลองกรณี Error จาก Mock API',
        trackingStatus: 'failed',
        labelStatus: 'pending',
        createdAt: '2026-12-21T11:50:00+07:00'
      }
    ];

    const packages = [
      // ord-001 (1 pkg - booked)
      { id: 'pkg-001', orderId: 'ord-001', packageNumber: 1, weightKg: 1.2, widthCm: 20, lengthCm: 30, heightCm: 12, description: 'อุปกรณ์สำนักงาน', trackingNumber: 'DEMO-EMS-0001TH', status: 'assigned' },
      // ord-002 (2 pkgs - booked)
      { id: 'pkg-002', orderId: 'ord-002', packageNumber: 1, weightKg: 0.85, widthCm: 18, lengthCm: 24, heightCm: 10, description: 'กล่องที่ 1 - สินค้า A', trackingNumber: 'DEMO-EMS-0002TH', status: 'assigned' },
      { id: 'pkg-003', orderId: 'ord-002', packageNumber: 2, weightKg: 1.1, widthCm: 20, lengthCm: 25, heightCm: 14, description: 'กล่องที่ 2 - สินค้า B', trackingNumber: 'DEMO-EMS-0003TH', status: 'assigned' },
      // ord-003 (3 pkgs - booked)
      { id: 'pkg-004', orderId: 'ord-003', packageNumber: 1, weightKg: 3.5, widthCm: 30, lengthCm: 40, heightCm: 22, description: 'ลังที่ 1', trackingNumber: 'DEMO-PAR-0004TH', status: 'assigned' },
      { id: 'pkg-005', orderId: 'ord-003', packageNumber: 2, weightKg: 3.2, widthCm: 30, lengthCm: 40, heightCm: 22, description: 'ลังที่ 2', trackingNumber: 'DEMO-PAR-0005TH', status: 'assigned' },
      { id: 'pkg-006', orderId: 'ord-003', packageNumber: 3, weightKg: 2.8, widthCm: 28, lengthCm: 36, heightCm: 20, description: 'ลังที่ 3', trackingNumber: 'DEMO-PAR-0006TH', status: 'assigned' },
      // ord-004 (5 pkgs - booked)
      { id: 'pkg-007', orderId: 'ord-004', packageNumber: 1, weightKg: 2.0, widthCm: 25, lengthCm: 35, heightCm: 15, description: 'ชุดอุปกรณ์ 1/5', trackingNumber: 'DEMO-EMS-0007TH', status: 'assigned' },
      { id: 'pkg-008', orderId: 'ord-004', packageNumber: 2, weightKg: 2.0, widthCm: 25, lengthCm: 35, heightCm: 15, description: 'ชุดอุปกรณ์ 2/5', trackingNumber: 'DEMO-EMS-0008TH', status: 'assigned' },
      { id: 'pkg-009', orderId: 'ord-004', packageNumber: 3, weightKg: 2.1, widthCm: 25, lengthCm: 35, heightCm: 15, description: 'ชุดอุปกรณ์ 3/5', trackingNumber: 'DEMO-EMS-0009TH', status: 'assigned' },
      { id: 'pkg-010', orderId: 'ord-004', packageNumber: 4, weightKg: 1.9, widthCm: 25, lengthCm: 35, heightCm: 15, description: 'ชุดอุปกรณ์ 4/5', trackingNumber: 'DEMO-EMS-0010TH', status: 'assigned' },
      { id: 'pkg-011', orderId: 'ord-004', packageNumber: 5, weightKg: 2.2, widthCm: 25, lengthCm: 35, heightCm: 18, description: 'ชุดอุปกรณ์ 5/5', trackingNumber: 'DEMO-EMS-0011TH', status: 'assigned' },
      // ord-005 (1 envelope - booked)
      { id: 'pkg-012', orderId: 'ord-005', packageNumber: 1, packageType: 'envelope', weightKg: 0.12, widthCm: 23, lengthCm: 16, heightCm: 1, description: 'เอกสารสัญญา (ซอง C5)', trackingNumber: 'DEMO-REG-0012TH', status: 'assigned' },
      // ord-006 (2 pkgs - booked)
      { id: 'pkg-013', orderId: 'ord-006', packageNumber: 1, weightKg: 1.5, widthCm: 22, lengthCm: 30, heightCm: 12, description: 'กล่องสินค้า 1', trackingNumber: 'DEMO-ECO-0013TH', status: 'assigned' },
      { id: 'pkg-014', orderId: 'ord-006', packageNumber: 2, weightKg: 1.6, widthCm: 22, lengthCm: 30, heightCm: 12, description: 'กล่องสินค้า 2', trackingNumber: 'DEMO-ECO-0014TH', status: 'assigned' },
      // ord-007 (1 pkg - pending)
      { id: 'pkg-015', orderId: 'ord-007', packageNumber: 1, weightKg: 0.9, widthCm: 18, lengthCm: 25, heightCm: 10, description: 'อะไหล่ขนาดเล็ก', trackingNumber: '', status: 'pending' },
      // ord-008 (2 pkgs - pending)
      { id: 'pkg-016', orderId: 'ord-008', packageNumber: 1, weightKg: 1.4, widthCm: 20, lengthCm: 28, heightCm: 15, description: 'ชุดแก้วเซรามิก 1', trackingNumber: '', status: 'pending' },
      { id: 'pkg-017', orderId: 'ord-008', packageNumber: 2, weightKg: 1.3, widthCm: 20, lengthCm: 28, heightCm: 15, description: 'ชุดแก้วเซรามิก 2', trackingNumber: '', status: 'pending' },
      // ord-009 (1 pkg - pending)
      { id: 'pkg-018', orderId: 'ord-009', packageNumber: 1, weightKg: 4.0, widthCm: 32, lengthCm: 42, heightCm: 20, description: 'กล่องใหญ่', trackingNumber: '', status: 'pending' },
      // ord-010 (3 pkgs - pending)
      { id: 'pkg-019', orderId: 'ord-010', packageNumber: 1, weightKg: 1.8, widthCm: 24, lengthCm: 32, heightCm: 14, description: 'กล่อง 1', trackingNumber: '', status: 'pending' },
      { id: 'pkg-020', orderId: 'ord-010', packageNumber: 2, weightKg: 1.8, widthCm: 24, lengthCm: 32, heightCm: 14, description: 'กล่อง 2', trackingNumber: '', status: 'pending' },
      { id: 'pkg-021', orderId: 'ord-010', packageNumber: 3, weightKg: 2.0, widthCm: 24, lengthCm: 32, heightCm: 16, description: 'กล่อง 3', trackingNumber: '', status: 'pending' },
      // ord-011 (1 envelope - failed)
      { id: 'pkg-022', orderId: 'ord-011', packageNumber: 1, packageType: 'envelope', weightKg: 0.15, widthCm: 32, lengthCm: 23, heightCm: 1, description: 'เอกสารแนบ (ซอง A4)', trackingNumber: '', status: 'failed' },
      // ord-012 (2 pkgs - failed)
      { id: 'pkg-023', orderId: 'ord-012', packageNumber: 1, weightKg: 1.1, widthCm: 20, lengthCm: 26, heightCm: 12, description: 'กล่อง A', trackingNumber: '', status: 'failed' },
      { id: 'pkg-024', orderId: 'ord-012', packageNumber: 2, weightKg: 1.2, widthCm: 20, lengthCm: 26, heightCm: 12, description: 'กล่อง B', trackingNumber: '', status: 'failed' }
    ];

    const trackingBookings = [
      {
        id: 'bk-001',
        orderId: 'ord-001',
        orderNumber: 'ORD-2026-0001',
        carrierAccountId: 'thp-acct-bkk',
        serviceCode: 'EMS',
        packageCount: 1,
        status: 'booked',
        createdAt: '2026-12-20T09:20:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-002',
        orderId: 'ord-002',
        orderNumber: 'ORD-2026-0002',
        carrierAccountId: 'thp-acct-bkk',
        serviceCode: 'EMS',
        packageCount: 2,
        status: 'booked',
        createdAt: '2026-12-20T10:12:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-003',
        orderId: 'ord-003',
        orderNumber: 'ORD-2026-0003',
        carrierAccountId: 'thp-acct-ptm',
        serviceCode: 'PAR',
        packageCount: 3,
        status: 'booked',
        createdAt: '2026-12-20T11:25:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-004',
        orderId: 'ord-004',
        orderNumber: 'ORD-2026-0004',
        carrierAccountId: 'thp-acct-bkk',
        serviceCode: 'EMS',
        packageCount: 5,
        status: 'booked',
        createdAt: '2026-12-20T13:48:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-005',
        orderId: 'ord-005',
        orderNumber: 'ORD-2026-0005',
        carrierAccountId: 'thp-acct-bkk',
        serviceCode: 'REG',
        packageCount: 1,
        status: 'booked',
        createdAt: '2026-12-20T15:15:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-006',
        orderId: 'ord-006',
        orderNumber: 'ORD-2026-0006',
        carrierAccountId: 'thp-acct-ptm',
        serviceCode: 'ECO',
        packageCount: 2,
        status: 'booked',
        createdAt: '2026-12-20T16:36:00+07:00',
        apiResult: { code: 'MOCK_200', message: 'Demo booking simulated successfully (not real PostOne API)', isDemo: true }
      },
      {
        id: 'bk-007',
        orderId: 'ord-011',
        orderNumber: 'ORD-2026-0011',
        carrierAccountId: 'thp-acct-bkk',
        serviceCode: 'REG',
        packageCount: 1,
        status: 'failed',
        createdAt: '2026-12-21T11:20:00+07:00',
        apiResult: { code: 'MOCK_504', message: 'Simulated Gateway Timeout (Demo Failure)', isDemo: true }
      },
      {
        id: 'bk-008',
        orderId: 'ord-012',
        orderNumber: 'ORD-2026-0012',
        carrierAccountId: 'thp-acct-ptm',
        serviceCode: 'EMS',
        packageCount: 2,
        status: 'failed',
        createdAt: '2026-12-21T11:55:00+07:00',
        apiResult: { code: 'MOCK_503', message: 'Simulated Service Unavailable (Demo Failure)', isDemo: true }
      }
    ];

    const trackingAssignments = packages
      .filter((p) => p.trackingNumber)
      .map((p, idx) => {
        const bk = trackingBookings.find((b) => b.orderId === p.orderId && b.status === 'booked');
        return {
          id: `asn-${String(idx + 1).padStart(3, '0')}`,
          bookingId: bk ? bk.id : '',
          orderId: p.orderId,
          packageId: p.id,
          trackingNumber: p.trackingNumber,
          isMock: true,
          assignedAt: bk ? bk.createdAt : new Date().toISOString()
        };
      });

    const labelTemplates = [
      {
        id: 'custom-minimal',
        name: 'Template A: Custom Minimal (กล่องมาตรฐาน)',
        widthMm: 100,
        heightMm: 150,
        rendererType: 'minimal',
        isSystem: true,
        description: 'ใบปะหน้าขาวดำแบบมินิมอล 100×150 mm สำหรับกล่องพัสดุ',
        status: 'ready'
      },
      {
        id: 'envelope-compact',
        name: 'Envelope Compact (ซองจดหมายแนวนอน)',
        widthMm: 100,
        heightMm: 75,
        rendererType: 'minimal',
        isSystem: true,
        description: 'เลย์เอาต์แนวนอน 100×75 mm สำหรับซองจดหมาย DL / C5 / เอกสาร',
        status: 'ready'
      },
      {
        id: 'postal-placeholder',
        name: 'Template B: Postal Format',
        widthMm: 100,
        heightMm: 150,
        rendererType: 'postal-placeholder',
        isSystem: true,
        description: 'Placeholder สำหรับ Official Postal Template (รอสเปกที่ได้รับอนุญาต)',
        status: 'pending_verification'
      }
    ];

    const labelDocuments = [
      { id: 'doc-001', orderId: 'ord-001', packageIds: ['pkg-001'], templateId: 'custom-minimal', generatedAt: '2026-12-20T09:30:00+07:00', reprintCount: 0 },
      { id: 'doc-002', orderId: 'ord-002', packageIds: ['pkg-002', 'pkg-003'], templateId: 'custom-minimal', generatedAt: '2026-12-20T10:25:00+07:00', reprintCount: 1 },
      { id: 'doc-003', orderId: 'ord-004', packageIds: ['pkg-007', 'pkg-008', 'pkg-009', 'pkg-010', 'pkg-011'], templateId: 'custom-minimal', generatedAt: '2026-12-20T14:00:00+07:00', reprintCount: 0 },
      { id: 'doc-004', orderId: 'ord-006', packageIds: ['pkg-013', 'pkg-014'], templateId: 'custom-minimal', generatedAt: '2026-12-20T16:45:00+07:00', reprintCount: 0 }
    ];

    // Populate initial snapshots and sample handover batch for booked mock orders
    orders.forEach((o) => {
      o.handedOverAt = (o.id === 'ord-001' || o.id === 'ord-002') ? '2026-12-20T17:30:00+07:00' : null;
      if (o.trackingStatus === 'booked') {
        const snd = senderProfiles.find((s) => s.id === o.senderProfileId) || senderProfiles[0];
        const bk = trackingBookings.find((b) => b.orderId === o.id && b.status === 'booked');
        o.carrierAccountId = bk ? bk.carrierAccountId : (snd ? snd.carrierAccountId : 'thp-acct-bkk');
        o.bookedSnapshot = {
          sender: PLS.helpers.clone(snd),
          serviceCode: o.serviceCode,
          carrierAccountId: o.carrierAccountId
        };
      } else {
        o.carrierAccountId = '';
        o.bookedSnapshot = null;
      }
    });

    return {
      senderProfiles,
      orders,
      packages,
      trackingBookings,
      trackingAssignments,
      labelTemplates,
      labelDocuments,
      services: PLS.helpers.clone(PLS.defaultServices),
      carrierAccounts: [
        {
          id: 'thp-acct-bkk',
          code: 'BKK',
          name: 'PostOne สนง.ใหญ่ กทม.',
          contractRef: 'CONTRACT-BKK-01',
          environment: 'sandbox',
          endpoint: 'https://api.example.invalid/postone/bkk/v1',
          authType: 'Bearer Token / OAuth2',
          username: '',
          password: '',
          connectionStatus: 'connected',
          lastTestedAt: '2026-12-21T09:00:00+07:00',
          enabled: true,
          isDefault: true,
          allowedServices: ['EMS', 'REG', 'PAR', 'ECO']
        },
        {
          id: 'thp-acct-ptm',
          code: 'PTM',
          name: 'PostOne คลังปทุมธานี',
          contractRef: 'CONTRACT-PTM-02',
          environment: 'sandbox',
          endpoint: 'https://api.example.invalid/postone/ptm/v1',
          authType: 'Bearer Token / OAuth2',
          username: '',
          password: '',
          connectionStatus: 'disconnected',
          lastTestedAt: null,
          enabled: true,
          isDefault: false,
          allowedServices: ['EMS', 'PAR', 'ECO']
        },
        {
          id: 'thp-acct-cnx',
          code: 'CNX',
          name: 'PostOne สาขาเชียงใหม่',
          contractRef: 'CONTRACT-CNX-03',
          environment: 'sandbox',
          endpoint: 'https://api.example.invalid/postone/cnx/v1',
          authType: 'Bearer Token / OAuth2',
          username: '',
          password: '',
          connectionStatus: 'disconnected',
          lastTestedAt: null,
          enabled: true,
          isDefault: false,
          allowedServices: ['EMS', 'REG']
        }
      ],
      apiClients: [
        {
          id: 'cli-pos-bkk',
          code: 'POS-BKK',
          name: 'POS สาขา กทม.',
          keyPrefix: 'pls_demo_pos_8f92...',
          defaultSenderProfileId: 'snd-001',
          defaultCarrierAccountId: 'thp-acct-bkk',
          allowedCarrierAccountIds: ['thp-acct-bkk', 'thp-acct-ptm'],
          webhookUrl: 'https://pos.example.invalid/webhooks/tracking',
          enabled: true,
          lastUsedAt: '2026-12-22T14:20:00+07:00'
        },
        {
          id: 'cli-web',
          code: 'WEB-STORE',
          name: 'Web Store (เว็บขายของ)',
          keyPrefix: 'pls_demo_web_3a41...',
          defaultSenderProfileId: 'snd-002',
          defaultCarrierAccountId: 'thp-acct-ptm',
          allowedCarrierAccountIds: ['thp-acct-ptm'],
          webhookUrl: 'https://shop.example.invalid/api/shipping-hook',
          enabled: true,
          lastUsedAt: '2026-12-22T11:05:00+07:00'
        },
        {
          id: 'cli-erp',
          code: 'ERP-HQ',
          name: 'ระบบ ERP (ส่วนกลาง)',
          keyPrefix: 'pls_demo_erp_7c10...',
          defaultSenderProfileId: 'snd-001',
          defaultCarrierAccountId: 'thp-acct-bkk',
          allowedCarrierAccountIds: ['thp-acct-bkk', 'thp-acct-ptm', 'thp-acct-cnx'],
          webhookUrl: '',
          enabled: true,
          lastUsedAt: null
        }
      ],
      systemSettings: {
        paperWidthMm: 100,
        paperHeightMm: 150,
        defaultTemplateId: 'custom-minimal',
        autoShowDemoWatermark: true
      },
      nextDemoSeq: 15,
      nextOrderSeq: 13
    };
  }

  PLS.mockData = {
    buildInitialData,
    DEMO_LOGO_SVG
  };
})(window.PLS = window.PLS || {});
