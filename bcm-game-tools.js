/*
 * Bàn Cờ Mở — bộ công cụ dùng chung cho trang chơi thử Cờ Tướng & Cờ Úp.
 * Tự viết cho Bàn Cờ Mở: ký hiệu nước đi, FEN, biểu đồ đánh giá, giao diện (theme), lưu ván.
 * Không chép mã hay tài nguyên từ ứng dụng khác. Chạy trên trình duyệt (window.BCMTools).
 */
(function (root) {
  'use strict';

  var GLYPH = {
    K: '帥', A: '仕', B: '相', N: '傌', R: '俥', C: '炮', P: '兵',
    k: '將', a: '士', b: '象', n: '馬', r: '車', c: '砲', p: '卒'
  };
  var VNAME = {
    K: 'Tướng', A: 'Sĩ', B: 'Tượng', N: 'Mã', R: 'Xe', C: 'Pháo', P: 'Tốt',
    k: 'Tướng', a: 'Sĩ', b: 'Tượng', n: 'Mã', r: 'Xe', c: 'Pháo', p: 'Tốt'
  };
  var RED_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var VALUE = { K: 10000, R: 900, C: 450, N: 400, B: 120, A: 120, P: 100 };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  // Chia 3 tỷ lệ (w, d, l) thành 3 số nguyên % luôn cộng đúng 100 (largest remainder).
  function pct3(w, d, l) {
    var vals = [Math.max(0, Number(w) || 0), Math.max(0, Number(d) || 0), Math.max(0, Number(l) || 0)];
    var tot = vals[0] + vals[1] + vals[2];
    if (tot <= 0) return [0, 0, 0];
    var exact = vals.map(function (v) { return v / tot * 100; });
    var out = exact.map(function (v) { return Math.floor(v); });
    var left = 100 - out[0] - out[1] - out[2];
    var order = [0, 1, 2].sort(function (a, b) {
      var ra = exact[a] - out[a], rb = exact[b] - out[b];
      return rb - ra || vals[b] - vals[a] || a - b;
    });
    for (var i = 0; i < left; i++) out[order[i % 3]]++;
    return out;
  }

  /* ================= Ký hiệu nước đi (cờ tướng) ================= */
  function numChar(red, n) {
    return red ? (RED_NUM[n - 1] || String(n)) : String(n);
  }
  function fileNo(c, red) {
    return red ? 9 - c : c + 1;
  }
  /*
   * board: mảng 90 ô TRƯỚC khi đi (chữ cái quân hoặc null)
   * mv: { fr, fc, tr, tc, piece? }
   * Trả về { zh: "炮二平五", vi: "Pháo 2 bình 5" }
   */
  function notation(board, mv) {
    if (!board || !mv) return { zh: '', vi: '' };
    var piece = mv.piece || board[mv.fr * 9 + mv.fc];
    if (!piece) return { zh: '', vi: '' };
    var red = piece >= 'A' && piece <= 'Z';
    var kind = piece.toUpperCase();
    var glyph = GLYPH[piece] || piece;
    var vname = VNAME[piece] || 'Quân';

    // Các quân cùng loại, cùng màu đứng chung cột -> dùng chữ 前/中/後
    var same = [];
    for (var r = 0; r < 10; r++) {
      if (board[r * 9 + mv.fc] === piece) same.push(r);
    }
    if (red) same.sort(function (a, b) { return a - b; });       // Đỏ: hàng nhỏ hơn = ở trước
    else same.sort(function (a, b) { return b - a; });           // Đen: hàng lớn hơn = ở trước
    var pos = same.indexOf(mv.fr);
    var prefixZh = '', prefixVi = '';
    if (same.length >= 2 && pos >= 0) {
      if (same.length === 2) { prefixZh = pos === 0 ? '前' : '後'; prefixVi = pos === 0 ? 'trước' : 'sau'; }
      else if (same.length === 3) {
        prefixZh = pos === 0 ? '前' : (pos === 1 ? '中' : '後');
        prefixVi = pos === 0 ? 'trước' : (pos === 1 ? 'giữa' : 'sau');
      } else {
        if (pos === 0) { prefixZh = '前'; prefixVi = 'trước'; }
        else if (pos === same.length - 1) { prefixZh = '後'; prefixVi = 'sau'; }
        else { prefixZh = RED_NUM[pos] || String(pos + 1); prefixVi = 'thứ ' + (pos + 1); }
      }
    }
    var headZh = prefixZh ? (prefixZh + glyph) : (glyph + numChar(red, fileNo(mv.fc, red)));
    var headVi = prefixVi ? (prefixVi + ' ' + vname) : (vname + ' ' + fileNo(mv.fc, red));

    var dz = mv.tr - mv.fr;
    var forward = red ? -1 : 1;
    var dirZh, dirVi, valZh, valVi;
    if (dz === 0) {
      dirZh = '平'; dirVi = 'bình';
      valZh = numChar(red, fileNo(mv.tc, red)); valVi = String(fileNo(mv.tc, red));
    } else {
      var isForward = (dz * forward) > 0;
      dirZh = isForward ? '進' : '退';
      dirVi = isForward ? 'tiến' : 'thoái';
      if (kind === 'N' || kind === 'B' || kind === 'A') {
        valZh = numChar(red, fileNo(mv.tc, red)); valVi = String(fileNo(mv.tc, red));
      } else {
        var steps = Math.abs(dz);
        valZh = numChar(red, steps); valVi = String(steps);
      }
    }
    return { zh: headZh + dirZh + valZh, vi: headVi + ' ' + dirVi + ' ' + valVi };
  }

  /* ================= Đánh giá tĩnh (vật chất) ================= */
  // Trả về điểm centipawn theo góc nhìn Đỏ (dương = Đỏ hơn).
  function staticEval(board) {
    if (!board) return 0;
    var cp = 0;
    for (var i = 0; i < board.length; i++) {
      var p = board[i];
      if (!p) continue;
      var red = p >= 'A' && p <= 'Z';
      var kind = p.toUpperCase();
      var v = VALUE[kind] || 0;
      if (kind === 'P') {
        var r = Math.floor(i / 9);
        // Tốt qua sông được cộng nhẹ; càng gần cung càng mạnh
        var crossed = red ? r <= 4 : r >= 5;
        if (crossed) v += 20 + (red ? (4 - r) : (r - 5)) * 4;
      }
      cp += red ? v : -v;
    }
    return cp;
  }
  function evalText(cp) {
    if (cp == null || !isFinite(cp)) return '—';
    if (Math.abs(cp) >= 9000) return cp > 0 ? 'Đỏ thắng' : 'Đen thắng';
    var n = cp / 100;
    var s = (n > 0 ? '+' : '') + (Math.abs(n) >= 10 ? n.toFixed(0) : n.toFixed(1));
    return s;
  }
  function evalAdvice(cp) {
    if (cp == null || !isFinite(cp)) return 'Chưa có đánh giá';
    if (Math.abs(cp) >= 9000) return cp > 0 ? 'Đỏ thắng' : 'Đen thắng';
    if (Math.abs(cp) <= 30) return 'Thế cờ cân bằng';
    return cp > 0 ? 'Đỏ nhỉnh hơn' : 'Đen nhỉnh hơn';
  }

  /* ================= Biểu đồ đánh giá ================= */
  var chartSeq = 0;
  /*
   * evals: mảng điểm centipawn theo góc nhìn Đỏ, evals[k] = sau k nước (có thể null)
   * opts: { livePly, currentPly }
   */
  function evalChart(evals, opts) {
    opts = opts || {};
    var list = Array.isArray(evals) ? evals : [];
    var livePly = Math.max(0, opts.livePly == null ? list.length - 1 : opts.livePly);
    var n = Math.max(livePly + 1, list.length, 2);
    var current = opts.currentPly == null ? livePly : clamp(opts.currentPly, 0, n - 1);
    var W = 330, H = 132, padL = 10, padR = 10, padT = 14, padB = 10;
    var mid = (padT + H - padB) / 2;
    var half = mid - padT;
    var maxAbs = 2;
    for (var i = 0; i < n; i++) {
      var v = list[i];
      if (typeof v === 'number' && isFinite(v)) maxAbs = Math.max(maxAbs, Math.abs(v) / 100);
    }
    maxAbs = Math.min(10, Math.ceil(maxAbs));
    function xOf(i) { return padL + (W - padL - padR) * (n <= 1 ? 0 : i / (n - 1)); }
    function yOf(cp) { return mid - clamp(cp / 100, -maxAbs, maxAbs) / maxAbs * half; }

    var pts = [];
    for (var k = 0; k < n; k++) {
      var cp = list[k];
      if (typeof cp === 'number' && isFinite(cp)) pts.push({ i: k, x: xOf(k), y: yOf(cp), cp: cp });
    }
    var lineD = pts.map(function (p, j) { return (j ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    var areaD = '';
    if (pts.length) {
      areaD = lineD + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + mid.toFixed(1) + ' L' + pts[0].x.toFixed(1) + ' ' + mid.toFixed(1) + ' Z';
    }
    var uid = 'bcmEv' + (++chartSeq);
    var dots = '';
    if (pts.length <= 140) {
      pts.forEach(function (p) {
        dots += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (n > 60 ? 1.6 : 2.4) + '" fill="#fff8ea" stroke="#3a2210" stroke-opacity=".45" stroke-width=".6" pointer-events="none"/>';
      });
    }
    var curX = xOf(current);
    var curCp = list[current];
    var curY = typeof curCp === 'number' && isFinite(curCp) ? yOf(curCp) : mid;
    var hits = '';
    var step = (W - padL - padR) / Math.max(1, n - 1);
    for (var h = 0; h < n; h++) {
      var hx = xOf(h) - step / 2;
      hits += '<rect data-ply="' + h + '" class="bcm-hit" x="' + Math.max(0, hx).toFixed(1) + '" y="0" width="' + (step + 0.5).toFixed(1) + '" height="' + H + '" fill="transparent"/>';
    }
    var grid = '';
    [0.5, -0.5].forEach(function (frac) {
      var yy = mid - frac * half;
      grid += '<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="rgba(255,248,234,.08)" stroke-width="1"/>';
    });
    return '<svg class="bcm-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ đánh giá">' +
      '<defs>' +
        '<clipPath id="' + uid + 'a"><rect x="0" y="0" width="' + W + '" height="' + mid.toFixed(1) + '"/></clipPath>' +
        '<clipPath id="' + uid + 'b"><rect x="0" y="' + mid.toFixed(1) + '" width="' + W + '" height="' + (H - mid).toFixed(1) + '"/></clipPath>' +
      '</defs>' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="rgba(255,248,234,.035)"/>' +
      grid +
      '<line x1="' + padL + '" y1="' + mid.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + mid.toFixed(1) + '" stroke="rgba(255,248,234,.32)" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      (areaD ? '<path d="' + areaD + '" fill="rgba(245,201,93,.38)" clip-path="url(#' + uid + 'a)"/>' : '') +
      (areaD ? '<path d="' + areaD + '" fill="rgba(111,168,255,.38)" clip-path="url(#' + uid + 'b)"/>' : '') +
      (lineD ? '<path d="' + lineD + '" fill="none" stroke="#f5c95d" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' : '') +
      dots +
      '<line x1="' + curX.toFixed(1) + '" y1="' + padT + '" x2="' + curX.toFixed(1) + '" y2="' + (H - padB) + '" stroke="rgba(255,248,234,.55)" stroke-width="1" stroke-dasharray="3 3" pointer-events="none"/>' +
      '<circle cx="' + curX.toFixed(1) + '" cy="' + curY.toFixed(1) + '" r="5" fill="#f5c95d" stroke="#2b1d16" stroke-width="2" pointer-events="none"/>' +
      '<text x="' + (padL + 2) + '" y="' + (padT - 3) + '" fill="rgba(255,248,234,.55)" font-size="9">Đỏ +' + maxAbs + '</text>' +
      '<text x="' + (padL + 2) + '" y="' + (H - 1) + '" fill="rgba(255,248,234,.45)" font-size="9">Đen +' + maxAbs + '</text>' +
      hits +
      '</svg>';
  }

  /* ================= Kiểm tra thế cờ ================= */
  function validateBoard(board, turn) {
    if (!board || board.length !== 90) return { ok: false, error: 'Bàn cờ không hợp lệ' };
    var cnt = { K: 0, k: 0 };
    var limits = { A: 2, B: 2, N: 2, R: 2, C: 2, P: 5 };
    for (var r = 0; r < 10; r++) {
      for (var c = 0; c < 9; c++) {
        var p = board[r * 9 + c];
        if (!p) continue;
        var red = p >= 'A' && p <= 'Z';
        var kind = p.toUpperCase();
        if (kind === 'K' || kind === 'k') cnt[p]++;
        else cnt[kind + (red ? 'R' : 'B')] = (cnt[kind + (red ? 'R' : 'B')] || 0) + 1;
        if (kind === 'K') {
          if (c < 3 || c > 5 || (red ? r < 7 : r > 2)) return { ok: false, error: 'Tướng phải nằm trong cung' };
        } else if (kind === 'A') {
          if (c < 3 || c > 5 || (red ? r < 7 : r > 2)) return { ok: false, error: 'Sĩ phải nằm trong cung' };
        } else if (kind === 'B') {
          if (red ? r < 5 : r > 4) return { ok: false, error: 'Tượng phải nằm ở phần sân nhà' };
        } else if (kind === 'P') {
          if (red ? r > 6 : r < 3) return { ok: false, error: 'Tốt không thể nằm ở hàng xuất phát phía sau' };
        }
      }
    }
    if (cnt.K !== 1 || cnt.k !== 1) return { ok: false, error: 'Mỗi bên cần đúng 1 Tướng' };
    var keys = ['A', 'B', 'N', 'R', 'C', 'P'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if ((cnt[k + 'R'] || 0) > limits[k]) return { ok: false, error: 'Quá số quân ' + VNAME[k] + ' của Đỏ' };
      if ((cnt[k + 'B'] || 0) > limits[k]) return { ok: false, error: 'Quá số quân ' + VNAME[k] + ' của Đen' };
    }
    var XQ = root.XQ;
    if (XQ && XQ.kingInCheck) {
      var other = turn === 'r' ? 'b' : 'r';
      var otherRed = other === 'r';
      if (XQ.kingInCheck(board, otherRed)) {
        return { ok: false, error: 'Bên không đi (Quân ' + (otherRed ? 'Đỏ' : 'Đen') + ') đang bị chiếu — thế cờ không hợp lệ' };
      }
    }
    return { ok: true, error: '' };
  }

  /* ================= Giao diện (theme) ================= */
  var THEME_BASE_GRADS = {
    gWalnut: ['#694533', '#4b3023', '#33201a'],
    gFrameEdge: ['#f3cf9f', '#a87a55', '#000000'],
    gChamfer: ['#1f120c', '#4a3122', '#93704f'],
    gWood: ['#eed39f', '#e1bd85', '#cfa46b'],
    gWoodLight: ['#fff7e4', '#fff7e4', '#fff7e4'],
    gWoodShade: ['#5a3414', '#5a3414', '#5a3414'],
    gKnot: ['#8a5a2c', '#8a5a2c', '#8a5a2c'],
    gInk: ['#2c3a33', '#2c3a33', '#2c3a33'],
    gTop: ['#fdf7e8', '#f3e6c9', '#e6d1a8', '#d2b788'],
    gSide: ['#d1b688', '#ad8d5e', '#8f7048'],
    gBevel: ['#fffdf5', '#fff8e8', '#76552f'],
    gRecess: ['#f8eed6', '#eedfbe', '#dfc99c'],
    gGroove: ['#6a4a25', '#9a7448', '#fffbf2'],
    gSoft: ['#190c04', '#190c04', '#190c04'],
    gContact: ['#190c04', '#190c04'],
    gFlash: ['#fff6dc', '#f3d9a0', '#f3d9a0'],
    gSpark: ['#fffaf0', '#f0d394', '#e4c994'],
    gSpec: ['#ffffff', '#ffffff']
  };
  var THEME_BASE_CSS = {
    '--bg': '#211611', '--bg-2': '#2b1d16', '--card': '#2e2019',
    '--ink': '#fff8ea', '--mut': '#e5d8c5', '--dim': '#b3a38f',
    '--stroke': 'rgba(224,165,38,.24)',
    '--cinnabar': '#b71c1c', '--gold': '#e0a526', '--gold-soft': '#f3dda8',
    '--accent': '#f5c95d', '--on-accent': '#fff8ea'
  };
  var THEMES = [
    {
      id: 'walnut', label: 'Gỗ óc chó', sw: ['#694533', '#eed39f', '#b71c1c'],
      css: {}, grads: {}
    },
    {
      id: 'jade', label: 'Ngọc bích', sw: ['#1f4a44', '#e3f1e0', '#17695a'],
      css: {
        '--bg': '#0e211d', '--bg-2': '#16302a', '--card': '#1a352f',
        '--ink': '#f4fff9', '--mut': '#d6ece1', '--dim': '#9dbdb1',
        '--stroke': 'rgba(111,199,171,.28)',
        '--cinnabar': '#17695a', '--gold': '#6fc7ab', '--gold-soft': '#d6f2e4',
        '--accent': '#8fe0c4', '--on-accent': '#f6fffb'
      },
      grads: {
        gWalnut: ['#1f4a44', '#153832', '#0b2622'],
        gFrameEdge: ['#d5f5e6', '#5f9c8b', '#000000'],
        gChamfer: ['#071612', '#173b34', '#3d7a6b'],
        gWood: ['#eaf4e4', '#d5e7d2', '#b6d2bd'],
        gWoodLight: ['#ffffff', '#ffffff', '#ffffff'],
        gWoodShade: ['#1d4a3e', '#1d4a3e', '#1d4a3e'],
        gKnot: ['#3f6b5c', '#3f6b5c', '#3f6b5c'],
        gInk: ['#173e37', '#173e37', '#173e37'],
        gSide: ['#9cc7b3', '#6fa38f', '#4a7d6c'],
        gBevel: ['#f8fffb', '#eafff5', '#2f6657'],
        gRecess: ['#eefaf2', '#d9efe2', '#bfe0ce'],
        gGroove: ['#2d6555', '#6ba894', '#f6fffb'],
        gSoft: ['#04120e', '#04120e', '#04120e'],
        gContact: ['#04120e', '#04120e'],
        gFlash: ['#f0fff8', '#bfe9d8', '#bfe9d8'],
        gSpark: ['#ffffff', '#bfe9d8', '#8fd0ba']
      }
    },
    {
      id: 'rose', label: 'Hồng ngọc', sw: ['#4a1d22', '#f1dcc4', '#9c1f2e'],
      css: {
        '--bg': '#1d0f12', '--bg-2': '#2b151a', '--card': '#301a1e',
        '--ink': '#fff6ee', '--mut': '#eed9cf', '--dim': '#c0a198',
        '--stroke': 'rgba(240,150,130,.26)',
        '--cinnabar': '#9c1f2e', '--gold': '#e6a272', '--gold-soft': '#f7ddc4',
        '--accent': '#f2b57e', '--on-accent': '#fff8f0'
      },
      grads: {
        gWalnut: ['#5a2428', '#3e171c', '#260d11'],
        gFrameEdge: ['#ffd9c2', '#b07a6a', '#000000'],
        gChamfer: ['#1a080b', '#42181d', '#8a4341'],
        gWood: ['#f4e0c4', '#e9cba4', '#d7b185'],
        gWoodLight: ['#fff7ea', '#fff7ea', '#fff7ea'],
        gWoodShade: ['#5c2a1a', '#5c2a1a', '#5c2a1a'],
        gKnot: ['#8a4f33', '#8a4f33', '#8a4f33'],
        gInk: ['#4a2420', '#4a2420', '#4a2420'],
        gSide: ['#d8b495', '#b68a68', '#94684a'],
        gBevel: ['#fffaf3', '#fff1e4', '#7a4535'],
        gRecess: ['#fbf0e0', '#f2ddc4', '#e4c8a6'],
        gGroove: ['#74452c', '#a5764f', '#fffaf2'],
        gSoft: ['#1a0608', '#1a0608', '#1a0608'],
        gContact: ['#1a0608', '#1a0608']
      }
    },
    {
      id: 'indigo', label: 'Lam ngọc', sw: ['#1c2c4a', '#e3e8ef', '#2a5a8c'],
      css: {
        '--bg': '#0e1626', '--bg-2': '#162238', '--card': '#1a2942',
        '--ink': '#f4f8ff', '--mut': '#d6e0f0', '--dim': '#9fb0c8',
        '--stroke': 'rgba(130,175,235,.28)',
        '--cinnabar': '#2a5a8c', '--gold': '#e0b25c', '--gold-soft': '#f2e3c2',
        '--accent': '#f0c26a', '--on-accent': '#f8fbff'
      },
      grads: {
        gWalnut: ['#22354f', '#17273d', '#0d182b'],
        gFrameEdge: ['#d9e8ff', '#6f8fb5', '#000000'],
        gChamfer: ['#081120', '#1a2c47', '#456690'],
        gWood: ['#e9edf2', '#d6dde7', '#bcc8d7'],
        gWoodLight: ['#ffffff', '#ffffff', '#ffffff'],
        gWoodShade: ['#20395a', '#20395a', '#20395a'],
        gKnot: ['#51698c', '#51698c', '#51698c'],
        gInk: ['#253a55', '#253a55', '#253a55'],
        gSide: ['#b6c3d6', '#8b9db8', '#657a98'],
        gBevel: ['#fbfdff', '#eef4fb', '#3f5678'],
        gRecess: ['#f3f6fb', '#e2e9f3', '#c9d6e6'],
        gGroove: ['#3a5378', '#7a92b3', '#f8fbff'],
        gSoft: ['#050b16', '#050b16', '#050b16'],
        gContact: ['#050b16', '#050b16'],
        gFlash: ['#f2f8ff', '#cde0fa', '#cde0fa'],
        gSpark: ['#ffffff', '#cfe2ff', '#9cc0f0']
      }
    }
  ];
  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }
  function applyTheme(id, doc) {
    doc = doc || document;
    var theme = themeById(id);
    var rootEl = doc.documentElement;
    var css = theme.css || {};
    Object.keys(THEME_BASE_CSS).forEach(function (k) {
      var v = Object.prototype.hasOwnProperty.call(css, k) ? css[k] : THEME_BASE_CSS[k];
      rootEl.style.setProperty(k, v);
    });
    Object.keys(THEME_BASE_GRADS).forEach(function (gid) {
      var el = doc.getElementById(gid);
      if (!el) return;
      var colors = (theme.grads && theme.grads[gid]) || THEME_BASE_GRADS[gid];
      var stops = el.querySelectorAll('stop');
      for (var i = 0; i < stops.length && i < colors.length; i++) stops[i].setAttribute('stop-color', colors[i]);
    });
    return theme;
  }

  /* ================= Lưu ván (localStorage) ================= */
  function loadJson(key) {
    try {
      var raw = JSON.parse(root.localStorage.getItem(key) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function saveJson(key, list) {
    try { root.localStorage.setItem(key, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function formatDate(ts) {
    try {
      var d = new Date(ts);
      function two(n) { return n < 10 ? '0' + n : '' + n; }
      return two(d.getDate()) + '/' + two(d.getMonth() + 1) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
    } catch (e) { return ''; }
  }

  root.BCMTools = {
    GLYPH: GLYPH, VNAME: VNAME, VALUE: VALUE,
    esc: esc, clamp: clamp, pct3: pct3, notation: notation,
    staticEval: staticEval, evalText: evalText, evalAdvice: evalAdvice, evalChart: evalChart,
    validateBoard: validateBoard,
    THEMES: THEMES, themeById: themeById, applyTheme: applyTheme,
    loadJson: loadJson, saveJson: saveJson, uid: uid, formatDate: formatDate
  };
})(typeof self !== 'undefined' ? self : this);
