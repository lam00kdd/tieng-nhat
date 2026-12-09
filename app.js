"use strict";

/* ---------- Tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/ā/g, "a").toLowerCase();
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bỏ qua */ } }
};

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP"; u.rate = 0.85;
  speechSynthesis.speak(u);
}

/* ---------- Trạng thái ---------- */
let WORDS = [];            // tất cả từ, mỗi từ có lessonId, lessonTitle, level
let LESSONS = [];
let meaningLang = store.get("meaningLang", "both");
let known = new Set(store.get("known", []));
const wid = w => w.lessonId + ":" + w.ja;

/* ---------- Tải dữ liệu ---------- */
async function load() {
  const res = await fetch("data/index.json");
  LESSONS = await res.json();
  const parts = await Promise.all(LESSONS.map(async l => {
    const r = await fetch("data/" + l.file);
    const arr = await r.json();
    return arr.map(w => ({ ...w, lessonId: l.id, lessonTitle: l.title, level: l.level }));
  }));
  WORDS = parts.flat();
  initUI();
}

/* ---------- Hiển thị nghĩa ---------- */
function meaningHTML(w) {
  const vi = `<div class="m"><b>VI</b>${esc(w.vi)}</div>`;
  const en = `<div class="m"><b>EN</b>${esc(w.en)}</div>`;
  return meaningLang === "vi" ? vi : meaningLang === "en" ? en : vi + en;
}
function meaningText(w, lang) { return lang === "en" ? w.en : w.vi; }

/* ---------- Giao diện chung ---------- */
function fillSelects() {
  const opts = '<option value="">Tất cả bài học</option>' + LESSONS.map(l => `<option value="${esc(l.id)}">${esc(l.title)}</option>`).join("");
  ["cat", "cardCat", "quizCat"].forEach(id => $("#" + id).innerHTML = opts);
}

function initUI() {
  fillSelects();

  $$(".tab").forEach(b => b.onclick = () => {
    $$(".tab").forEach(x => x.classList.toggle("on", x === b));
    $$(".panel").forEach(p => p.classList.toggle("on", p.id === b.dataset.tab));
  });

  $$("[data-lang]").forEach(b => {
    b.classList.toggle("on", b.dataset.lang === meaningLang);
    b.onclick = () => {
      meaningLang = b.dataset.lang; store.set("meaningLang", meaningLang);
      $$("[data-lang]").forEach(x => x.classList.toggle("on", x === b));
      renderDict(); renderCard();
    };
  });

  $("#q").oninput = renderDict;
  $("#cat").onchange = renderDict;
  $("#lvl").onchange = renderDict;
  renderDict();

  initCards(); initQuiz(); initKana();
}

/* ---------- Từ điển ---------- */
function renderDict() {
  const q = norm($("#q").value.trim());
  const cat = $("#cat").value, lvl = $("#lvl").value;
  const rows = WORDS.filter(w =>
    (!cat || w.lessonId === cat) && (!lvl || w.level === lvl) &&
    (!q || [w.ja, w.kana, w.romaji, w.en, w.vi].some(f => norm(f).includes(q))));
  $("#count").textContent = rows.length + " từ";
  $("#list").innerHTML = rows.map((w, i) => `
    <article class="entry">
      <div class="jp"><span>${esc(w.ja)}</span><button class="spk" data-i="${i}" title="Nghe phát âm" aria-label="Nghe phát âm">🔊</button></div>
      <div>${w.kana !== w.ja ? `<span class="kana">${esc(w.kana)}</span> · ` : ""}<span class="romaji">${esc(w.romaji)}</span><span class="tag">${esc(w.level)}</span></div>
      ${meaningHTML(w)}
      ${w.ex ? `<div class="ex"><div class="jp2">${esc(w.ex.ja)}</div><div class="muted">${meaningLang !== "vi" ? esc(w.ex.en) : ""}${meaningLang === "both" ? "<br>" : ""}${meaningLang !== "en" ? esc(w.ex.vi) : ""}</div></div>` : ""}
    </article>`).join("") || '<p class="muted">Không tìm thấy từ nào.</p>';
  $$(".spk", $("#list")).forEach(b => b.onclick = () => speak(rows[+b.dataset.i].kana));
}

