/*
 * Bàn Cờ Mở — bộ luật Cờ Tướng (Xiangqi) viết riêng cho trang trải nghiệm.
 * Tọa độ: r = 0 (hàng trên cùng / nền Đen) .. 9 (hàng dưới cùng / nền Đỏ),
 *         c = 0 (trái) .. 8 (phải). Ô = r*9 + c.
 * Quân: chữ HOA = Đỏ (K Tướng, A Sĩ, B Tượng, N Mã, R Xe, C Pháo, P Tốt),
 *       chữ thường = Đen (k, a, b, n, r, c, p).
 * File này độc lập, chạy được trên trình duyệt (window.XQ) lẫn Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.XQ = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ROWS = 10, COLS = 9;

  function idx(r, c) { return r * COLS + c; }
  function inBoard(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < COLS; }
  function isRed(p) { return !!p && p >= 'A' && p <= 'Z'; }
  function colorOf(p) { return !p ? null : (isRed(p) ? 'r' : 'b'); }
  function sameColor(a, b) { return !!a && !!b && isRed(a) === isRed(b); }

  function initialBoard() {
    var b = new Array(ROWS * COLS).fill(null);
    function put(r, c, p) { b[idx(r, c)] = p; }
    var back = ['r', 'n', 'b', 'a', 'k', 'a', 'b', 'n', 'r'];
    for (var c = 0; c < COLS; c++) {
      put(0, c, back[c]);
      put(9, c, back[c].toUpperCase());
    }
    put(2, 1, 'c'); put(2, 7, 'c');
    put(7, 1, 'C'); put(7, 7, 'C');
    var pawnCols = [0, 2, 4, 6, 8];
    for (var i = 0; i < pawnCols.length; i++) {
      put(3, pawnCols[i], 'p');
      put(6, pawnCols[i], 'P');
    }
    return b;
  }

  function cloneBoard(b) { return b.slice(); }

  function inPalace(r, c, red) {
    if (c < 3 || c > 5) return false;
    return red ? (r >= 7 && r <= 9) : (r >= 0 && r <= 2);
  }

  function ownHalf(r, red) { return red ? r >= 5 : r <= 4; }

  /* Sinh các nước đi "giả luật" (chưa xét có để tướng bị chiếu không). */
  function pseudoMoves(board, r, c) {
    var piece = board[idx(r, c)];
    if (!piece) return [];
    var red = isRed(piece);
    var out = [];

    function land(tr, tc) {
      if (!inBoard(tr, tc)) return false;
      var target = board[idx(tr, tc)];
      if (target && sameColor(piece, target)) return false;
      out.push({ fr: r, fc: c, tr: tr, tc: tc, piece: piece, captured: target });
      return !target; // true nếu ô trống (để tiếp tục tia)
    }

    var kind = piece.toUpperCase();

    if (kind === 'K') {
      var kSteps = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (var k = 0; k < 4; k++) {
        var kr = r + kSteps[k][0], kc = c + kSteps[k][1];
        if (inPalace(kr, kc, red)) land(kr, kc);
      }
    } else if (kind === 'A') {
      var aSteps = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (var a = 0; a < 4; a++) {
        var ar = r + aSteps[a][0], ac = c + aSteps[a][1];
        if (inPalace(ar, ac, red)) land(ar, ac);
      }
    } else if (kind === 'B') {
      var bSteps = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
      for (var bi = 0; bi < 4; bi++) {
        var br = r + bSteps[bi][0], bc = c + bSteps[bi][1];
        if (!inBoard(br, bc) || !ownHalf(br, red)) continue;
        var er = r + bSteps[bi][0] / 2, ec = c + bSteps[bi][1] / 2;
        if (board[idx(er, ec)]) continue; // mắt tượng bị chặn
        land(br, bc);
      }
    } else if (kind === 'N') {
      // [dr, dc, legDr, legDc]
      var nSteps = [
        [-2, -1, -1, 0], [-2, 1, -1, 0],
        [2, -1, 1, 0], [2, 1, 1, 0],
        [-1, -2, 0, -1], [1, -2, 0, -1],
        [-1, 2, 0, 1], [1, 2, 0, 1]
      ];
      for (var ni = 0; ni < 8; ni++) {
        var n = nSteps[ni];
        var nr = r + n[0], nc = c + n[1];
        if (!inBoard(nr, nc)) continue;
        if (board[idx(r + n[2], c + n[3])]) continue; // chân ngựa bị chặn
        land(nr, nc);
      }
    } else if (kind === 'R') {
      var rays = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (var ri = 0; ri < 4; ri++) {
        var rr = r + rays[ri][0], rc = c + rays[ri][1];
        while (inBoard(rr, rc)) {
          if (!land(rr, rc)) break;
          rr += rays[ri][0]; rc += rays[ri][1];
        }
      }
    } else if (kind === 'C') {
      var cRays = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (var ci = 0; ci < 4; ci++) {
        var cr = r + cRays[ci][0], cc = c + cRays[ci][1];
        // Giai đoạn 1: đi như xe tới khi gặp quân cản (ngòi pháo)
        while (inBoard(cr, cc) && !board[idx(cr, cc)]) {
          out.push({ fr: r, fc: c, tr: cr, tc: cc, piece: piece, captured: null });
          cr += cRays[ci][0]; cc += cRays[ci][1];
        }
        if (!inBoard(cr, cc)) continue;
        // Gặp ngòi: bỏ qua ngòi, tìm quân đầu tiên sau ngòi để ăn
        cr += cRays[ci][0]; cc += cRays[ci][1];
        while (inBoard(cr, cc)) {
          if (board[idx(cr, cc)]) {
            land(cr, cc);
            break;
          }
          cr += cRays[ci][0]; cc += cRays[ci][1];
        }
      }
    } else if (kind === 'P') {
      var forward = red ? -1 : 1;
      land(r + forward, c);
      var crossed = red ? (r <= 4) : (r >= 5);
      if (crossed) {
        land(r, c - 1);
        land(r, c + 1);
      }
    }
    return out;
  }

  function findKing(board, red) {
    var wanted = red ? 'K' : 'k';
    for (var i = 0; i < board.length; i++) if (board[i] === wanted) return i;
    return -1;
  }

  /* Tướng có đang bị tấn công không (gồm cả quy tắc hai tướng không được đối mặt). */
  function kingInCheck(board, red) {
    var kingPos = findKing(board, red);
    if (kingPos < 0) return true;
    var kr = Math.floor(kingPos / COLS), kc = kingPos % COLS;

    // Hai tướng đối mặt trên cùng cột, không có quân chặn.
    var ek = findKing(board, !red);
    if (ek >= 0) {
      var er = Math.floor(ek / COLS), ec = ek % COLS;
      if (ec === kc) {
        var lo = Math.min(kr, er), hi = Math.max(kr, er);
        var blocked = false;
        for (var rr = lo + 1; rr < hi; rr++) {
          if (board[idx(rr, kc)]) { blocked = true; break; }
        }
        if (!blocked) return true;
      }
    }

    // Mọi nước giả luật của quân địch nếu kết thúc ở ô tướng là chiếu.
    for (var p = 0; p < board.length; p++) {
      var piece = board[p];
      if (!piece || isRed(piece) === red) continue;
      var pr = Math.floor(p / COLS), pc = p % COLS;
      var moves = pseudoMoves(board, pr, pc);
      for (var m = 0; m < moves.length; m++) {
        if (moves[m].tr === kr && moves[m].tc === kc) return true;
      }
    }
    return false;
  }

  function applyMove(board, m) {
    var from = idx(m.fr, m.fc), to = idx(m.tr, m.tc);
    var captured = board[to];
    board[to] = board[from];
    board[from] = null;
    return captured;
  }

  function undoMove(board, m, captured) {
    board[idx(m.fr, m.fc)] = m.piece;
    board[idx(m.tr, m.tc)] = captured || null;
  }

  function legalMovesFrom(board, r, c) {
    var piece = board[idx(r, c)];
    if (!piece) return [];
    var red = isRed(piece);
    var pseudo = pseudoMoves(board, r, c);
    var legal = [];
    for (var i = 0; i < pseudo.length; i++) {
      var m = pseudo[i];
      var captured = applyMove(board, m);
      if (!kingInCheck(board, red)) legal.push(m);
      undoMove(board, m, captured);
    }
    return legal;
  }

  function allLegalMoves(board, red) {
    var all = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var p = board[idx(r, c)];
        if (!p || isRed(p) !== red) continue;
        var ms = legalMovesFrom(board, r, c);
        for (var i = 0; i < ms.length; i++) all.push(ms[i]);
      }
    }
    return all;
  }

  /* ---- Chuyển đổi tọa độ UCI của Pikafish: file a..i (c=0..8), rank 0..9 từ nền Đỏ ---- */
  function squareToUci(r, c) {
    return String.fromCharCode(97 + c) + String(9 - r);
  }
  function squareFromUci(sq) {
    var c = sq.charCodeAt(0) - 97;
    var rank = parseInt(sq.charAt(1), 10);
    return { r: 9 - rank, c: c };
  }
  function moveToUci(m) {
    return squareToUci(m.fr, m.fc) + squareToUci(m.tr, m.tc);
  }
  function uciToMove(uci) {
    var a = squareFromUci(uci.slice(0, 2));
    var b = squareFromUci(uci.slice(2, 4));
    return { fr: a.r, fc: a.c, tr: b.r, tc: b.c };
  }
  function sameMove(a, b) {
    return a.fr === b.fr && a.fc === b.fc && a.tr === b.tr && a.tc === b.tc;
  }

  function positionKey(board, redToMove) {
    // Phải giữ cả ô trống ('.'): nếu bỏ ô trống, hai thế cờ khác nhau trong cùng
    // một hàng sẽ cho cùng một chuỗi và bị nhận nhầm là lặp thế (báo Hòa oan).
    var out = '';
    for (var i = 0; i < board.length; i++) out += board[i] || '.';
    return out + (redToMove ? ' r' : ' b');
  }

  /* ---- FEN (chuẩn UCCI/Pikafish): hàng 0 (Đen) trước, w = Đỏ đi, b = Đen đi ---- */
  function boardToFen(board, redToMove, halfmove, fullmove) {
    var rows = [];
    for (var r = 0; r < ROWS; r++) {
      var s = '', empty = 0;
      for (var c = 0; c < COLS; c++) {
        var p = board[idx(r, c)];
        if (!p) { empty++; continue; }
        if (empty) { s += empty; empty = 0; }
        s += p;
      }
      if (empty) s += empty;
      rows.push(s);
    }
    var half = Math.max(0, Math.floor(Number(halfmove) || 0));
    var full = Math.max(1, Math.floor(Number(fullmove) || 1));
    return rows.join('/') + ' ' + (redToMove ? 'w' : 'b') + ' - - ' + half + ' ' + full;
  }
  function parseFen(fen) {
    if (typeof fen !== 'string') return null;
    var text = fen.trim().replace(/[０-９]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFF10 + 48);
    });
    if (!text) return null;
    var parts = text.split(/\s+/);
    var rows = parts[0].split('/');
    if (rows.length !== ROWS) return null;
    var board = new Array(ROWS * COLS).fill(null);
    for (var r = 0; r < ROWS; r++) {
      var row = rows[r], c = 0;
      for (var i = 0; i < row.length; i++) {
        var ch = row.charAt(i);
        if (ch >= '1' && ch <= '9') {
          c += Number(ch);
        } else if ('rnbakcpRNBAKCP'.indexOf(ch) >= 0) {
          if (c >= COLS) return null;
          board[idx(r, c)] = ch;
          c++;
        } else {
          return null;
        }
      }
      if (c !== COLS) return null;
    }
    var turn = 'r';
    if (parts[1]) {
      var t = parts[1].toLowerCase();
      if (t === 'b' || t === 'black') turn = 'b';
      else if (t === 'w' || t === 'r' || t === 'red') turn = 'r';
      else return null;
    }
    var half = Math.max(0, parseInt(parts[4], 10) || 0);
    var full = Math.max(1, parseInt(parts[5], 10) || 1);
    return { board: board, turn: turn, halfmove: half, fullmove: full };
  }

  return {
    ROWS: ROWS, COLS: COLS,
    idx: idx, inBoard: inBoard, isRed: isRed, colorOf: colorOf,
    initialBoard: initialBoard, cloneBoard: cloneBoard,
    pseudoMoves: pseudoMoves, legalMovesFrom: legalMovesFrom, allLegalMoves: allLegalMoves,
    kingInCheck: kingInCheck, findKing: findKing,
    applyMove: applyMove, undoMove: undoMove,
    squareToUci: squareToUci, squareFromUci: squareFromUci,
    moveToUci: moveToUci, uciToMove: uciToMove, sameMove: sameMove,
    positionKey: positionKey, boardToFen: boardToFen, parseFen: parseFen
  };
});
