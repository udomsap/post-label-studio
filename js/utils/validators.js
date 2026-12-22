/* ==========================================================================
   Form & Booking Validators
   ========================================================================== */
(function (PLS) {
  function validateRecipient(order) {
    const checks = [];
    const nameOk = !!(order && order.recipientName && order.recipientName.trim().length >= 2);
    checks.push({ key: 'name', label: 'ชื่อผู้รับ', ok: nameOk, message: nameOk ? order.recipientName : 'กรุณาระบุชื่อผู้รับ' });

    const phoneRaw = order && order.recipientPhone ? order.recipientPhone.replace(/[\s-]/g, '') : '';
    const phoneOk = /^0\d{8,9}$/.test(phoneRaw);
    checks.push({ key: 'phone', label: 'เบอร์โทรศัพท์ผู้รับ', ok: phoneOk, message: phoneOk ? order.recipientPhone : 'กรุณาระบุเบอร์โทร 9–10 หลัก (ขึ้นต้นด้วย 0)' });

    const addrOk = !!(
      order &&
      order.recipientAddress && order.recipientAddress.trim().length >= 3 &&
      order.subdistrict && order.subdistrict.trim() &&
      order.district && order.district.trim() &&
      order.province && order.province.trim()
    );
    checks.push({ key: 'address', label: 'ที่อยู่ แขวง/ตำบล เขต/อำเภอ จังหวัด', ok: addrOk, message: addrOk ? `${order.subdistrict}, ${order.district}, ${order.province}` : 'กรุณากรอกที่อยู่ให้ครบถ้วน' });

    const postalOk = !!(order && /^\d{5}$/.test(String(order.postalCode || '').trim()));
    checks.push({ key: 'postalCode', label: 'รหัสไปรษณีย์ (5 หลัก)', ok: postalOk, message: postalOk ? order.postalCode : 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก' });

    return {
      valid: checks.every((c) => c.ok),
      checks
    };
  }

  function validatePackages(packages, service) {
    const checks = [];
    const hasPkg = Array.isArray(packages) && packages.length > 0;
    checks.push({
      key: 'count',
      label: 'จำนวนพัสดุอย่างน้อย 1 ชิ้น',
      ok: hasPkg,
      message: hasPkg ? `ทั้งหมด ${packages.length} ชิ้น` : 'ยังไม่มีพัสดุในออเดอร์นี้'
    });

    if (hasPkg) {
      const invalidWeights = packages.filter((p) => !(Number(p.weightKg) > 0));
      checks.push({
        key: 'weight',
        label: 'น้ำหนักพัสดุทุกชิ้น (> 0 kg)',
        ok: invalidWeights.length === 0,
        message: invalidWeights.length === 0 ? 'น้ำหนักครบถ้วน' : `พบ ${invalidWeights.length} ชิ้นที่ยังไม่ระบุน้ำหนัก`
      });

      if (service && Number(service.maxWeightKg) > 0) {
        const overweight = packages.filter((p) => Number(p.weightKg) > Number(service.maxWeightKg));
        checks.push({
          key: 'maxWeight',
          label: `น้ำหนักไม่เกินข้อกำหนด ${service.code} (${service.maxWeightKg} kg)`,
          ok: overweight.length === 0,
          message: overweight.length === 0
            ? `ทุกชิ้นไม่เกิน ${service.maxWeightKg} kg`
            : `เกินน้ำหนักสูงสุดของบริการ ${service.code} (ไม่เกิน ${service.maxWeightKg} kg)`
        });
      }

      const invalidDims = packages.filter(
        (p) => !(Number(p.widthCm) > 0 && Number(p.lengthCm) > 0 && Number(p.heightCm) >= 0.1)
      );
      checks.push({
        key: 'dimensions',
        label: 'ขนาดพัสดุ กว้าง × ยาว × สูง (> 0 cm)',
        ok: invalidDims.length === 0,
        message: invalidDims.length === 0 ? 'ขนาดครบถ้วน' : `พบ ${invalidDims.length} ชิ้นที่ขนาดไม่ครบ`
      });
    }

    return {
      valid: checks.every((c) => c.ok),
      checks
    };
  }

  PLS.validators = {
    validateRecipient,
    validatePackages
  };
})(window.PLS = window.PLS || {});
