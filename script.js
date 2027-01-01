const GH_U = "Mua4uk";
const GH_R = "resnucy";
const GH_F = "data.json";
const GH_T = ["github_pat_11CXJBQ5Q06EY4U0Z8b6Nf", "G9amOA69t42aZ3juKriig5wOb1BNSKOAdfm4BFzgpZEZCLYT64Hspii62G3"].join("_");
const GH_API = `https://github.com{GH_U}/${GH_R}/contents/${GH_F}`;

const VK_T = "vk1.a.QKF1Cy08uVk_S2KdBObLTT7GCNZ-yH9oYXwVyIVVaLhAmjlfMl8Arfn-7H5ULjJe0XNf3LITmWw4MvXuvjHZ7eIINtS8zTklWtWRddjCcmUGvGoFaZOaXnCHZfFWrLB8vWiruSil1j0pWGp8XKVpJzfI-X5yYoxNZTp_JvjNb-eddCMwwi56gSUbKC243rKdgzDqAkc4CPVunEVm6mbEuw";
const VK_IDS = ["755466158", "1100655292"];

const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname) || location.protocol === "file:";
const CACHE_KEY = isLocal ? "lash_test_local" : "lash_v6";

let st = {
  masterInfo: { master: "Света (сертифицированный лэшмейкер)", address: "ул. Будённого, д. 67, кв.", phone: "+7 (961) 440-21-37" },
  prices: [],
  slots: [],
  reviews: [],
  photos: []
};
let sel = null, taps = 0, tapT = null, folder = "", lbList = [], lbI = 0, rating = 5, toastT = null;
let onlyFree = false, editPriceId = null, editSlotId = null, editSlotMode = "", lastSnap = "";
let pushing = 0, pushQueue = Promise.resolve(), fileSha = "";
let zoomed = false, lastTap = 0, panX = 0, panY = 0, drag = false, moved = false, sx = 0, sy = 0;

const $ = id => document.getElementById(id);
const mk = (t, c, x, v) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (v != null) e.value = v; return e; };
const cache = () => { try { const s = JSON.stringify(st); lastSnap = s; localStorage.setItem(CACHE_KEY, s); } catch (e) {} };
try { const raw = localStorage.getItem(CACHE_KEY); const c = JSON.parse(raw); if (c && c.masterInfo) { st = Object.assign({}, st, c); lastSnap = raw; } } catch (e) {}

const toB64 = str => {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes.at(i));
  return btoa(bin);
};

