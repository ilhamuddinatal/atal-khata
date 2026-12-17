/* ATAL KHATA — 3/5: storage, sample data, ledger math, UI primitives, router. All data stays on this device (localStorage). */
"use strict";
/* ---------- storage ---------- */
const KEY = "atal-khata-v1";
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { mem[k] = v; } },
  del(k) { try { localStorage.removeItem(k); } catch { delete mem[k]; } },
};
const defaultSettings = () => ({
  shopName: "ATAL KHATA", ownerName: "الهام الدین اتل", ownerNameEn: "Ilhamuddin Atal", photo: typeof OWNER_PHOTO === "string" ? OWNER_PHOTO : "",
  lang: "ps", theme: "atal", mode: "dark",
  pinHash: "", pinSalt: "", fpId: "", autoLockMin: 2,
  installDismissed: 0,
});

function sampleData() {
  const d = (offset) => { const x = new Date(); x.setDate(x.getDate() - offset); return todayISO(x); };
  const c1 = { id: uid(), name: "احمد ولي (نمونه)", phone: "0700000001", address: "جلال آباد", createdAt: d(9), sample: true };
  const c2 = { id: uid(), name: "ګل محمد (نمونه)", phone: "0700000002", address: "سرخرود", createdAt: d(8), sample: true };
  const c3 = { id: uid(), name: "نصیر احمد (نمونه)", phone: "0700000003", address: "بهسود", createdAt: d(6), sample: true };
  const s = (c, item, price, qty, off, note = "") => ({ id: uid(), customerId: c.id, type: "sale", item, price, qty, amount: round2(price * qty), date: d(off), note, createdAt: Date.now() - off * 864e5, sample: true });
  const p = (c, amount, off, note = "") => ({ id: uid(), customerId: c.id, type: "payment", amount, date: d(off), note, createdAt: Date.now() - off * 864e5 + 1000, sample: true });
  return {
    customers: [c1, c2, c3],
    entries: [
      s(c1, "وریژې (کېلو)", 120, 10, 6), s(c1, "غوړی (لیتر)", 160, 5, 4), p(c1, 1000, 2, "نغدې"),
      s(c2, "بوره (کېلو)", 85, 7, 5), s(c2, "چای (پاکټ)", 250, 2, 1), p(c2, 1095, 0),
      s(c3, "اوړه (بورۍ)", 1450, 1, 3), s(c3, "صابون", 45, 6, 0), p(c3, 500, 1),
    ],
  };
}

let state;
function load() {
  let raw = null;
  try { raw = JSON.parse(store.get(KEY) || "null"); } catch { raw = null; }
  if (!raw || !Array.isArray(raw.customers)) {
    state = { v: 1, settings: defaultSettings(), ...sampleData() };
    save();
  } else {
    state = { v: 1, customers: raw.customers, entries: Array.isArray(raw.entries) ? raw.entries : [], settings: { ...defaultSettings(), ...(raw.settings || {}) } };
  }
}
function save() { store.set(KEY, JSON.stringify(state)); }
const S = () => state.settings;
const t = (k) => (T[S().lang] && T[S().lang][k]) || T.ps[k] || k;
const isPs = () => S().lang === "ps";

