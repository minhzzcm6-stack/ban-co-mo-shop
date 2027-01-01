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
    if (root.BCMPlayConfig && root.BCMPlayConfig.defaults) return root.BCMPlayConfig.defaults();
    return {
      enabled: true, defaultMode: 'xiangqi',
      title: 'Chơi thử Cờ Tướng & Cờ Úp',
      subtitle: 'Đấu với AI ngay trên trình duyệt — Cờ Tướng Pikafish và Cờ Úp (Jieqi), cùng giao diện bàn cờ gỗ đẹp mắt.',
      xiangqi: { enabled: true }, jieqi: { enabled: true }
    };
  }
  function getCfg() {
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

    function frameSrc(file) {
      // Nếu trang hiện tại mở với ?pass=<đúng> thì nhúng cùng pass vào iframe.
      try {
        var gp = (root.BCMPlayConfig && root.BCMPlayConfig.get) ? (root.BCMPlayConfig.get().gatePassword || '') : '';
        if (gp) {
          var u = new URLSearchParams(location.search);
          if (u.get('pass') === gp) {
            var sep = (file.indexOf('?') >= 0) ? '&' : '?';
            file += sep + 'pass=' + encodeURIComponent(gp);
          }
        }
      } catch (e) {}
      return file;
    }

    function ensureFrame(mode) {
      if (state.frames[mode]) return state.frames[mode];
      var info = VARIANTS[mode];
      var f = document.createElement('iframe');
      f.className = 'play-embed-iframe';
      f.setAttribute('title', info.name + ' — Bàn Cờ Mở');
      f.setAttribute('loading', 'lazy');
      f.setAttribute('allow', 'fullscreen; clipboard-write');
      f.src = frameSrc(info.file);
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
        a.href = frameSrc(info.file);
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
        notice.innerHTML = '<strong>Admin đang bảo trì</strong> — chức năng chơi thử hiện chưa mở. Đổi trình duyệt hay xóa dữ liệu cũng không mở được. Nhắn Zalo <a href="https://zalo.me/0339785919" target="_blank" rel="noopener">0339 785 919</a>.';
        var gp = (root.BCM_PLAY_CONFIG_BAKED && root.BCM_PLAY_CONFIG_BAKED.gatePassword) || '';
        if (gp) {
          var box = document.createElement('span');
          box.style.cssText = 'display:inline-flex;gap:6px;margin-top:8px;flex-wrap:wrap';
          var inp = document.createElement('input');
          inp.type = 'password'; inp.placeholder = 'Mật khẩu quản trị'; inp.setAttribute('aria-label', 'Mật khẩu quản trị');
          inp.style.cssText = 'padding:6px 10px;border-radius:8px;border:1px solid #c2a88a;font-size:13px';
          var btn = document.createElement('button');
          btn.type = 'button'; btn.textContent = 'Mở khóa'; btn.className = 'play-link';
          function go() {
            if (inp.value === gp) {
              var u = new URL(location.href);
              u.searchParams.set('pass', gp);
              location.replace(u.pathname + u.search + u.hash);
            } else { inp.select(); }
          }
          btn.addEventListener('click', go);
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
          box.appendChild(inp); box.appendChild(btn); notice.appendChild(box);
        }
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

  if (root.addEventListener) {
    root.addEventListener('storage', function (ev) {
      if (ev && ev.key === 'bcm_admin_config_v1') init();
    });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