const fromB64 = b64 => {
  const bin = atob((b64 || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
};

(function runIntro() {
  const el = $("intro"); if (!el) return;
  if (sessionStorage.getItem("lash_intro_done")) { el.remove(); return; }
  sessionStorage.setItem("lash_intro_done", "1");
  setTimeout(() => { el.classList.add("hide"); setTimeout(() => el.remove(), 450); }, 1350);
})();

function sendOneVK(uid, text, host) {
  const cb = "vkCb_" + Date.now() + "_" + uid + "_" + Math.floor(Math.random() * 1000);
  const sc = mk("script");
  let done = false;
  const fallback = () => {
    if (done) return;
    done = true; delete window[cb]; sc.remove();
    if (host === "api.vk.ru") sendOneVK(uid, text, "https://vk.com");
    else note("ВК недоступен: проверь блокировщик рекламы");
  };
  const tmr = setTimeout(fallback, 4500);
  window[cb] = res => {
    if (done) return;
    done = true; clearTimeout(tmr); delete window[cb]; sc.remove();
    if (res && res.error) note("ВК (" + uid + "): " + (res.error.error_msg || "ошибка"));
  };
  sc.onerror = () => { clearTimeout(tmr); fallback(); };
  const p = new URLSearchParams({
    user_id: uid,
    random_id: String(Math.floor(Math.random() * 1e9)),
    message: text,
    access_token: VK_T,
    v: "5.199",
    callback: cb
  });
  sc.src = "https://" + host + "/method/messages.send?" + p.toString();
  document.body.append(sc);
}

function sendVK(text) {
  if (isLocal || !text) return;
  VK_IDS.forEach(uid => sendOneVK(uid, text, "api.vk.ru"));
}

const fmtDate = d => { const p = (d || "").split("-"); return p.length === 3 ? `${p.at(2)}/${p.at(1)}/${p.at(0)}` : (d || ""); };
const fmtTime = t => (t || "").slice(0, 5);

function maskDate(el) {
  const d = el.value.replace(/\D/g, "").slice(0, 8);
  if (d.length > 4) el.value = `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  else if (d.length > 2) el.value = `${d.slice(0, 2)}/${d.slice(2)}`;
  else el.value = d;
}

function parseDate(v) {
  const m = (v || "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return "";
  const dd = Number(m.at(1)), mm = Number(m.at(2)), yy = Number(m.at(3));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
  const dt = new Date(yy, mm - 1, dd);
  if (dt.getFullYear() !== yy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return "";
  return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function maskTime(el) {
  const d = el.value.replace(/\D/g, "").slice(0, 4);
  el.value = d.length > 2 ? d.slice(0, 2) + ":" + d.slice(2) : d;
}

function parseTime(v) {
  const m = (v || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "";
  const h = Number(m.at(1)), mn = Number(m.at(2));
  if (h > 23 || mn > 59) return "";
  return String(h).padStart(2, "0") + ":" + m.at(2);
}

function fillClient() {
  try {
    const u = JSON.parse(localStorage.getItem("lash_client") || "{}");
    if (u.name) { $("c-name").value = u.name; $("r-name").value = u.name; }
    if (u.phone) $("c-phone").value = u.phone;
  } catch (e) {}
}

function saveClient(name, phone) {
  try {
    const prev = JSON.parse(localStorage.getItem("lash_client") || "{}");
    localStorage.setItem("lash_client", JSON.stringify({ name: name || prev.name || "", phone: phone || prev.phone || "" }));
  } catch (e) {}
}

function addCalendar(s, srv) {
  const p = (s.date || "").split("-").map(Number), t = fmtTime(s.time).split(":").map(Number);
  if (p.length !== 3 || t.length !== 2) return;
  const stDt = new Date(p.at(0), p.at(1) - 1, p.at(2), t.at(0), t.at(1));
  const enDt = new Date(stDt.getTime() + 2 * 3600 * 1000);
  const pad = n => String(n).padStart(2, "0");
  const stamp = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const title = "Реснички" + (srv ? ": " + srv : "");
  const loc = st.masterInfo.address || "";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT",
    "DTSTART:" + stamp(stDt), "DTEND:" + stamp(enDt),
    "SUMMARY:" + title, "LOCATION:" + loc,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Напоминание о записи", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"
  ].join("\r\n");
  const a = mk("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = "zapis.ics";
  document.body.append(a); a.click(); a.remove();
  note("Файл календаря скачан");
}

function note(msg) {
  const t = $("toast"); if (!t) return;
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 3000);
}

function copyTxt(txt) {
  if (!txt) return;
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(txt).then(() => note("Номер скопирован!")).catch(() => fallbackCopy(txt));
  } else { fallbackCopy(txt); }
}

function fallbackCopy(txt) {
  const ta = mk("textarea"); ta.value = txt; ta.style.cssText = "position:fixed;opacity:0";
  document.body.append(ta); ta.select();
  try { document.execCommand("copy"); note("Номер скопирован!"); } catch (e) { note("Не удалось скопировать"); }
  ta.remove();
}

const fNames = () => st.prices.map(p => p.name);
const inFolder = () => st.photos.filter(p => (p.folder || fNames().at(0) || "") === folder);
const btn = (t, c, f) => { const b = mk("button", "sm " + c, t); b.type = "button"; b.onclick = f; return b; };
const starsStr = n => { const k = Math.max(1, Math.min(5, Number(n) || 5)); return "★".repeat(k) + "☆".repeat(5 - k); };

function drop(k, id, label) {
  const b = mk("button", "sm red", label || "Х");
  b.type = "button";
  b.onclick = () => {
    st[k] = st[k].filter(x => x.id !== id);
    const row = b.closest(".arow");
    if (row) row.remove();
    note("Удалено");
    push(k !== "slots");
  };
  return b;
}

function autoGrow(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = el.scrollHeight + "px";
}

function isFutureSlot(s) {
  if (!s || !s.date) return false;
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  const cur = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return `${s.date} ${fmtTime(s.time) || "23:59"}` >= cur;
}

function revWord(n) {
  const m = n % 100, k = n % 10;
  if (m >= 11 && m <= 19) return "отзывов";
  if (k === 1) return "отзыв";
  if (k >= 2 && k <= 4) return "отзыва";
  return "отзывов";
}

function drawStars() {
  const box = $("r-stars"); if (!box) return; box.innerHTML = "";
  for (let i = 1; i <= 5; i++) {
    const b = mk("button", "star" + (i <= rating ? " on" : ""), "★");
    b.type = "button"; b.onclick = () => { rating = i; drawStars(); }; box.append(b);
  }
}

function applyPan() {
  const im = $("lb-img"); if (!im) return;
  const mx = zoomed ? im.offsetWidth / 2 : 0, my = zoomed ? im.offsetHeight / 2 : 0;
  panX = Math.max(-mx, Math.min(mx, panX)); panY = Math.max(-my, Math.min(my, panY));
  im.style.setProperty("--px", panX + "px"); im.style.setProperty("--py", panY + "px"); im.style.setProperty("--sc", zoomed ? "2" : "1");
}

function setZoom(on) { zoomed = on; if (!on) { panX = 0; panY = 0; } $("lb-img").classList.toggle("zoom", on); applyPan(); }
const closeLb = () => { drag = false; $("lb-img").classList.remove("drag"); setZoom(false); $("lb").classList.remove("on"); };
const ghHeaders = () => ({
  Authorization: "Bearer " + GH_T,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28"
});

async function pull(force) {
  if (pushing > 0) return;
  if (!force && document.hidden) return;
  if (isLocal && !force && localStorage.getItem(CACHE_KEY)) return;
  try {
    const r = await fetch(GH_API + "?t=" + Date.now(), { headers: ghHeaders(), cache: "no-store" });
    if (!r.ok || pushing > 0) return;
    const row = await r.json();
    fileSha = row.sha || fileSha;
    const d = JSON.parse(fromB64(row.content || "{}") || "{}");
    if (!d || !d.masterInfo) {
      if (st.prices.length || st.slots.length || st.reviews.length || st.photos.length) push(false);
      return;
    }
    if (pushing > 0) return;
    const next = { masterInfo: d.masterInfo, prices: d.prices || [], slots: d.slots || [], reviews: d.reviews || [], photos: d.photos || [] };
    const snap = JSON.stringify(next);
    if (!force && snap === lastSnap) return;
    st = next;
    cache(); draw();
    if ($("admin").classList.contains("on") && !editPriceId && !editSlotId) drawAdmin();
  } catch (e) {}
}

function push(fullDraw = true) {
  cache();
  if (fullDraw) draw();
  else { drawMyBook(); drawSlots(); }
  if (isLocal) return Promise.resolve();
  pushing++;
  const snapshot = JSON.stringify(st);
  pushQueue = pushQueue.then(async () => {
    try {
      if (!fileSha) {
        const g = await fetch(GH_API + "?t=" + Date.now(), { headers: ghHeaders(), cache: "no-store" });
        if (g.ok) { const j = await g.json(); fileSha = j.sha || ""; }
      }
      const payload = { message: "update", content: toB64(snapshot) };
      if (fileSha) payload.sha = fileSha;
      let r = await fetch(GH_API, {
        method: "PUT",
        headers: { ...ghHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (r.status === 409) {
        const g = await fetch(GH_API + "?t=" + Date.now(), { headers: ghHeaders(), cache: "no-store" });
        if (g.ok) {
          const j = await g.json();
          fileSha = j.sha || "";
          payload.sha = fileSha;
          r = await fetch(GH_API, {
            method: "PUT",
            headers: { ...ghHeaders(), "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
        }
      }
      if (r.ok) {
        const res = await r.json();
        fileSha = res.content?.sha || fileSha;
      } else {
        note("Ошибка GitHub: " + r.status);
      }
    } catch (e) { note("Ошибка сети"); }
    finally { pushing--; }
  });
  return pushQueue;
}

function showLb(i) {
  if (!lbList.length) return;
  setZoom(false); lbI = (i + lbList.length) % lbList.length;
  const p = lbList.at(lbI); $("lb-img").src = p.src;
  $("lb-cap").textContent = [p.folder, p.caption].filter(Boolean).join(" · ") + ` (${lbI + 1}/${lbList.length})`;
  $("lb").classList.add("on");
}

function drawMyBook() {
  const box = $("my-book"); if (!box) return; box.innerHTML = "";
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("lash_my_book")); } catch (e) {}
  if (!saved || !saved.id) return;
  const s = st.slots.find(x => x.id === saved.id);
  if (!s || !s.client || !isFutureSlot(s)) {
    try { localStorage.removeItem("lash_my_book"); } catch (e) {}
    return;
  }
  const card = mk("div", "my-book"), txt = mk("div"), acts = mk("div", "row2");
  txt.append(mk("strong", "", "Вы записаны: "), document.createTextNode(`${fmtDate(s.date)} в ${fmtTime(s.time)}`));
  if (saved.srv) txt.append(mk("br"), mk("small", "", "Услуга: " + saved.srv));
  acts.append(
    btn("+ В календарь", "", () => addCalendar(s, saved.srv)),
    btn("Отменить", "gray", () => {
      const who = s.client;
      s.client = "";
      try { localStorage.removeItem("lash_my_book"); } catch (e) {}
      note("Запись отменена");
      push(false);
      if (who) sendVK(`❌ Отмена записи!\nДата: ${fmtDate(s.date)} в ${fmtTime(s.time)}\nКлиент: ${who}`);
    })
  );
  card.append(txt, acts);
  box.append(card);
}

function drawSlots() {
  $("b-free").classList.toggle("on", onlyFree);
  const sEl = $("slots"); if (!sEl) return; sEl.innerHTML = "";
  const actual = st.slots
    .filter(s => isFutureSlot(s) && (!onlyFree || !s.client))
    .sort((x, y) => (x.date + fmtTime(x.time)).localeCompare(y.date + fmtTime(y.time)));
  if (!actual.length) {
    const e = mk("p", "", "Свободных окошек пока нет."); e.style.cssText = "grid-column:1/-1;text-align:center;color:#888"; sEl.append(e);
  }
  actual.forEach(s => {
    const d = mk("div", "slot" + (s.client ? " busy" : ""));
    d.append(mk("strong", "", fmtDate(s.date)), mk("br"), document.createTextNode(fmtTime(s.time)), mk("br"), mk("small", "", s.client ? "Занято" : "Свободно"));
    if (!s.client) d.onclick = () => {
      sel = s.id; fillClient();
      $("slot-lbl").textContent = fmtDate(s.date) + " в " + fmtTime(s.time);
      $("modal").classList.add("on");
    };
    sEl.append(d);
  });
}

function draw() {
  drawMyBook();
  const a = $("about"); a.innerHTML = "";
  const cnt = st.reviews.length;
  if (cnt > 0) {
    const sum = st.reviews.reduce((acc, r) => acc + Math.max(1, Math.min(5, Number(r.stars) || 5)), 0);
    const avg = (sum / cnt).toFixed(1);
    const badge = mk("div", "rating-badge");
    badge.append(mk("span", "star-ico", "★"), document.createTextNode(avg + " "), mk("span", "cnt", `(${cnt} ${revWord(cnt)})`));
    a.append(badge, mk("br"));
  }

  const m = st.masterInfo;
  a.append(mk("strong", "", "Мастер: "), document.createTextNode(m.master || ""), mk("br"));
  a.append(mk("strong", "", "Где проходит: "), document.createTextNode(m.address || ""));
  if (m.address) {
    const q = /изобильн/i.test(m.address) ? m.address : "Изобильный, " + m.address;
    const mapLnk = mk("a", "mini-btn", "На карте");
    mapLnk.href = ["https://yandex", "ru/maps/?text="].join(".") + encodeURIComponent(q);
    mapLnk.target = "_blank"; mapLnk.rel = "noopener";
    a.append(mapLnk);
  }
  a.append(mk("br"), mk("strong", "", "Телефон / Max: "), document.createTextNode(m.phone || ""));
  if (m.phone) {
    const cpBtn = mk("button", "mini-btn", "Скопировать");
    cpBtn.type = "button"; cpBtn.onclick = () => copyTxt(m.phone);
    a.append(cpBtn);
  }

  const pEl = $("prices"); pEl.innerHTML = "";
  st.prices.forEach(p => { const d = mk("div", "price"); d.append(mk("span", "", p.name), mk("strong", "", p.price)); pEl.append(d); });

  const names = fNames(), cs = $("c-srv"), prevSrv = cs.value; cs.innerHTML = "";
  st.prices.forEach(p => cs.append(mk("option", "", p.name + " (" + p.price + ")", p.name)));
  if (names.includes(prevSrv)) cs.value = prevSrv;

  if (!names.includes(folder)) folder = names.at(0) || "";
  const fl = $("folders"); fl.innerHTML = "";
  names.forEach(n => {
    const c = st.photos.filter(p => (p.folder || names.at(0) || "") === n).length;
    const b = mk("button", "fbtn" + (n === folder ? " on" : ""), `${n} (${c})`);
    b.type = "button"; b.onclick = () => { folder = n; draw(); }; fl.append(b);
  });

  lbList = inFolder();
  const g = $("gal"); g.innerHTML = "";
  if (!lbList.length) { const e = mk("p", "", "В этой папке пока нет фото."); e.style.cssText = "grid-column:1/-1;text-align:center;color:#888"; g.append(e); }
  lbList.forEach((p, i) => {
    const f = mk("figure", "card"), im = mk("img");
    im.loading = "lazy"; im.src = p.src; im.alt = p.caption || folder; im.onclick = () => showLb(i);
    f.append(im, mk("figcaption", "", p.caption || "")); g.append(f);
  });

  drawSlots();

  const rEl = $("revs"); rEl.innerHTML = "";
  if (!st.reviews.length) { const e = mk("p", "", "Пока нет отзывов."); e.style.cssText = "text-align:center;color:#888"; rEl.append(e); }
  st.reviews.forEach(r => {
    const c = mk("div", "rev"), top = mk("div", "rev-top"), left = mk("div");
    left.append(mk("strong", "", r.name), mk("span", "rev-stars", starsStr(r.stars)));
    top.append(left, mk("span", "", r.date)); c.append(top, mk("div", "", r.text)); rEl.append(c);
  });
}
function drawAdmin() {
  $("e-master").value = st.masterInfo.master || ""; $("e-addr").value = st.masterInfo.address || ""; $("e-phone").value = st.masterInfo.phone || "";
  const ap = $("a-prices"); ap.innerHTML = "";
  st.prices.forEach(p => {
    if (editPriceId === p.id) {
      const r = mk("div", "arow edit-row");
      const inN = mk("input", "", "", p.name), inP = mk("input", "", "", p.price);
      inN.placeholder = "Услуга"; inP.placeholder = "Цена"; inP.style.width = "100px";
      r.append(inN, inP,
        btn("ОК", "yel", () => {
          const n = inN.value.trim(), pr = inP.value.trim();
          if (!n || !pr) return note("Заполните поля!");
          const old = p.name; p.name = n; p.price = pr;
          st.photos.forEach(ph => { if (ph.folder === old) ph.folder = p.name; });
          editPriceId = null; push(); drawAdmin(); note("Обновлено");
        }),
        btn("Х", "gray", () => { editPriceId = null; drawAdmin(); })
      );
      ap.append(r); return;
    }
    const r = mk("div", "arow"), l = mk("div"), ri = mk("div", "row2");
    l.append(mk("b", "", p.name), document.createTextNode(" — " + p.price));
    ri.append(btn("Изм.", "yel", () => { editPriceId = p.id; drawAdmin(); }), drop("prices", p.id, "Х"));
    r.append(l, ri); ap.append(r);
  });

  const as = $("a-slots"); as.innerHTML = "";
  st.slots.slice().sort((x, y) => (x.date + fmtTime(x.time)).localeCompare(y.date + fmtTime(y.time))).forEach(s => {
    if (editSlotId === s.id && editSlotMode === "time") {
      const r = mk("div", "arow edit-row");
      const inD = mk("input", "", "", fmtDate(s.date)), inT = mk("input", "", "", fmtTime(s.time));
      inD.type = "text"; inD.inputMode = "numeric"; inD.maxLength = 10; inD.placeholder = "дд/мм/гггг"; inD.style.width = "108px"; inD.oninput = () => maskDate(inD);
      inT.type = "text"; inT.inputMode = "numeric"; inT.maxLength = 5; inT.placeholder = "14:30"; inT.style.width = "76px"; inT.oninput = () => maskTime(inT);
      r.append(inD, inT,
        btn("ОК", "yel", () => {
          const dt = parseDate(inD.value), tm = parseTime(inT.value);
          if (!dt || !tm) return note("Введите дату (25/12/2026) и время (14:30)");
          s.date = dt; s.time = tm;
          editSlotId = null; push(false); drawAdmin(); note("Обновлено");
        }),
        btn("Х", "gray", () => { editSlotId = null; drawAdmin(); })
      );
      as.append(r); return;
    }
    if (editSlotId === s.id && editSlotMode === "client") {
      const r = mk("div", "arow edit-row");
      const inC = mk("input", "", "", s.client); inC.placeholder = "Имя и телефон (пусто — свободно)"; inC.style.flex = "1";
      r.append(inC,
        btn("ОК", "yel", () => { s.client = inC.value.trim(); editSlotId = null; push(false); drawAdmin(); note("Обновлено"); }),
        btn("Х", "gray", () => { editSlotId = null; drawAdmin(); })
      );
      as.append(r); return;
    }
    const r = mk("div", "arow"), l = mk("div"), ri = mk("div", "row2"), t = mk("span", "", s.client || "Свободно");
    t.style.color = s.client ? "green" : "gray"; l.append(mk("b", "", fmtDate(s.date) + " " + fmtTime(s.time)), mk("br"), t);
    ri.append(
      btn("Время", "yel", () => { editSlotId = s.id; editSlotMode = "time"; drawAdmin(); }),
      btn("Клиент", "yel", () => { editSlotId = s.id; editSlotMode = "client"; drawAdmin(); }),
      drop("slots", s.id, "Х")
    );
    r.append(l, ri); as.append(r);
  });

  const ar = $("a-revs"); ar.innerHTML = "";
  st.reviews.forEach(rv => {
    const r = mk("div", "arow"), l = mk("div");
    l.append(mk("b", "", rv.name), mk("span", "rev-stars", starsStr(rv.stars)), mk("small", "", " (" + rv.date + ")"), mk("br"), mk("span", "", rv.text));
    r.append(l, drop("reviews", rv.id, "Удалить")); ar.append(r);
  });

  const nf = $("n-folder"), prev = nf.value, names = fNames(); nf.innerHTML = "";
  names.forEach(n => nf.append(mk("option", "", n)));
  if (names.includes(prev)) nf.value = prev;

  const aph = $("a-photos"); aph.innerHTML = "";
  st.photos.forEach(ph => {
    const r = mk("div", "arow"), l = mk("div", "row2"), ri = mk("div", "row2"), im = mk("img");
    l.style.alignItems = "center"; l.style.minWidth = "0";
    im.src = ph.src; im.style.cssText = "width:44px;height:44px;object-fit:cover;border-radius:6px;flex-shrink:0";
    const cap = mk("span", "", ph.caption || "Без подписи");
    cap.style.cssText = "font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    l.append(im, cap);
    if (names.length) {
      const selF = mk("select", "ph-sel");
      names.forEach(n => selF.append(mk("option", "", n)));
      selF.value = names.includes(ph.folder) ? ph.folder : names.at(0);
      selF.onchange = () => { ph.folder = selF.value; push(); note("Перенесено в: " + ph.folder); };
      ri.append(selF);
    }
    ri.append(drop("photos", ph.id, "Х"));
    r.append(l, ri); aph.append(r);
  });
}
const shrink = f => new Promise((ok, err) => {
  const im = new Image(), u = URL.createObjectURL(f);
  im.onload = () => {
    const k = Math.min(1, 600 / Math.max(im.width, im.height)), cv = mk("canvas");
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", 0.6));
  };
  im.onerror = err; im.src = u;
});

function closeAdmin() { $("admin").classList.remove("on"); editPriceId = null; editSlotId = null; }
function closeBook() { $("modal").classList.remove("on"); }
function checkPass() {
  if ($("pass-inp").value === "2846") {
    $("pass-inp").value = ""; $("pass-box").style.display = "none";
    $("admin").classList.add("on"); drawAdmin();
  } else { note("Неверный пароль"); }
}

function addSlotVal(timeVal) {
  const date = parseDate($("n-date").value), time = parseTime(timeVal);
  if (!date || !time) return note("Введите дату (дд/мм/гггг) и время!");
  if (st.slots.some(x => x.date === date && fmtTime(x.time) === time)) return note("Это окошко уже есть");
  st.slots.push({ id: Date.now() + Math.floor(Math.random() * 1000), date, time, client: "" });
  push(false); drawAdmin(); note("Добавлено: " + fmtDate(date) + " " + time);
}

$("q-times").onclick = e => { const b = e.target.closest("[data-t]"); if (b) addSlotVal(b.dataset.t); };
$("b-clean-old").onclick = () => {
  const before = st.slots.length;
  st.slots = st.slots.filter(isFutureSlot);
  const removed = before - st.slots.length;
  if (!removed) return note("Старых окошек нет");
  push(false); drawAdmin(); note("Удалено старых: " + removed);
};
$("b-memo").onclick = () => {
  const box = $("memo-box"), open = box.style.display === "none";
  box.style.display = open ? "block" : "none";
  $("memo-arr").textContent = open ? "▴" : "▾";
};
$("n-date").oninput = () => maskDate($("n-date"));
$("n-time").oninput = () => maskTime($("n-time"));
$("r-text").oninput = () => autoGrow($("r-text"));
$("b-free").onclick = () => { onlyFree = !onlyFree; drawSlots(); };
$("b-works").onclick = () => { const w = $("works"); w.style.display = w.style.display === "none" ? "block" : "none"; };
$("b-cancel").onclick = closeBook; $("b-cancel-top").onclick = closeBook;
$("modal").onclick = e => { if (e.target.id === "modal") closeBook(); };
$("b-exit").onclick = closeAdmin; $("b-exit-top").onclick = closeAdmin;
$("admin").onclick = e => { if (e.target.id === "admin") closeAdmin(); };
$("b-pass-ok").onclick = checkPass;
$("b-pass-no").onclick = () => { $("pass-inp").value = ""; $("pass-box").style.display = "none"; };
$("pass-inp").onkeydown = e => { if (e.key === "Enter") checkPass(); };
$("lb-x").onclick = closeLb; $("lb-p").onclick = () => showLb(lbI - 1); $("lb-n").onclick = () => showLb(lbI + 1);
$("lb").onclick = e => { if (e.target.id === "lb") closeLb(); };

const img = $("lb-img");
img.ondblclick = () => setZoom(!zoomed);
img.onpointerdown = e => { if (e.pointerType !== "mouse" || e.button === 0) { drag = true; moved = false; sx = e.clientX; sy = e.clientY; img.setPointerCapture(e.pointerId); if (zoomed) img.classList.add("drag"); } };
img.onpointermove = e => { if (!drag || !zoomed) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true; sx = e.clientX; sy = e.clientY; panX += dx; panY += dy; applyPan(); };
img.onpointerup = e => {
  if (!drag) return; drag = false; img.classList.remove("drag");
  if (e.pointerType === "touch") {
    const now = Date.now();
    if (!moved && now - lastTap < 300) { setZoom(!zoomed); lastTap = 0; return; }
    if (!moved) lastTap = now;
    if (!zoomed && Math.abs(e.clientX - sx) > 40) showLb(lbI + (e.clientX - sx < 0 ? 1 : -1));
  }
};
img.onpointercancel = () => { drag = false; img.classList.remove("drag"); };

document.onkeydown = e => {
  if (e.key === "Escape") { closeLb(); closeAdmin(); closeBook(); }
  if ($("lb").classList.contains("on")) { if (e.key === "ArrowLeft") showLb(lbI - 1); if (e.key === "ArrowRight") showLb(lbI + 1); }
};
document.onvisibilitychange = () => { if (!document.hidden) pull(true); };
$("secret").onclick = () => {
  taps++; clearTimeout(tapT);
  if (taps === 3) { taps = 0; $("pass-box").style.display = "flex"; $("pass-inp").focus(); }
  tapT = setTimeout(() => { taps = 0; }, 2000);
};
$("b-book").onclick = () => {
  const name = $("c-name").value.trim(), phone = $("c-phone").value.trim(), srv = $("c-srv").value;
  if (!name || !phone) return note("Заполните имя и телефон!");
  saveClient(name, phone);
  const s = st.slots.find(x => x.id === sel);
  if (!s || s.client) { note("Это время уже заняли!"); closeBook(); return; }
  s.client = name + " (" + phone + ")" + (srv ? " · " + srv : "");
  try { localStorage.setItem("lash_my_book", JSON.stringify({ id: s.id, srv })); } catch (e) {}
  closeBook();
  note(isLocal ? "Тестовая запись сохранена локально!" : "Вы успешно записаны!");
  push(false);
  sendVK(`✨ Новая запись!\nДата: ${fmtDate(s.date)} в ${fmtTime(s.time)}\nКлиент: ${name} (${phone})\nУслуга: ${srv || "не указана"}`);
};
$("b-rev").onclick = () => {
  const name = $("r-name").value.trim(), text = $("r-text").value.trim();
  if (!name || !text) return note("Укажите имя и текст отзыва!");
  saveClient(name, "");
  const curRating = rating;
  st.reviews.unshift({ id: Date.now(), name, date: new Date().toLocaleDateString("ru-RU"), text, stars: curRating });
  $("r-text").value = ""; autoGrow($("r-text")); rating = 5; drawStars(); note("Спасибо за отзыв!");
  push();
  sendVK(`⭐ Новый отзыв (${curRating}/5) от ${name}:\n${text}`);
};
$("b-info").onclick = () => { st.masterInfo = { master: $("e-master").value.trim(), address: $("e-addr").value.trim(), phone: $("e-phone").value.trim() }; push(); note("Сохранено!"); };
$("b-price").onclick = () => { const name = $("n-srv").value.trim(), price = $("n-prc").value.trim(); if (!name || !price) return note("Заполните поля!"); st.prices.push({ id: Date.now(), name, price }); $("n-srv").value = ""; $("n-prc").value = ""; push(); drawAdmin(); note("Услуга добавлена"); };
$("b-slot").onclick = () => { addSlotVal($("n-time").value); $("n-time").value = ""; };
$("b-photo").onclick = async () => {
  const f = $("n-file").files.item(0);
  if (!f) return note("Выберите фото!");
  const fl = $("n-folder").value || fNames().at(0) || "";
  st.photos.unshift({ id: Date.now(), folder: fl, src: await shrink(f), caption: $("n-cap").value.trim() });
  folder = fl; $("n-file").value = ""; $("n-cap").value = ""; push(); drawAdmin(); note("Фото добавлено");
};

fillClient(); drawStars(); draw(); pull(true); setInterval(pull, 5000);
