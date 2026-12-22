/* ==========================================================================
   Shared Helpers: IDs, Formatting, Escaping, Clipboard, CSV, Toast
   ========================================================================== */
(function (PLS) {
  function uuid(prefix) {
    const rand = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
    return prefix ? `${prefix}-${rand.slice(0, 8)}` : rand;
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatWeight(kg) {
    const n = Number(kg);
    if (Number.isNaN(n)) return '0.00';
    return n.toFixed(2);
  }

  function badgeHtml(text, cls) {
    return `<span class="badge ${escapeHtml(cls || 'badge-neutral')}"><span class="badge-dot"></span>${escapeHtml(text)}</span>`;
  }

  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type || ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, 3200);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMsg || `คัดลอกแล้ว: ${text}`, 'success');
    } catch (err) {
      showToast('ไม่สามารถคัดลอกข้อความได้', 'error');
    }
  }

  function exportCsv(filename, headers, rows) {
    const escapeCell = (val) => {
      const s = val === null || val === undefined ? '' : String(val);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((row) => row.map(escapeCell).join(','))
    ];
    // UTF-8 BOM for proper Thai rendering in Microsoft Excel
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`ส่งออกไฟล์ ${filename} เรียบร้อย`, 'success');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function maskPhone(phone) {
    const raw = String(phone || '').trim();
    if (!raw) return '-';
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 9) {
      return `${digits.slice(0, 3)}-XXX-${digits.slice(-4)}`;
    }
    return raw.replace(/\d(?=\d{2})/g, 'X');
  }

  function setDynamicPrintPageSize(widthMm, heightMm) {
    let styleEl = document.getElementById('dynamic-print-page');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-print-page';
      document.head.appendChild(styleEl);
    }
    const w = Number(widthMm) || 100;
    const h = Number(heightMm) || 150;
    styleEl.textContent = `@media print { @page { size: ${w}mm ${h}mm; margin: 0; } html, body { width: ${w}mm !important; } }`;
  }

  function isSafeImageDataUrl(url) {
    return typeof url === 'string' && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml)[;,]/i.test(url.trim());
  }

  PLS.helpers = {
    uuid,
    escapeHtml,
    formatDate,
    formatDateTime,
    formatWeight,
    badgeHtml,
    showToast,
    copyText,
    exportCsv,
    clone,
    maskPhone,
    setDynamicPrintPageSize,
    isSafeImageDataUrl
  };
})(window.PLS = window.PLS || {});
