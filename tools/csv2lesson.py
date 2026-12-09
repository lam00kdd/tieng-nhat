#!/usr/bin/env python3
"""Chuyển file CSV thành bài học JSON và tự thêm vào data/index.json.

Cách dùng:
  python3 tools/csv2lesson.py bai6.csv n5-06 "Bài 6 · Thời gian" N5 n5-06-thoi-gian.json

CSV cần dòng tiêu đề: ja,kana,romaji,en,vi
(có thể thêm các cột ex_ja,ex_en,ex_vi cho câu ví dụ)
"""
import csv, json, sys, pathlib

if len(sys.argv) != 6:
    sys.exit(__doc__)

csv_path, lesson_id, title, level, out_name = sys.argv[1:]
data_dir = pathlib.Path(__file__).resolve().parent.parent / "data"

words = []
with open(csv_path, encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        w = {k: (row.get(k) or "").strip() for k in ("ja", "kana", "romaji", "en", "vi")}
        if not w["ja"]:
            continue
        w["kana"] = w["kana"] or w["ja"]
        if (row.get("ex_ja") or "").strip():
            w["ex"] = {"ja": row["ex_ja"].strip(), "en": (row.get("ex_en") or "").strip(), "vi": (row.get("ex_vi") or "").strip()}
        words.append(w)

(data_dir / out_name).write_text(json.dumps(words, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

index_path = data_dir / "index.json"
index = json.loads(index_path.read_text(encoding="utf-8"))
index = [l for l in index if l["id"] != lesson_id]
index.append({"id": lesson_id, "title": title, "level": level, "file": out_name})
index_path.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Đã tạo {out_name} ({len(words)} từ) và cập nhật index.json")
