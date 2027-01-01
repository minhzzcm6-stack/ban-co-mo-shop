/* Bàn Cờ Mở — cấu hình chơi thử dùng chung cho shop, Cờ Tướng và Cờ Úp.
   Thứ tự ưu tiên: mặc định -> play-config.baked.js -> localStorage (admin đang chỉnh trên máy). */
(function (root) {
  'use strict';

  var DEFAULT_XQ_LEVELS = [
    { label: 'Dễ', go: 'go depth 5', multipv: 5, margin: 200 },
    { label: 'Vừa', go: 'go depth 8', multipv: 3, margin: 60 },
    { label: 'Khó', go: 'go movetime 1000', multipv: 1, margin: 0 },
    { label: 'Rất khó', go: 'go movetime 3000', multipv: 1, margin: 0 }
  ];

  var DEFAULT_JQ_LEVELS = [
    { label: 'Dễ', depth: 3, time: 900, quiescence: 2, worlds: 2, jieqiTime: 900 },
    { label: 'Vừa', depth: 5, time: 2200, quiescence: 3, worlds: 4, jieqiTime: 2200 },
    { label: 'Khó', depth: 7, time: 5000, quiescence: 4, worlds: 6, jieqiTime: 4500 },
    { label: 'Rất khó', depth: 9, time: 9000, quiescence: 5, worlds: 10, jieqiTime: 9000 }
  ];

  var DEFAULTS = {
    enabled: true,
    defaultMode: 'xiangqi',
    title: 'Chơi thử Cờ Tướng & Cờ Úp',
    subtitle: 'Đấu với AI ngay trên trình duyệt — Cờ Tướng Pikafish và Cờ Úp (Jieqi), cùng giao diện bàn cờ gỗ đẹp mắt.',
    timeLimits: [0, 600, 300],
    xiangqi: {
      enabled: true,
      defaultLevel: 1,
      maxLevel: 3,
      defaultTime: 0,
      hintsDefault: true,
      soundDefault: true,
      showWdl: true,
      bookEnabled: true,
      levels: DEFAULT_XQ_LEVELS
    },
    jieqi: {
      enabled: true,
      defaultLevel: 1,
      maxLevel: 3,
      defaultTime: 0,
      hintsDefault: true,
      soundDefault: true,
      levels: DEFAULT_JQ_LEVELS
    }
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function str(v, def, max) {
    v = (v == null ? '' : String(v)).trim();
    if (!v) return def;
    return v.length > (max || 160) ? v.slice(0, max || 160) : v;
  }
  function num(v, def, min, max) {
    v = Number(v);
    if (!isFinite(v)) return def;
    v = Math.round(v);
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }
  function bool(v, def) {
    return v === true ? true : v === false ? false : def;
  }
  function merge(base, over) {
    var out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!isObj(over)) return out;
    Object.keys(over).forEach(function (k) {
      if (isObj(over[k]) && isObj(out[k])) out[k] = merge(out[k], over[k]);
      else out[k] = over[k];
    });
    return out;
  }
  function normalizeTimes(arr) {
    var src = Array.isArray(arr) ? arr : DEFAULTS.timeLimits;
    var out = [];
    for (var i = 0; i < src.length && out.length < 4; i++) {
      var n = Number(src[i]);
      if (!isFinite(n)) continue;
      n = Math.max(0, Math.min(7200, Math.round(n)));
      if (out.indexOf(n) < 0) out.push(n);
    }
    if (!out.length) out = DEFAULTS.timeLimits.slice();
    return out;
  }
  function normalizeXQLevel(l, i) {
    var d = DEFAULT_XQ_LEVELS[i] || DEFAULT_XQ_LEVELS[DEFAULT_XQ_LEVELS.length - 1];
    l = isObj(l) ? l : {};
    var go = str(l.go, d.go, 80);
    if (go.indexOf('go ') !== 0) go = d.go;
    return {
      label: str(l.label, d.label, 24),
      go: go,
      multipv: num(l.multipv, d.multipv, 1, 12),
      margin: num(l.margin, d.margin, 0, 3000)
    };
  }
  function normalizeJQLevel(l, i) {
    var d = DEFAULT_JQ_LEVELS[i] || DEFAULT_JQ_LEVELS[DEFAULT_JQ_LEVELS.length - 1];
    l = isObj(l) ? l : {};
    return {
      label: str(l.label, d.label, 24),
      depth: num(l.depth, d.depth, 1, 12),
      time: num(l.time, d.time, 100, 30000),
      quiescence: num(l.quiescence, d.quiescence, 0, 8),
      worlds: num(l.worlds, d.worlds, 1, 30),
      jieqiTime: num(l.jieqiTime, d.jieqiTime, 100, 30000)
    };
  }
  function normalizeLevels(levels, type) {
    var base = type === 'jieqi' ? DEFAULT_JQ_LEVELS : DEFAULT_XQ_LEVELS;
    var src = Array.isArray(levels) ? levels : [];
    var out = [];
    for (var i = 0; i < 4; i++) {
      out.push(type === 'jieqi' ? normalizeJQLevel(src[i], i) : normalizeXQLevel(src[i], i));
    }
    return out.length ? out : clone(base);
  }
  function normalize(raw) {
    var src = isObj(raw) ? raw : {};
    var cfg = merge(clone(DEFAULTS), src);
    cfg.enabled = bool(src.enabled, true);
    cfg.defaultMode = src.defaultMode === 'jieqi' ? 'jieqi' : 'xiangqi';
    if (src.defaultMode !== 'jieqi' && src.defaultMode !== 'xiangqi') cfg.defaultMode = 'xiangqi';
    cfg.title = str(src.title, DEFAULTS.title, 90);
    cfg.subtitle = str(src.subtitle, DEFAULTS.subtitle, 420);
    cfg.timeLimits = normalizeTimes(src.timeLimits);

    var xq = isObj(src.xiangqi) ? src.xiangqi : {};
    var xqLevels = normalizeLevels(xq.levels, 'xiangqi');
    var xqMax = num(xq.maxLevel, xqLevels.length - 1, 0, xqLevels.length - 1);
    cfg.xiangqi = {
      enabled: bool(xq.enabled, true),
      hintsDefault: bool(xq.hintsDefault, true),
      soundDefault: bool(xq.soundDefault, true),
      showWdl: bool(xq.showWdl, true),
      bookEnabled: bool(xq.bookEnabled, true),
      maxLevel: xqMax,
      levels: xqLevels
    };
    cfg.xiangqi.defaultLevel = num(xq.defaultLevel, Math.min(1, xqMax), 0, xqMax);
    var xqTime = num(xq.defaultTime, 0, 0, 7200);
    cfg.xiangqi.defaultTime = cfg.timeLimits.indexOf(xqTime) >= 0 ? xqTime : cfg.timeLimits[0];

    var jq = isObj(src.jieqi) ? src.jieqi : {};
    var jqLevels = normalizeLevels(jq.levels, 'jieqi');
    var jqMax = num(jq.maxLevel, jqLevels.length - 1, 0, jqLevels.length - 1);
    cfg.jieqi = {
      enabled: bool(jq.enabled, true),
      hintsDefault: bool(jq.hintsDefault, true),
      soundDefault: bool(jq.soundDefault, true),
      maxLevel: jqMax,
      levels: jqLevels
    };
    cfg.jieqi.defaultLevel = num(jq.defaultLevel, Math.min(1, jqMax), 0, jqMax);
    var jqTime = num(jq.defaultTime, 0, 0, 7200);
    cfg.jieqi.defaultTime = cfg.timeLimits.indexOf(jqTime) >= 0 ? jqTime : cfg.timeLimits[0];

    return cfg;
  }
  function bakedRaw() {
    try { return isObj(root.BCM_PLAY_CONFIG_BAKED) ? root.BCM_PLAY_CONFIG_BAKED : null; }
    catch (e) { return null; }
  }
  // Cấu hình TOÀN CỤC đã deploy trong play-config.baked.js — không phụ thuộc localStorage từng trình duyệt.
  function globalConfig() {
    return normalize(bakedRaw() || {});
  }
  // Trạng thái khóa tuyệt đối: CHỈ đọc từ file đã deploy. Khách không thể đổi bằng localStorage hay đổi trình duyệt.
  function getLock() {
    var g = globalConfig();
    var master = g.enabled === false;
    var xq = master || !!(g.xiangqi && g.xiangqi.enabled === false);
    var jq = master || !!(g.jieqi && g.jieqi.enabled === false);
    return { master: master, xiangqi: xq, jieqi: jq, any: master || xq || jq, verified: false };
  }
  function lockedLock(reason) {
    return { master: true, xiangqi: true, jieqi: true, any: true, verified: false, reason: reason || 'unverified' };
  }
  function get() {
    var raw = null;
    var baked = bakedRaw();
    if (baked) raw = merge(raw || {}, baked);
    try {
      var admin = JSON.parse(root.localStorage && root.localStorage.getItem('bcm_admin_config_v1') || 'null');
      if (admin && isObj(admin.PLAY)) raw = merge(raw || {}, admin.PLAY);
    } catch (e2) {}
    var cfg = normalize(raw);
    // Khóa toàn cục trong file baked là tối cao: localStorage (kể cả của admin trên máy này) không được mở lại.
    var lock = getLock();
    if (lock.master) cfg.enabled = false;
    if (lock.xiangqi && cfg.xiangqi) cfg.xiangqi.enabled = false;
    if (lock.jieqi && cfg.jieqi) cfg.jieqi.enabled = false;
    return cfg;
  }
  function signature(cfg) {
    var text = JSON.stringify(cfg);
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function fetchFresh() {
    var url = 'play-config.baked.js?_=' + Date.now();
    return fetch(url, { cache: 'no-store', credentials: 'omit' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var i = t.indexOf('{'), j = t.lastIndexOf('}');
      if (i < 0 || j <= i) throw new Error('bad config');
      var obj = JSON.parse(t.slice(i, j + 1));
      if (!isObj(obj)) throw new Error('bad config');
      root.BCM_PLAY_CONFIG_BAKED = obj;
      var lock = getLock();
      lock.verified = true;
      lock.reason = 'ok';
      return { ok: true, lock: lock };
    }).catch(function (e) {
      // FAIL-CLOSED: không xác minh được trạng thái server => coi như bị khóa.
      return { ok: false, lock: lockedLock('fetch_failed'), error: String(e && e.message || e) };
    });
  }

  // Đồng bộ khóa từ server (chống cache cũ). FAIL-CLOSED: nếu không xác minh được
  // trạng thái mới nhất từ server, gọi onLocked (coi như khóa) để tránh bypass.
  function syncLock(opts) {
    opts = opts || {};
    return fetchFresh().then(function (res) {
      var mode = opts.mode || 'xiangqi'; // 'xiangqi' | 'jieqi'
      var lock = (res && res.lock) ? res.lock : lockedLock('no_result');
      var ok = !!(res && res.ok);
      var locked = !ok || !!(lock.master || lock[mode]);
      if (locked) {
        if (typeof opts.onLocked === 'function') opts.onLocked(lock, { verified: ok, reason: lock.reason || (ok ? 'locked' : 'unverified') });
      } else {
        if (typeof opts.onUnlocked === 'function') opts.onUnlocked(lock, { verified: ok });
      }
      return { ok: ok, locked: locked, lock: lock };
    });
  }

  var api = {
    defaults: function () { return clone(DEFAULTS); },
    normalize: normalize,
    get: get,
    getLock: getLock,
    globalConfig: globalConfig,
    signature: signature,
    fetchFresh: fetchFresh,
    syncLock: syncLock
  };
  try { Object.freeze(api); } catch (e) {}
  root.BCMPlayConfig = api;
})(typeof window !== 'undefined' ? window : globalThis);
