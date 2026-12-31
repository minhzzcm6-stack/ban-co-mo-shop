/*
 * Bàn Cờ Mở — worker cầu nối engine Cờ Tướng.
 * Engine: KuihuaFish (bản sửa từ Pikafish 2026-09-06), GPL-3.0-or-later.
 * Mạng NNUE: xiangqi-c07e94a5c7cb (CC0, xem licenses/).
 * Phần cầu nối này do Bàn Cờ Mở tự viết, giao tiếp UCI qua postMessage.
 */
'use strict';

var SIMD = (function () {
  try {
    return WebAssembly.validate(new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0,
      10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
    ]));
  } catch (e) { return false; }
})();

var BUILD = SIMD ? 'kuihuafish' : 'kuihuafish-nosimd';
var NET_NAME = '/xiangqi-c07e94a5c7cb.nnue';
var engine = null;
var pending = [];

function post(msg) { self.postMessage(msg); }

function send(cmd) {
  if (engine) {
    try { engine.postMessage(cmd); }
    catch (err) { post({ type: 'error', message: String(err && err.message || err) }); }
  } else {
    pending.push(cmd);
  }
}

self.onmessage = function (e) {
  var msg = e.data || {};
  if (msg.type === 'cmd') send(String(msg.cmd || ''));
};

async function gunzip(buf) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ giải nén GZip (DecompressionStream). Hãy cập nhật Chrome/WebView.');
  }
  var ds = new DecompressionStream('gzip');
  var stream = new Blob([buf]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function downloadNet(url) {
  var resp = await fetch(url, { cache: 'force-cache' });
  if (!resp.ok) throw new Error('Không tải được mạng engine (HTTP ' + resp.status + ')');
  var total = Number(resp.headers.get('content-length')) || 0;
  if (!resp.body || !resp.body.getReader) {
    var buf0 = await resp.arrayBuffer();
    post({ type: 'progress', loaded: buf0.byteLength, total: total || buf0.byteLength });
    return new Uint8Array(buf0);
  }
  var reader = resp.body.getReader();
  var chunks = [];
  var loaded = 0;
  for (;;) {
    var part = await reader.read();
    if (part.done) break;
    chunks.push(part.value);
    loaded += part.value.length;
    post({ type: 'progress', loaded: loaded, total: total });
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

async function init() {
  try {
    importScripts(BUILD + '.js');
    post({ type: 'status', phase: 'net' });

    var gz = await downloadNet(new URL('xiangqi-net.data', self.location.href).href);
    var net = await gunzip(gz);

    post({ type: 'status', phase: 'engine' });
    engine = await self.KuihuaFish({
      locateFile: function (f) { return new URL(f, self.location.href).href; },
      preRun: [function (mod) { mod.FS.writeFile(NET_NAME, net); }],
      print: function () {},
      printErr: function () {}
    });

    if (typeof engine.addMessageListener === 'function') {
      engine.addMessageListener(function (line) {
        if (typeof line === 'string' && line) post({ type: 'line', line: line });
      });
    }

    // Engine đã nạp mạng vào bộ nhớ; bỏ bản sao trong FS cho nhẹ.
    try { engine.FS.unlink(NET_NAME); } catch (e) {}

    engine.postMessage('uci');
    engine.postMessage('setoption name Hash value 32');
    post({ type: 'ready', simd: SIMD, build: BUILD });

    while (pending.length) send(pending.shift());
  } catch (err) {
    post({ type: 'error', message: String(err && err.message || err) });
  }
}

init();