/* ---------- Flashcard ---------- */
let deck = [], pos = 0, flipped = false;
function initCards() {
  $("#cardCat").onchange = buildDeck;
  $("#cardMode").onchange = renderCard;
  $("#hideKnown").onchange = buildDeck;
  $("#flip").onclick = flipCard;
  $("#flash").onclick = flipCard;
  $("#know").onclick = () => mark(true);
  $("#again").onclick = () => mark(false);
  document.addEventListener("keydown", e => {
    if (!$("#cards").classList.contains("on")) return;
    if (e.code === "Space") { e.preventDefault(); flipCard(); }
    if (e.key === "ArrowRight") mark(true);
    if (e.key === "ArrowLeft") mark(false);
  });
  buildDeck();
}
function buildDeck() {
  const cat = $("#cardCat").value, hide = $("#hideKnown").checked;
  deck = shuffle(WORDS.filter(w => (!cat || w.lessonId === cat) && (!hide || !known.has(wid(w)))));
  pos = 0; flipped = false; renderCard();
}
function renderCard() {
  const box = $("#flash");
  if (!deck.length) { box.innerHTML = '<div class="tx">Hết thẻ · No cards left 🎉</div><div class="hint">Bỏ chọn “Ẩn từ đã thuộc” hoặc chọn bài khác.<br>Uncheck “Ẩn từ đã thuộc” or pick another lesson.</div>'; updateStat(); return; }
  const w = deck[pos % deck.length], mode = $("#cardMode").value;
  const front = mode === "ja"
    ? `<div class="big">${esc(w.ja)}</div>`
    : `<div class="tx">${meaningLang === "en" ? esc(w.en) : esc(w.vi)}</div>${meaningLang === "both" ? `<div class="muted">${esc(w.en)}</div>` : ""}`;
  const back = mode === "ja"
    ? `<div class="big">${esc(w.ja)}</div><div class="mid">${esc(w.kana)} · ${esc(w.romaji)}</div>${meaningHTML(w)}`
    : `<div class="big">${esc(w.ja)}</div><div class="mid">${esc(w.kana)} · ${esc(w.romaji)}</div>`;
  box.innerHTML = (flipped ? back : front) + `<div class="hint">${flipped ? "" : "Bấm để lật thẻ · Click to flip"}</div>`;
  updateStat();
}
function flipCard() {
  if (!deck.length) return;
  flipped = !flipped;
  if (flipped) speak(deck[pos % deck.length].kana);
  renderCard();
}
function mark(ok) {
  if (!deck.length) return;
  const idx = pos % deck.length, w = deck[idx];
  if (ok) known.add(wid(w)); else known.delete(wid(w));
  store.set("known", [...known]);
  flipped = false;
  // Khi ẩn từ đã thuộc: bỏ thẻ vừa thuộc khỏi bộ và giữ nguyên vị trí (thẻ kế tiếp tự dồn lên), tránh bỏ sót thẻ.
  if (ok && $("#hideKnown").checked) deck.splice(idx, 1); else pos = idx + 1;
  pos = deck.length ? pos % deck.length : 0;
  renderCard();
}
function updateStat() {
  const total = WORDS.length, k = WORDS.filter(w => known.has(wid(w))).length;
  $("#cardStat").textContent = `Đã thuộc ${k}/${total} từ · Thẻ còn lại trong bộ: ${deck.length}`;
}

