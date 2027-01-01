/* Bàn Cờ Mở — cấu hình chơi thử TOÀN CỤC đã deploy (do Buddy/admin xuất).
   File này là nguồn chân lý cho MỌI khách: enabled=false => KHÓA toàn bộ chơi thử,
   không bị localStorage của từng trình duyệt ghi đè. Để mở lại, đặt enabled=true
   (và xiangqi.enabled / jieqi.enabled = true) rồi deploy file này.
   Lưu ý: đây là cấu hình đầy đủ (mức AI, thời gian, gợi ý...) lấy từ mặc định đã tune. */
window.BCM_PLAY_CONFIG_BAKED = {
  "enabled": false,
  "gatePassword": "admin123",
  "defaultMode": "xiangqi",
  "title": "Chơi thử Cờ Tướng & Cờ Úp",
  "subtitle": "Đấu với AI ngay trên trình duyệt — Cờ Tướng Pikafish và Cờ Úp (Jieqi), cùng giao diện bàn cờ gỗ đẹp mắt.",
  "timeLimits": [
    0,
    600,
    300
  ],
  "xiangqi": {
    "enabled": false,
    "hintsDefault": true,
    "soundDefault": true,
    "showWdl": true,
    "bookEnabled": true,
    "maxLevel": 3,
    "levels": [
      {
        "label": "Dễ",
        "go": "go depth 5",
        "multipv": 5,
        "margin": 200
      },
      {
        "label": "Vừa",
        "go": "go depth 8",
        "multipv": 3,
        "margin": 60
      },
      {
        "label": "Khó",
        "go": "go movetime 1000",
        "multipv": 1,
        "margin": 0
      },
      {
        "label": "Rất khó",
        "go": "go movetime 3000",
        "multipv": 1,
        "margin": 0
      }
    ],
    "defaultLevel": 1,
    "defaultTime": 0
  },
  "jieqi": {
    "enabled": false,
    "hintsDefault": true,
    "soundDefault": true,
    "maxLevel": 3,
    "levels": [
      {
        "label": "Dễ",
        "depth": 3,
        "time": 900,
        "quiescence": 2,
        "worlds": 2,
        "jieqiTime": 900
      },
      {
        "label": "Vừa",
        "depth": 5,
        "time": 2200,
        "quiescence": 3,
        "worlds": 4,
        "jieqiTime": 2200
      },
      {
        "label": "Khó",
        "depth": 7,
        "time": 5000,
        "quiescence": 4,
        "worlds": 6,
        "jieqiTime": 4500
      },
      {
        "label": "Rất khó",
        "depth": 9,
        "time": 9000,
        "quiescence": 5,
        "worlds": 10,
        "jieqiTime": 9000
      }
    ],
    "defaultLevel": 1,
    "defaultTime": 0
  }
};