/* ---------- money & dates ---------- */
const fmt = (n) => { const v = round2(Math.abs(n)); return v.toLocaleString("en-US", { maximumFractionDigits: 2 }); };
const money = (n, cls = "") => `<span class="num ${cls}">${n < 0 ? "-" : ""}${fmt(n)}</span> <small>${t("afn")}</small>`;
const moneyTxt = (n) => `${n < 0 ? "-" : ""}${fmt(n)} ${t("afn")}`;
const dayName = (d) => (isPs() ? PS_DAYS : EN_DAYS)[d.getDay()];
function solarParts(d) {
  try {
    const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
    const g = (ty) => parseInt((parts.find((p) => p.type === ty) || {}).value, 10);
    const y = g("year"), m = g("month"), dd = g("day");
    if (!y || !m || !dd) return null;
    return { y, m, d: dd };
  } catch { return null; }
}
function longDate(d) {
  if (isPs()) {
    const sp = solarParts(d);
    const greg = `${d.getDate()} ${PS_GREG_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    return { main: `${dayName(d)}، ${sp ? `${sp.d} ${PS_SOLAR_MONTHS[sp.m - 1]} ${sp.y} لمریز` : greg}`, sub: sp ? `${greg} عیسوي` : "" };
  }
  return { main: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), sub: (() => { const sp = solarParts(d); return sp ? `${sp.d}/${sp.m}/${sp.y} (Solar Hijri)` : ""; })() };
}
const shortDate = (iso) => { const d = parseISO(iso); return isPs() ? `${dayName(d)}، ${d.getDate()} ${PS_GREG_MONTHS[d.getMonth()]}` : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); };
const fullShortDate = (iso) => { const d = parseISO(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };

/* ---------- ledger math ---------- */
function totalsFor(cid) {
  let sales = 0, paid = 0, count = 0, last = "";
  for (const e of state.entries) {
    if (e.customerId !== cid) continue;
    count++;
    if (e.type === "sale") sales += num(e.amount); else paid += num(e.amount);
    if (!last || e.date > last) last = e.date;
  }
  return { sales: round2(sales), paid: round2(paid), balance: round2(sales - paid), count, last };
}
function globalTotals() {
  const today = todayISO();
  let sales = 0, paid = 0, tSales = 0, tPay = 0, debt = 0;
  for (const e of state.entries) {
    const a = num(e.amount);
    if (e.type === "sale") { sales += a; if (e.date === today) tSales += a; } else { paid += a; if (e.date === today) tPay += a; }
  }
  for (const c of state.customers) { const b = totalsFor(c.id).balance; if (b > 0) debt += b; }
  return { sales: round2(sales), paid: round2(paid), todaySales: round2(tSales), todayPay: round2(tPay), debt: round2(debt), customers: state.customers.length };
}
function last7() {
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push({ iso: todayISO(d), d, sales: 0, paid: 0 }); }
  const map = Object.fromEntries(days.map((x) => [x.iso, x]));
  for (const e of state.entries) { const x = map[e.date]; if (!x) continue; if (e.type === "sale") x.sales += num(e.amount); else x.paid += num(e.amount); }
  return days;
}
const customerById = (id) => state.customers.find((c) => c.id === id);
const initials = (name) => { const w = String(name || "?").replace(/\(.*?\)/g, "").trim().split(/\s+/); return (w[0] || "?").charAt(0) + (w[1] ? w[1].charAt(0) : ""); };
function removeSamplesIfAny(silent) {
  const had = state.customers.some((c) => c.sample);
  if (!had) return false;
  const ids = new Set(state.customers.filter((c) => c.sample).map((c) => c.id));
  state.customers = state.customers.filter((c) => !c.sample);
  state.entries = state.entries.filter((e) => !ids.has(e.customerId) && !e.sample);
  save();
  if (!silent) toast(t("samplesRemoved"), "info");
  return true;
}

/* ---------- UI primitives ---------- */
function toast(msg, kind = "ok") {
  const root = $("#toast-root");
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `${ic(kind === "ok" ? "check" : kind === "err" ? "x" : "info")}<span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 2600);
}
let sheetOpen = null;
function openSheet(html, onMount) {
  closeSheet(true);
  const root = $("#sheet-root");
  root.innerHTML = `<div class="backdrop" data-close></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  const sheet = $(".sheet", root);
  $(".backdrop", root).addEventListener("click", () => closeSheet());
  $$("[data-close]", sheet).forEach((b) => b.addEventListener("click", () => closeSheet()));
  sheetOpen = sheet;
  document.body.style.overflow = "hidden";
  onMount && onMount(sheet);
  const first = $("input:not([type=hidden]),textarea", sheet);
  if (first && window.innerWidth > 700) setTimeout(() => first.focus(), 300);
  return sheet;
}
function closeSheet(instant) {
  const root = $("#sheet-root");
  if (!root.firstChild) return;
  document.body.style.overflow = "";
  sheetOpen = null;
  if (instant || reduceMotion()) { root.innerHTML = ""; return; }
  $$(".sheet,.backdrop", root).forEach((e) => e.classList.add("closing"));
  setTimeout(() => { root.innerHTML = ""; }, 260);
}
function confirmBox(text, yes, onYes, danger = true) {
  openSheet(`<h2>${esc(text)}</h2><div class="btn-row" style="margin-top:18px"><button class="btn btn-ghost" data-close>${t("cancel")}</button><button class="btn ${danger ? "btn-debt" : "btn-primary"}" id="cf-yes">${esc(yes)}</button></div>`,
    (s) => $("#cf-yes", s).addEventListener("click", () => { closeSheet(); onYes(); }));
}
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".btn,.qbtn,.fab");
  if (!b || reduceMotion()) return;
  const r = b.getBoundingClientRect();
  const s = Math.max(r.width, r.height);
  const sp = document.createElement("span");
  sp.className = "ripple";
  sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  b.appendChild(sp);
  setTimeout(() => sp.remove(), 620);
});
function countUp(root = document) {
  $$("[data-count]", root).forEach((el) => {
    const target = parseFloat(el.dataset.count) || 0;
    if (reduceMotion() || target === 0) { el.textContent = fmt(target); return; }
    const dur = 1100, t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(target);
    };
    requestAnimationFrame(step);
  });
}
const countMoney = (n, cls = "") => `<span class="num ${cls}" data-count="${Math.abs(round2(n))}">0</span> <small>${t("afn")}</small>`;
function reveal(root = document) {
  const els = $$(".reveal", root);
  if (reduceMotion() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.08 });
  els.forEach((e, i) => { e.style.transitionDelay = `${Math.min(i, 6) * 60}ms`; io.observe(e); });
}
const ownerName = () => (isPs() ? S().ownerName : S().ownerNameEn) || S().ownerName || "ATAL";
const avatar = (cls = "") => `<div class="avatar ${cls}">${S().photo ? `<img src="${esc(S().photo)}" alt="${esc(ownerName())}" />` : `<span>${esc(S().ownerNameEn ? initials(S().ownerNameEn).toUpperCase() : "IA")}</span>`}</div>`;
function greeting() { const h = new Date().getHours(); return h < 11 ? t("morning") : h < 16 ? t("noon") : h < 20 ? t("evening") : t("night"); }

/* ---------- language / theme ---------- */
function applyLook() {
  const root = document.documentElement;
  root.lang = S().lang;
  root.dir = isPs() ? "rtl" : "ltr";
  root.dataset.theme = S().theme;
  root.dataset.mode = S().mode;
  const brand = getComputedStyle(root).getPropertyValue("--brand").trim() || "#0f9d6b";
  const m = $("meta[name=theme-color]"); if (m) m.setAttribute("content", S().mode === "dark" ? "#07111f" : brand);
  document.title = `${S().shopName || "ATAL KHATA"} — ${isPs() ? "ډیجیټل کهاته" : "Digital Khata"}`;
}
const THEMES = [
  { id: "atal", c: "#00d9ff" }, { id: "emerald", c: "#0f9d6b" }, { id: "ocean", c: "#1f6feb" }, { id: "violet", c: "#7c4dff" },
  { id: "rose", c: "#e0457b" }, { id: "amber", c: "#e8890c" }, { id: "teal", c: "#0e9aa7" },
];

/* ---------- router ---------- */
const routes = () => ({ "": renderDashboard, customers: renderCustomers, customer: renderCustomer, report: renderReport, settings: renderSettings });
function currentRoute() { const h = location.hash.replace(/^#\/?/, ""); const [name, id] = h.split("/"); return { name: routes()[name] ? name : "", id: id ? decodeURIComponent(id) : "" }; }
const go = (path) => { location.hash = "#/" + path; };
let clockTimer = 0;
function render(animate = true) {
  cancelAnimationFrame(clockTimer);
  const r = currentRoute();
  if (r.name === "customer" && !customerById(r.id)) { go("customers"); return; }
  renderTopbar(r);
  renderNav(r);
  let fabRoot = $("#fab-root");
  if (!fabRoot) { fabRoot = document.createElement("div"); fabRoot.id = "fab-root"; document.body.appendChild(fabRoot); }
  fabRoot.innerHTML = "";
  const view = $("#view");
  view.className = "view route-" + (r.name || "home");
  routes()[r.name](view, r.id);
  if (animate && !reduceMotion()) { void view.offsetWidth; view.classList.add("view-enter"); }
  countUp(view);
  reveal(view);
}
function renderTopbar(r) {
  const titles = { "": S().shopName || "ATAL KHATA", customers: t("customers"), customer: t("statement"), report: t("report"), settings: t("settings") };
  const sub = { "": t("appName") === "ATAL KHATA" ? "Digital Khata" : t("appName"), customers: `${state.customers.length} ${t("customer")}`, customer: "", report: t("summary"), settings: "ATAL KHATA" };
  const back = r.name === "customer";
  $("#topbar").innerHTML = `
    ${back ? `<button class="icon-btn" id="tb-back" aria-label="back">${ic("back")}</button>` : `<button class="icon-btn" style="padding:0;overflow:hidden;border-radius:50%" id="tb-av" aria-label="${esc(t("profile"))}">${avatar()}</button>`}
    <div class="titles"><b class="ell">${esc(titles[r.name])}</b><small class="ell">${esc(sub[r.name])}</small></div>
    <button class="icon-btn" id="tb-lang" aria-label="language" style="font:800 12px Manrope,sans-serif">${isPs() ? "EN" : "پښتو"}</button>
    <button class="icon-btn" id="tb-mode" aria-label="dark mode">${ic(S().mode === "dark" ? "sun" : "moon")}</button>`;
  if (back) { $("#tb-back").onclick = () => (history.length > 1 ? history.back() : go("customers")); $("#tb-back svg").style.transform = isPs() ? "scaleX(-1)" : ""; }
  else $("#tb-av").onclick = () => go("settings");
  $("#tb-lang").onclick = () => { S().lang = isPs() ? "en" : "ps"; save(); applyLook(); render(); };
  $("#tb-mode").onclick = () => { S().mode = S().mode === "dark" ? "light" : "dark"; save(); applyLook(); render(false); };
}
let navPos = null;
function renderNav(r) {
  const items = [["", "home", t("dashboard")], ["customers", "users", t("customers")], ["report", "chart", t("report")], ["settings", "settings", t("settings")]];
  const active = r.name === "customer" ? "customers" : r.name;
  const idx = items.findIndex((i) => i[0] === active);
  const nav = $("#bottomnav");
  nav.innerHTML = `<div class="inner"><div class="side-brand"><span class="logo">${ic("book")}</span><span><b>${esc(S().shopName || "ATAL KHATA")}</b><small>${isPs() ? "ډیجیټل کهاته" : "Digital Khata"}</small></span></div><span class="pill"></span>${items.map(([p, i, l]) => `<a href="#/${p}" class="${p === active ? "on" : ""}">${ic(i)}<span class="ell">${esc(l)}</span></a>`).join("")}</div>`;
  const inner = $(".inner", nav), pill = $(".pill", nav);
  const put = (p) => { pill.style.width = p.w + "px"; pill.style.left = p.l + "px"; pill.style.height = p.h + "px"; pill.style.top = p.t + "px"; };
  if (navPos) { pill.style.transition = "none"; put(navPos); }
  const place = () => {
    const a = $$("a", inner)[idx]; if (!a) return;
    pill.style.transition = "";
    navPos = { w: a.offsetWidth, l: a.offsetLeft, h: a.offsetHeight, t: a.offsetTop };
    put(navPos);
  };
  requestAnimationFrame(() => requestAnimationFrame(place));
}

