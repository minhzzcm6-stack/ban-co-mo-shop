# Engine Cờ Tướng trong `engine/`

- **KuihuaFish** — bản sửa từ **Pikafish 2026-09-06** với mạng neural Xiangqi của Fairy-Stockfish.
  - Giấy phép: **GPL-3.0-or-later** (xem `licenses/GPL-3.0.md`).
  - Mã nguồn & bản vá: xem `licenses/ENGINE-SOURCE.md`.
  - Bản WASM + file glue `kuihuafish*.js/.wasm` được phân phối theo GPL-3.0; không có bảo hành.
- **Mạng neural** `xiangqi-net.data` (giải nén thành `xiangqi-c07e94a5c7cb.nnue`):
  - Do nhóm Pikafish huấn luyện, phát hành **CC0 1.0**; xem `licenses/NNUE-LICENSE.md`.
- **Sách khai cuộc** `opening-book.js`: do Bàn Cờ Mở tự sinh bằng chính engine
  KuihuaFish ở độ sâu 15–18 (184 thế cờ, chỉ giữ nước trong ngưỡng điểm), không chép
  từ sách có bản quyền.
- Các file `engine-worker.js` và phần giao diện `trai-nghiem.html`, `xiangqi-rules.js`
  do Bàn Cờ Mở tự viết, không phải mã nguồn của chaphet.space.

# Engine Cờ Úp trong `engine/`

- **Jieqi engine** `jieqi-engine.js` (Cờ Úp / Jieqi): đóng gói lại từ engine mã nguồn mở
  [yingwang/chinese_chess](https://github.com/yingwang/chinese_chess) (giấy phép **MIT**),
  bổ sung phần tìm kiếm nhiều thế giới ẩn và tối ưu độ mạnh cho Bàn Cờ Mở.
- Giao diện `trai-nghiem-co-up.html`, cấu hình `play-config.js`, `play-embed.js` và
  hai trang chơi thử do Bàn Cờ Mở tự viết, không sao chép mã nguồn hay tài nguyên
  từ chaphet.space.

Nguồn tham khảo công khai:
- Pikafish: https://github.com/official-pikafish/Pikafish
- Fairy-Stockfish NNUE: https://github.com/fairy-stockfish/Fairy-Stockfish-NNUE/releases/tag/xiangqi-c07e94a5c7cb
- Gói npm đối chiếu bản build: https://www.npmjs.com/package/xiaokuihua-engine-xiangqi