/* ---------- Quiz ---------- */
let quiz = null;
function initQuiz() { $("#quizStart").onclick = startQuiz; $("#quizBox").innerHTML = '<p class="muted center">Chọn bài học rồi bấm “Bắt đầu”.</p>'; }
function startQuiz() {
  const cat = $("#quizCat").value;
  const pool = WORDS.filter(w => !cat || w.lessonId === cat);
  if (pool.length < 4) { $("#quizBox").innerHTML = '<p class="muted center">Cần ít nhất 4 từ để làm quiz.</p>'; return; }
  const dir = $("#quizDir").value, lang = $("#quizLang").value;
  const qs = shuffle(pool).slice(0, 10).map(w => {
    const key = x => dir === "ja2m" ? meaningText(x, lang) : x.ja;
    const wrong = [];
    for (const d of shuffle(WORDS)) { if (d !== w && key(d) !== key(w) && !wrong.some(x => key(x) === key(d))) wrong.push(d); if (wrong.length === 3) break; }
    return { w, options: shuffle([w, ...wrong]), key };
  });
  quiz = { qs, i: 0, score: 0, dir, lang, locked: false };
  renderQuiz();
}
function renderQuiz() {
  const box = $("#quizBox");
  if (quiz.i >= quiz.qs.length) {
    box.innerHTML = `<div class="q-title">${quiz.score}/${quiz.qs.length}</div><p class="q-sub">${quiz.score >= 8 ? "Xuất sắc! 🎉" : quiz.score >= 5 ? "Khá tốt, luyện thêm nhé!" : "Cố lên, thử lại nào!"}</p><div class="row"><button class="btn" id="again2">Làm lại</button></div>`;
    $("#again2").onclick = startQuiz; return;
  }
  const { w, options, key } = quiz.qs[quiz.i];
  const title = quiz.dir === "ja2m" ? esc(w.ja) : esc(meaningText(w, quiz.lang));
  const sub = quiz.dir === "ja2m" ? (w.kana !== w.ja ? esc(w.kana) + " · " : "") + esc(w.romaji) : "Chọn từ tiếng Nhật đúng";
  box.innerHTML = `<div class="progress"><i style="width:${quiz.i / quiz.qs.length * 100}%"></i></div>
    <div class="q-title">${title}</div><div class="q-sub">${sub}</div>
    <div class="opts">${options.map((o, n) => `<button class="opt" data-n="${n}">${quiz.dir === "ja2m" ? esc(key(o)) : esc(o.ja) + (o.kana !== o.ja ? `<br><small>${esc(o.kana)}</small>` : "")}</button>`).join("")}</div>`;
  quiz.locked = false;
  $$(".opt", box).forEach(b => b.onclick = () => {
    if (quiz.locked) return; quiz.locked = true;
    const chosen = options[+b.dataset.n], ok = chosen === w;
    if (ok) quiz.score++;
    b.classList.add(ok ? "ok" : "no");
    if (!ok) $$(".opt", box)[options.indexOf(w)].classList.add("ok");
    speak(w.kana);
    setTimeout(() => { quiz.i++; renderQuiz(); }, ok ? 700 : 1400);
  });
}

/* ---------- Bảng chữ cái ---------- */
const KANA = {
  hira: ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "や-ゆ-よ", "らりるれろ", "わ---を", "ん----"],
  kata: ["アイウエオ", "カキクケコ", "サシスセソ", "タチツテト", "ナニヌネノ", "ハヒフヘホ", "マミムメモ", "ヤ-ユ-ヨ", "ラリルレロ", "ワ---ヲ", "ン----"]
};
const ROMA = [["a", "i", "u", "e", "o"], ["ka", "ki", "ku", "ke", "ko"], ["sa", "shi", "su", "se", "so"], ["ta", "chi", "tsu", "te", "to"], ["na", "ni", "nu", "ne", "no"], ["ha", "hi", "fu", "he", "ho"], ["ma", "mi", "mu", "me", "mo"], ["ya", "", "yu", "", "yo"], ["ra", "ri", "ru", "re", "ro"], ["wa", "", "", "", "wo"], ["n", "", "", "", ""]];
function initKana() {
  const draw = type => {
    $("#kanaGrid").innerHTML = KANA[type].map((row, r) => [...row].map((ch, c) =>
      ch === "-" ? '<div class="kcell empty"></div>'
        : `<div class="kcell" data-k="${ch}"><b>${ch}</b><small>${ROMA[r][c]}</small></div>`).join("")).join("");
    $$(".kcell[data-k]").forEach(el => el.onclick = () => speak(el.dataset.k));
  };
  $$("[data-kana]").forEach(b => b.onclick = () => {
    $$("[data-kana]").forEach(x => x.classList.toggle("on", x === b));
    draw(b.dataset.kana);
  });
  draw("hira");
}

load().catch(err => {
  $("#list").innerHTML = `<p class="muted">Không tải được dữ liệu (${esc(err.message)}). Nếu mở file trực tiếp, hãy chạy: <code>python3 -m http.server</code> rồi vào http://localhost:8000</p>`;
});
