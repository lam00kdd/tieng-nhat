# Nihongo – Web học tiếng Nhật (Nhật-Anh, Nhật-Việt)

Web tĩnh (HTML/CSS/JS thuần, không cần build) gồm: từ điển, flashcard, quiz, bảng Hiragana/Katakana, nghĩa Anh + Việt, phát âm bằng giọng đọc trình duyệt, tiến độ lưu trên máy.

## Chạy thử trên máy

```bash
python3 -m http.server 8000
# mở http://localhost:8000
```

(Không mở trực tiếp file index.html bằng đúng click đúp, vì trình duyệt chặn đọc file JSON.)

## Push lên GitHub và deploy miễn phí (GitHub Pages)

1. Tạo repo trống trên https://github.com/new (ví dụ `nihongo`, để Public).
2. Trong thư mục project:

```bash
git init -b main
git add .
git commit -m "Web học tiếng Nhật"
git remote add origin https://github.com/lam00kdd/tieng-nhat.git
git push -u origin main
```

3. Vào repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Mỗi lần push lên `main`, workflow `.github/workflows/pages.yml` tự deploy. Sau 1–2 phút web chạy tại `https://lam00kdd.github.io/tieng-nhat/`.

## Thêm bài học mới

Mỗi bài là một file JSON trong `data/`, được khai báo trong `data/index.json`.

**Cách 1: viết tay**

1. Tạo `data/n5-06-thoi-gian.json`:

```json
[
  { "ja": "今日", "kana": "きょう", "romaji": "kyō", "en": "today", "vi": "hôm nay",
    "ex": { "ja": "今日は月曜日です。", "en": "Today is Monday.", "vi": "Hôm nay là thứ Hai." } }
]
```

   (`ex` là tùy chọn.)

2. Thêm một dòng vào `data/index.json`:

```json
{ "id": "n5-06", "title": "Bài 6 · Thời gian", "level": "N5", "file": "n5-06-thoi-gian.json" }
```

**Cách 2: soạn bằng Excel/Google Sheets rồi xuất CSV**

Cột: `ja,kana,romaji,en,vi` (tùy chọn `ex_ja,ex_en,ex_vi`). Sau đó:

```bash
python3 tools/csv2lesson.py bai6.csv n5-06 "Bài 6 · Thời gian" N5 n5-06-thoi-gian.json
```

Script tự tạo file bài học và cập nhật `index.json`. Commit và push là web tự cập nhật.

Muốn thêm cấp độ khác (N4, N3...): đặt `"level": "N4"` trong `index.json` và thêm `<option>N4</option>` vào ô chọn cấp trong `index.html`.
