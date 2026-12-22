# POST LABEL STUDIO — Phase 1: HTML Prototype

Independent Web Application สำหรับจำลองการจองหมายเลข Tracking ของไปรษณีย์ไทยและสร้างใบปะหน้าพัสดุขนาด **100 × 150 mm** (HTML5 / CSS3 / Vanilla JavaScript)

> **DEMO MODE**: โปรเจกต์นี้เป็น **Phase 1 HTML Prototype** เท่านั้น
> - ยังไม่ได้เชื่อมต่อ PostOne API หรือ Database จริง
> - หมายเลข Tracking ที่แสดงขึ้นต้นด้วย `DEMO-` เป็นเพียงข้อมูลจำลองสำหรับทดสอบ UI เท่านั้น
> - ห้ามเก็บ API Credentials ลง Local Storage หรือส่งให้ Browser ใน Production

---

## Project Rules (Strict Scope)

1. ไม่เชื่อมต่อ POS เดิม / Marketplace / ระบบคลังสินค้าโดยตรง
2. หนึ่ง Booking Request ต่อหนึ่ง Order (ล็อกออเดอร์ที่จองแล้ว ป้องกันจองซ้ำ)
3. หนึ่ง Order รองรับหลายชิ้นงานทั้ง **กล่องพัสดุ (Box)** และ **ซองจดหมาย (Envelope)** โดยแต่ละชิ้นมี Tracking Number แยกของตัวเอง
4. รองรับ **Custom Paper Sizes** เพิ่มขนาดกระดาษเองได้ (เช่น `100×150 mm` กล่อง, `100×75 mm` / `80×50 mm` ซองจดหมาย) และ **Template B: Postal Format Placeholder** (`"Official Template Pending Verification"`)
5. รองรับ **Batch Multi-Order Printing**, **Reprint** (ไม่จอง Tracking ใหม่) และ **A4 Handover Manifest** (ใบสรุปส่งมอบพัสดุ)
6. รองรับ **Multi-Account PostOne** และ **Multi-Client Inbound API** (`api-gateway-demo.html`) โดยไม่เก็บ Credentials ลง Local Storage

---

## File Structure

```text
post-label-studio/
├── index.html
├── README.md
├── css/
│   ├── tokens.css          # Design system tokens (White / Light Gray / Dark Navy)
│   ├── base.css            # Base reset, typography, utility classes
│   ├── layout.css          # Collapsible sidebar, demo banner, topbar, responsive drawer
│   ├── components.css      # Cards, KPI grid, tables, badges, forms, modals, toasts
│   ├── label-studio.css    # Exact 100×150 mm label preview & Template A/B styles
│   └── print.css           # @page { size: 100mm 150mm; margin: 0; }
└── js/
    ├── config/
    │   ├── appConfig.js    # Centralized config, statuses, paper size, nav items
    │   └── services.js     # Thailand Post services & configurable codes
    ├── utils/
    │   ├── helpers.js      # UUID, date format, HTML escape, clipboard, CSV export, toast
    │   ├── validators.js   # Recipient, postal code, package weight/dimension validators
    │   └── barcode.js      # Pure-JS Code 128B vector SVG barcode generator
    ├── data/
    │   └── mockData.js     # 3 Senders, 12 Orders, 24 Packages (1/2/3/5 pkg orders)
    ├── state/
    │   └── store.js        # Normalized in-memory store (zero credential persistence)
    ├── adapters/
    │   └── bookingAdapter.js # MockPostOneAdapter (swappable for Phase 2 PostOne API)
    ├── templates/
    │   └── labelEngine.js  # Decoupled template engine (Template A & Template B)
    ├── views/
    │   ├── dashboard.js
    │   ├── orders.js
    │   ├── booking.js
    │   ├── history.js
    │   ├── labelStudio.js
    │   ├── senderSettings.js
    │   ├── serviceSettings.js
    │   ├── apiSettings.js
    │   └── systemSettings.js
    └── app.js              # Router, collapsible sidebar, modal shell, bootstrapper
```

---

## External Libraries & Justification

- **Google Fonts (`Noto Sans Thai`)**: ฟอนต์หลักสำหรับแสดงภาษาไทยและอังกฤษคมชัดทั้งบน UI และใบปะหน้า
- **`html2pdf.js` (CDN, Optional)**: ใช้สำหรับดาวน์โหลด PDF ขนาด 100 × 150 mm โดยตรง หากออฟไลน์ระบบจะ Fallback ไปใช้ `window.print()` พร้อม `@page { size: 100mm 150mm; margin: 0; }` อัตโนมัติ
- **Code 128 Barcode**: เขียนด้วย Pure JavaScript (`js/utils/barcode.js`) สร้างเป็น Vector SVG จึงไม่พึ่ง CDN และบาร์โค้ดไม่ถูกยืดผิดสัดส่วน

---

## Data Models (Ready for Phase 2 Database)

- `SenderProfile` — ข้อมูลผู้ส่งหลายโปรไฟล์และโลโก้
- `Order` — ข้อมูลคำสั่งซื้อและผู้รับ
- `Package` — แยกจาก `Order` ผูกด้วย `orderId` และเก็บ `trackingNumber` รายกล่อง
- `TrackingBooking` — ประวัติการจอง (1 Booking ต่อ 1 Order)
- `TrackingAssignment` — ผูก Tracking Number กับแต่ละ Package
- `LabelTemplate` — นิยาม Template แยกจาก Booking Logic
- `LabelDocument` — บันทึกการสร้างและพิมพ์ซ้ำ (Reprint)

---

## How to Run

เปิดไฟล์ `index.html` ในเบราว์เซอร์ได้ทันที (ไม่ใช้ ES Modules เพื่อหลีกเลี่ยง CORS บน `file://`) หรือรันผ่าน Local HTTP Server:

```bash
cd post-label-studio
python -m http.server 8765
# เปิด http://localhost:8765
```

---

## Phase 2 Roadmap

1. พัฒนา Backend API และเชื่อมต่อ Supabase Database
2. แทนที่ `MockPostOneAdapter` ด้วย Server-Side PostOne API Adapter
3. เก็บ API Credentials บน Server Environment / Secret Manager เท่านั้น
4. ยืนยัน Official Postal Template Specification และ Service Codes ที่ได้รับสิทธิ์จริง
