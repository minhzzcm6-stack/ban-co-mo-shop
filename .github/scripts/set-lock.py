#!/usr/bin/env python3
"""Flip the global play lock in play-config.baked.js.

Usage: set-lock.py lock|unlock
A single file controls BOTH standalone play pages and the shop embed:
top-level enabled plus xiangqi.enabled / jieqi.enabled.
"""
import io
import json
import sys

MODE = (sys.argv[1] if len(sys.argv) > 1 else "").strip().lower()
if MODE not in ("lock", "unlock"):
    raise SystemExit("usage: set-lock.py lock|unlock")

LOCKED = MODE == "lock"
FLAG = not LOCKED  # enabled=true means open

PATH = "play-config.baked.js"
raw = io.open(PATH, encoding="utf-8").read()
start, end = raw.index("{"), raw.rindex("}")
cfg = json.loads(raw[start:end + 1])

cfg["enabled"] = FLAG
cfg.setdefault("xiangqi", {})["enabled"] = FLAG
cfg.setdefault("jieqi", {})["enabled"] = FLAG

header = (
    "/* Bàn Cờ Mở — cấu hình chơi thử TOÀN CỤC đã deploy.\n"
    "   enabled=false => KHÓA toàn bộ chơi thử (Cờ Tướng + Cờ Úp);\n"
    "   enabled=true  => MỞ lại. File là nguồn chân lý cho mọi khách,\n"
    "   mọi trình duyệt/thiết bị/mạng/IP; không bị localStorage ghi đè. */\n"
)
out = header + "window.BCM_PLAY_CONFIG_BAKED = " + json.dumps(cfg, ensure_ascii=False, indent=2) + ";\n"
io.open(PATH, "w", encoding="utf-8").write(out)
print("play lock set to:", "LOCKED" if LOCKED else "OPEN")
