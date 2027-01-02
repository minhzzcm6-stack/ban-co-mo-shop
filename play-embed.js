/* Bàn Cờ Mở — nhúng bàn chơi thử Chấp Hết-style vào trang cửa hàng.
   Dùng chung cấu hình PLAY (play-config.js + play-config.baked.js + localStorage admin).
   Mỗi biến thể là một iframe cùng nguồn tới trang chơi riêng, nên cấu hình và
   giao diện luôn khớp nhau; iframe chỉ được tạo khi người dùng mở biến thể đó. */
(function (root) {
  'use strict';

  var VARIANTS = {
    xiangqi: {
      key: 'xiangqi', name: 'Cờ Tướng', sub: 'Pikafish · bàn cờ gỗ', file: 'trai-nghiem.html'
    },
    jieqi: {
      key: 'jieqi', name: 'Cờ Úp', sub: 'Jieqi · quân úp lật mặt', file: 'trai-nghiem-co-up.html'
    }
  };

  function fallbackCfg() {
    return {
      enabled: false, defaultMode: 'xiangqi',
      title: 'Chơi thử Cờ Tướng & Cờ Úp',
      subtitle: 'Đấu với AI ngay trên trình duyệt — Cờ Tướng Pikafish và Cờ Úp (Jieqi), cùng giao diện bàn cờ gỗ đẹp mắt.',
      xiangqi: { enabled: false }, jieqi: { enabled: false }
    };
  }
  function getCfg() {
    // Fail-closed: chỉ mở khi đã xác minh được config từ server.
    try {
      if (root.__BCM_CFG_OK__ !== true) return fallbackCfg();
    } catch (e0) { return fallbackCfg(); }
    if (root.BCMPlayConfig && root.BCMPlayConfig.get) {
      try { return root.BCMPlayConfig.get(); } catch (e) {}
    }
    return fallbackCfg();
  }
  function enabledModes(cfg) {
    var list = [];
    if (!cfg || cfg.enabled === false) return list;
    if (!cfg.xiangqi || cfg.xiangqi.enabled !== false) list.push('xiangqi');
    if (!cfg.jieqi || cfg.jieqi.enabled !== false) list.push('jieqi');
    return list;
  }
  function preferredMode(cfg, modes) {
    if (modes.indexOf(cfg.defaultMode) >= 0) return cfg.defaultMode;
    return modes[0] || 'xiangqi';
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var instances = [];

  function mount(host) {
    if (!host || host.__bcmPlayEmbed) return host && host.__bcmPlayEmbed;
    var state = { cfg: null, modes: [], active: null, frames: {}, tabs: {}, wrap: null };
    var tabsEl = el('div', 'play-embed-tabs');
    tabsEl.setAttribute('role', 'tablist');
    tabsEl.setAttribute('aria-label', 'Chọn biến thể chơi thử');
    var stage = el('div', 'play-embed-stage');
    var frame = el('div', 'play-embed-frame');
    var loading = el('div', 'play-embed-loading', 'Đang mở bàn cờ…');
    var links = el('div', 'play-embed-links');
    var notice = el('div', 'play-embed-notice');
    notice.hidden = true;
    frame.appendChild(loading);
    stage.appendChild(frame);
    stage.appendChild(notice);
    host.appendChild(tabsEl);
    host.appendChild(stage);
    host.appendChild(links);

    function makeTab(mode) {
      var info = VARIANTS[mode];
      var b = el('button', 'play-embed-tab');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('data-play-mode', mode);
      b.appendChild(el('strong', '', info.name));
      b.appendChild(el('small', '', info.sub));
      b.addEventListener('click', function () { select(mode); });
      return b;
    }

    function ensureFrame(mode) {
      if (state.frames[mode]) return state.frames[mode];
      var info = VARIANTS[mode];
      var f = document.createElement('iframe');
      f.className = 'play-embed-iframe';
      f.setAttribute('title', info.name + ' — Bàn Cờ Mở');
      f.setAttribute('loading', 'lazy');
      f.setAttribute('allow', 'fullscreen; clipboard-write');
      f.src = info.file + '?embed=1';
      f.hidden = true;
      f.addEventListener('load', function () {
        f.dataset.loaded = '1';
        if (state.active === mode) loading.hidden = true;
      });
      frame.appendChild(f);
      state.frames[mode] = f;
      return f;
    }

    function updateLinks() {
      links.textContent = '';
      state.modes.forEach(function (mode) {
        var info = VARIANTS[mode];
        var a = el('a', 'play-embed-link', 'Mở ' + info.name + ' toàn màn hình ↗');
        a.href = info.file;
        a.target = '_blank';
        a.rel = 'noopener';
        links.appendChild(a);
      });
    }

    function select(mode) {
      if (state.modes.indexOf(mode) < 0) return;
      state.active = mode;
      host.setAttribute('data-play-active', mode);
      var f = ensureFrame(mode);
      state.modes.forEach(function (m) {
        var on = m === mode;
        var tab = state.tabs[m];
        if (tab) {
          tab.classList.toggle('is-active', on);
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
        }
        var fr = state.frames[m];
        if (fr) fr.hidden = !on;
      });
      loading.hidden = f.dataset.loaded === '1';
    }

    function render(forceReload) {
      var cfg = getCfg();
      state.cfg = cfg;
      var modes = enabledModes(cfg);
      state.modes = modes;
      host.setAttribute('data-play-modes', modes.join(' '));

      // Cập nhật tiêu đề / mô tả mục chơi thử trong cửa hàng
      var titleEl = document.getElementById('playTitle');
      if (titleEl && cfg.title) titleEl.textContent = cfg.title;
      var subEl = document.getElementById('playSub');
      if (subEl && cfg.subtitle) subEl.textContent = cfg.subtitle;

      tabsEl.textContent = '';
      state.tabs = {};
      if (modes.length > 1) {
        modes.forEach(function (mode) {
          var tab = makeTab(mode);
          state.tabs[mode] = tab;
          tabsEl.appendChild(tab);
        });
        tabsEl.hidden = false;
      } else {
        tabsEl.hidden = true;
      }

      if (!modes.length) {
        state.active = null;
        frame.hidden = true;
        notice.hidden = false;
        notice.textContent = 'Admin đang bảo trì — chức năng chơi thử hiện chưa mở. Đổi trình duyệt, xóa dữ liệu, đổi thiết bị, mạng hay IP cũng không mở được cho tới khi admin mở lại. Nhắn Zalo 0339 785 919 nếu cần hỗ trợ.';
        links.textContent = '';
        return;
      }
      notice.hidden = true;
      frame.hidden = false;
      updateLinks();

      // Xoá iframe của biến thể bị tắt
      Object.keys(state.frames).forEach(function (m) {
        if (modes.indexOf(m) < 0) {
          var f = state.frames[m];
          if (f && f.parentNode) f.parentNode.removeChild(f);
          delete state.frames[m];
        }
      });
      if (forceReload) {
        Object.keys(state.frames).forEach(function (m) {
          try { state.frames[m].contentWindow.location.reload(); } catch (e) { state.frames[m].src = state.frames[m].src; }
        });
      }
      var active = state.active;
      if (modes.indexOf(active) < 0) active = preferredMode(cfg, modes);
      select(active);
    }

    var api = {
      refresh: function () { render(true); },
      select: select,
      get active() { return state.active; }
    };
    host.__bcmPlayEmbed = api;
    host.classList.add('play-embed');
    render(false);
    return api;
  }

  function init() {
    instances = [];
    var hosts = document.querySelectorAll('[data-play-embed]');
    for (var i = 0; i < hosts.length; i++) {
      var api = mount(hosts[i]);
      if (api) instances.push(api);
    }
  }

  root.BCMPlayEmbed = {
    init: init,
    refreshAll: function () { instances.forEach(function (api) { api.refresh(); }); }
  };

  function syncFromServer() {
    if (!(root.BCMPlayConfig && root.BCMPlayConfig.syncLock)) return;
    root.BCMPlayConfig.syncLock({
      mode: 'xiangqi',
      onLocked: function () { try { init(); } catch (e) {} },
      onUnlocked: function () {
        try {
          if (root.__BCM_CFG_OK__ !== true) { root.__BCM_CFG_OK__ = true; location.reload(); return; }
          init();
        } catch (e) {}
      }
    });
  }

  if (root.addEventListener) {
    root.addEventListener('storage', function (ev) {
      if (ev && ev.key === 'bcm_admin_config_v1') init();
    });
  }
  if (typeof document !== 'undefined') {
    function startEmbed() {
      var ready = root.__BCM_CFG_READY__;
      function go() { try { init(); syncFromServer(); } catch (e) {} }
      if (ready && typeof ready.then === 'function') ready.then(go, go);
      else go();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startEmbed);
    else startEmbed();
    setInterval(syncFromServer, 30000);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) syncFromServer(); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
