/* ==========================================================================
   POST LABEL STUDIO — App Bootstrapper, Router, Sidebar & Modal Shell
   ========================================================================== */
(function (PLS) {
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
    booking: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/><circle cx="12" cy="12" r="3"/></svg>',
    history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    'label-studio': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    'sender-settings': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
    'service-settings': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 3v5h-7V8Z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
    'api-settings': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    'system-settings': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>'
  };

  let currentRoute = 'dashboard';

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function openModal({ title, body, footer, large }) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="active-modal-backdrop" role="dialog" aria-modal="true" aria-label="${PLS.helpers.escapeHtml(title)}">
        <div class="modal ${large ? 'modal-lg' : ''}">
          <div class="modal-header">
            <h3 class="modal-title">${PLS.helpers.escapeHtml(title)}</h3>
            <button type="button" class="btn btn-sm btn-ghost" data-modal-close aria-label="ปิด">✕</button>
          </div>
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        </div>
      </div>
    `;
    root.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', closeModal));
    const bd = document.getElementById('active-modal-backdrop');
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal();
    });
  }

  function setTopbarActions(html) {
    const el = document.getElementById('topbar-actions');
    if (el) el.innerHTML = html || '';
  }

  function renderSidebar() {
    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;
    let lastSection = '';
    nav.innerHTML = PLS.config.navItems.map((item) => {
      let header = '';
      if (item.section !== lastSection) {
        lastSection = item.section;
        header = `<div class="nav-section-label">${item.section}</div>`;
      }
      const active = item.id === currentRoute ? 'active' : '';
      return `
        ${header}
        <button type="button" class="nav-item ${active}" data-route="${item.id}" title="${item.label}">
          ${ICONS[item.id] || ''}
          <span class="nav-item-label">${item.label}</span>
        </button>
      `;
    }).join('');

    nav.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.dataset.route);
        closeMobileDrawer();
      });
    });
  }

  function navigate(routeId, params) {
    const meta = PLS.config.navItems.find((n) => n.id === routeId) || PLS.config.navItems[0];
    currentRoute = meta.id;

    document.getElementById('page-title').textContent = meta.title;
    document.getElementById('page-subtitle').textContent = meta.subtitle;
    renderSidebar();

    const main = document.getElementById('main-content');
    const view = PLS.views && PLS.views[currentRoute];
    if (view && typeof view.render === 'function') {
      view.render(main, ctx, params || {});
    } else {
      main.innerHTML = `<div class="card"><div class="card-body">View not found: ${currentRoute}</div></div>`;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function closeMobileDrawer() {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  function confirmModal({ title, message, confirmText, danger, onConfirm }) {
    openModal({
      title: title || 'ยืนยันการทำรายการ',
      body: `<p class="text-sm" style="line-height:1.6;">${PLS.helpers.escapeHtml(message || 'คุณต้องการดำเนินการนี้ใช่หรือไม่?')}</p>`,
      footer: `
        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-confirm-btn">${PLS.helpers.escapeHtml(confirmText || 'ยืนยัน')}</button>
      `
    });
    const btn = document.getElementById('modal-confirm-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      });
    }
  }

  const ctx = {
    navigate,
    openModal,
    closeModal,
    confirmModal,
    setTopbarActions
  };

  function init() {
    const shell = document.getElementById('app-shell');
    const sidebar = document.getElementById('sidebar');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const backdrop = document.getElementById('sidebar-backdrop');

    collapseBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      shell.classList.toggle('sidebar-collapsed');
    });

    mobileBtn.addEventListener('click', () => {
      sidebar.classList.add('mobile-open');
      backdrop.classList.add('open');
    });

    backdrop.addEventListener('click', closeMobileDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    navigate('dashboard');
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.PLS = window.PLS || {});
