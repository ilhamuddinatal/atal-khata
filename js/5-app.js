/* ATAL KHATA — 5/5: WhatsApp, print, report, backup, PIN + fingerprint lock, settings, PWA, start. */
"use strict";
/* ---------- WhatsApp & print ---------- */
function waNumber(phone) {
  let d = String(phone || "").replace(/[^\d]/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "93" + d.slice(1);
  else if (d.length === 9) d = "93" + d;
  return d;
}
function statementText(c) {
  const tt = totalsFor(c.id);
  const txs = sortTx(state.entries.filter((e) => e.customerId === c.id)).reverse().slice(-15);
  const shop = S().shopName || "ATAL KHATA";
  const lines = txs.map((e) => e.type === "sale"
    ? `• ${fullShortDate(e.date)} — ${e.item} (${fmt(e.price)} × ${e.qty}) = ${fmt(e.amount)} افغانۍ`
    : `• ${fullShortDate(e.date)} — رسید: ${fmt(e.amount)} افغانۍ`);
  return [
    `السلام علیکم محترم ${c.name.replace(/\s*\(نمونه\)/, "")}،`,
    `د *${shop}* له خوا ستاسو د کهاتې حساب:`,
    "",
    ...lines,
    "",
    `🧾 ټول پور: ${fmt(tt.sales)} افغانۍ`,
    `✅ ورکړل شوي: ${fmt(tt.paid)} افغانۍ`,
    tt.balance > 0 ? `🔴 پاتې پور: *${fmt(tt.balance)} افغانۍ*` : tt.balance < 0 ? `🟢 اضافه ورکړل شوي: ${fmt(tt.balance)} افغانۍ` : "🟢 ستاسو حساب تصفیه دی. مننه!",
    "",
    `نیټه: ${fullShortDate(todayISO())}`,
    tt.balance > 0 ? "مهرباني وکړئ په مناسب وخت یې ورکړئ. مننه 🌹" : "مننه 🌹",
  ].join("\n");
}
function sendWhatsApp(c) {
  const n = waNumber(c.phone);
  if (!n) { toast(t("noPhone"), "info"); return; }
  window.open(`https://wa.me/${n}?text=${encodeURIComponent(statementText(c))}`, "_blank", "noopener");
}
function printHTML(html) {
  const root = $("#print-root");
  root.innerHTML = html;
  root.setAttribute("dir", isPs() ? "rtl" : "ltr");
  setTimeout(() => window.print(), 60);
}
function printStatement(c) {
  const tt = totalsFor(c.id);
  const txs = sortTx(state.entries.filter((e) => e.customerId === c.id)).reverse();
  printHTML(`<h1>${esc(S().shopName || "ATAL KHATA")} — ${esc(t("statement"))}</h1>
    <p><b>${esc(c.name)}</b> · ${esc(c.phone || "")} · ${esc(c.address || "")}<br>${esc(t("date"))}: ${fullShortDate(todayISO())}</p>
    <table><thead><tr><th>${esc(t("date"))}</th><th>${esc(t("item"))}</th><th>${esc(t("unitPrice"))}</th><th>${esc(t("qty"))}</th><th>${esc(t("saleT"))}</th><th>${esc(t("payment"))}</th><th>${esc(t("note"))}</th></tr></thead><tbody>
    ${txs.map((e) => `<tr><td>${fullShortDate(e.date)}</td><td>${esc(e.type === "sale" ? e.item : t("payment"))}</td><td>${e.type === "sale" ? fmt(e.price) : ""}</td><td>${e.type === "sale" ? esc(e.qty) : ""}</td><td>${e.type === "sale" ? fmt(e.amount) : ""}</td><td>${e.type === "payment" ? fmt(e.amount) : ""}</td><td>${esc(e.note || "")}</td></tr>`).join("")}
    </tbody></table>
    <p style="margin-top:14px">${esc(t("total"))}: <b>${moneyTxt(tt.sales)}</b> · ${esc(t("paid"))}: <b>${moneyTxt(tt.paid)}</b> · ${esc(t("remaining"))}: <b>${moneyTxt(tt.balance)}</b></p>
    <p style="font-size:11px;color:#666">ATAL KHATA — ${esc(t("builtBy"))}</p>`);
}

/* ---------- report ---------- */
function renderReport(view) {
  const since = ui.period === "all" ? "" : (() => { const d = new Date(); d.setDate(d.getDate() - (parseInt(ui.period, 10) - 1)); return todayISO(d); })();
  const inP = state.entries.filter((e) => !since || e.date >= since);
  let sales = 0, paid = 0; inP.forEach((e) => (e.type === "sale" ? (sales += num(e.amount)) : (paid += num(e.amount))));
  const g = globalTotals();
  const per = state.customers.map((c) => {
    let s = 0, p = 0; inP.forEach((e) => { if (e.customerId === c.id) { if (e.type === "sale") s += num(e.amount); else p += num(e.amount); } });
    return { c, s, p, b: totalsFor(c.id).balance };
  }).sort((a, b) => b.b - a.b);
  const rate = sales > 0 ? Math.min(100, Math.round((paid / sales) * 100)) : 0;
  view.innerHTML = `
    <div class="seg">${[["7", t("d7")], ["30", t("d30")], ["all", t("allTime")]].map(([k, l]) => `<button data-p="${k}" class="${ui.period === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>
    <div class="stats">
      <div class="stat reveal"><div class="k">${esc(t("sales"))}</div><div class="v c-debt">${countMoney(sales)}</div></div>
      <div class="stat reveal"><div class="k">${esc(t("payments"))}</div><div class="v c-paid">${countMoney(paid)}</div></div>
      <div class="stat reveal"><div class="k">${esc(t("totalDebt"))}</div><div class="v c-debt">${countMoney(g.debt)}</div></div>
      <div class="stat reveal"><div class="k">${esc(t("txCount"))}</div><div class="v"><span class="num" data-count="${inP.length}">0</span></div></div>
    </div>
    <div class="card reveal"><h3>${esc(isPs() ? "د پیسو د راټولو کچه" : "Collection rate")}<span class="num" style="color:var(--brand)">${rate}%</span></h3>
      <div style="height:12px;border-radius:99px;background:var(--debt-soft);overflow:hidden"><div id="rate-bar" style="height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--paid),var(--brand));transition:width 1.2s var(--ease)"></div></div></div>
    <div class="card reveal"><h3>${esc(t("last7"))}</h3>${chartSVG(last7())}</div>
    <div class="card reveal"><h3>${esc(t("perCustomer"))}</h3>
      ${per.length ? `<div class="tablewrap"><table class="rtable"><thead><tr><th>${esc(t("customer"))}</th><th style="text-align:end">${esc(t("saleT"))}</th><th style="text-align:end">${esc(t("payment"))}</th><th style="text-align:end">${esc(t("balance"))}</th></tr></thead><tbody>
      ${per.map(({ c, s, p, b }) => `<tr data-go="customer/${esc(c.id)}" style="cursor:pointer"><td class="nm"><div class="ell" style="font-weight:700">${esc(c.name)}</div></td><td class="n num c-debt">${fmt(s)}</td><td class="n num c-paid">${fmt(p)}</td><td class="n num ${b > 0 ? "c-debt" : "c-paid"}" style="font-weight:800">${b < 0 ? "-" : ""}${fmt(b)}</td></tr>`).join("")}
      </tbody></table></div>` : `<div class="empty">${esc(t("noCustomers"))}</div>`}</div>
    <div class="btn-row reveal">
      <button class="btn btn-ghost" id="r-csv">${ic("file")}<span class="ell">${esc(t("exportCsv"))}</span></button>
      <button class="btn btn-ghost" id="r-print">${ic("printer")}<span class="ell">${esc(t("printReport"))}</span></button>
    </div>`;
  $$("[data-p]", view).forEach((b) => b.onclick = () => { ui.period = b.dataset.p; render(false); });
  bindGo(view);
  setTimeout(() => { const rb = $("#rate-bar"); if (rb) rb.style.width = rate + "%"; }, 120);
  $("#r-csv").onclick = exportCSV;
  $("#r-print").onclick = () => printHTML(`<h1>${esc(S().shopName || "ATAL KHATA")} — ${esc(t("report"))}</h1><p>${esc(t("period"))}: ${esc(ui.period === "all" ? t("allTime") : ui.period === "7" ? t("d7") : t("d30"))} · ${fullShortDate(todayISO())}</p>
    <p>${esc(t("sales"))}: <b>${moneyTxt(sales)}</b> · ${esc(t("payments"))}: <b>${moneyTxt(paid)}</b> · ${esc(t("totalDebt"))}: <b>${moneyTxt(g.debt)}</b></p>
    <table><thead><tr><th>${esc(t("customer"))}</th><th>${esc(t("phone"))}</th><th>${esc(t("saleT"))}</th><th>${esc(t("payment"))}</th><th>${esc(t("balance"))}</th></tr></thead><tbody>${per.map(({ c, s, p, b }) => `<tr><td>${esc(c.name)}</td><td>${esc(c.phone || "")}</td><td>${fmt(s)}</td><td>${fmt(p)}</td><td>${b < 0 ? "-" : ""}${fmt(b)}</td></tr>`).join("")}</tbody></table>`);
}

/* ---------- backup ---------- */
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function exportJSON() {
  const data = { app: "ATAL KHATA", v: 1, exportedAt: new Date().toISOString(), customers: state.customers, entries: state.entries, settings: { ...S(), pinHash: "", pinSalt: "", fpId: "" } };
  download(`atal-khata-backup-${todayISO()}.json`, JSON.stringify(data, null, 2), "application/json");
  toast(t("saved"));
}
function exportCSV() {
  const q = (v) => `"${String(v ?? "").replace(/"/g, "\"\"")}"`;
  const head = ["date", "weekday", "customer", "phone", "type", "item", "unit_price", "quantity", "amount_afn", "note"];
  const rows = sortTx(state.entries).reverse().map((e) => { const c = customerById(e.customerId) || {}; return [e.date, EN_DAYS[parseISO(e.date).getDay()], c.name, c.phone, e.type, e.item || "", e.price || "", e.qty || "", e.amount, e.note || ""].map(q).join(","); });
  download(`atal-khata-${todayISO()}.csv`, "\uFEFF" + [head.join(","), ...rows].join("\r\n"), "text/csv;charset=utf-8");
}
function importJSON(file) {
  const r = new FileReader();
  r.onload = () => {
    let d; try { d = JSON.parse(r.result); } catch { d = null; }
    if (!d || !Array.isArray(d.customers) || !Array.isArray(d.entries)) { toast(t("importBad"), "err"); return; }
    confirmBox(t("confirmImport"), t("yesImport"), () => {
      const keep = { pinHash: S().pinHash, pinSalt: S().pinSalt, fpId: S().fpId };
      state.customers = d.customers.filter((c) => c && c.id && c.name).map((c) => ({ id: String(c.id), name: String(c.name), phone: String(c.phone || ""), address: String(c.address || ""), createdAt: c.createdAt || todayISO(), sample: !!c.sample }));
      const ids = new Set(state.customers.map((c) => c.id));
      state.entries = d.entries.filter((e) => e && e.id && ids.has(String(e.customerId)) && (e.type === "sale" || e.type === "payment")).map((e) => ({ id: String(e.id), customerId: String(e.customerId), type: e.type, item: String(e.item || ""), price: num(e.price), qty: num(e.qty) || 1, amount: round2(num(e.amount)), date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : todayISO(), note: String(e.note || ""), createdAt: num(e.createdAt) || Date.now(), sample: !!e.sample }));
      if (d.settings && typeof d.settings === "object") { const st = d.settings; ["shopName", "ownerName", "ownerNameEn", "photo", "lang", "theme", "mode"].forEach((k) => { if (typeof st[k] === "string") S()[k] = st[k]; }); }
      Object.assign(S(), keep);
      save(); applyLook(); toast(t("importOk")); render();
    }, false);
  };
  r.readAsText(file);
}

/* ---------- security: PIN (hashed) + fingerprint (WebAuthn) ---------- */
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function hashPin(pin, salt) {
  const data = new TextEncoder().encode(`${salt}:${pin}:atal-khata`);
  if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest("SHA-256", data); return b64(h); }
  let h = 2166136261; for (const x of data) { h ^= x; h = Math.imul(h, 16777619); } return "f" + (h >>> 0).toString(16);
}
const fpSupported = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
async function fpRegister() {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: "ATAL KHATA" },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "owner@atal-khata", displayName: S().ownerNameEn || "ATAL KHATA owner" },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
    timeout: 60000, attestation: "none",
  } });
  if (!cred) throw new Error("no credential");
  return b64(cred.rawId);
}
async function fpVerify() {
  const a = await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    allowCredentials: [{ type: "public-key", id: unb64(S().fpId) }],
    userVerification: "required", timeout: 60000,
  } });
  return !!a;
}
let locked = false;
function lockApp() {
  if (!S().pinHash) return;
  locked = true; closeSheet(true);
  const el = $("#lock");
  el.classList.remove("hidden");
  pinPad(el, { title: t("locked"), hint: t("unlockHint"), fp: !!S().fpId && fpSupported(), onDone: async (pin, fail) => {
    if ((await hashPin(pin, S().pinSalt)) === S().pinHash) unlock(); else fail(t("wrongPin"));
  } });
  if (S().fpId && fpSupported()) setTimeout(() => tryFp(), 450);
}
async function tryFp() { try { if (await fpVerify()) unlock(); } catch { /* user cancelled */ } }
function unlock() { locked = false; const el = $("#lock"); el.classList.add("hidden"); el.innerHTML = ""; lastActive = Date.now(); }
function pinPad(root, { title, hint, fp, onDone, onCancel }) {
  let val = "";
  root.innerHTML = `${avatar()}<h2>${esc(title)}</h2><p id="pp-hint">${esc(hint)}</p><div class="dots" id="pp-dots">${"<i></i>".repeat(4)}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join("")}
      ${fp ? `<button data-fp aria-label="fingerprint">${ic("finger")}</button>` : onCancel ? `<button class="ghost" data-cancel aria-label="cancel">${ic("x")}</button>` : "<span></span>"}
      <button data-k="0">0</button><button class="ghost" data-back aria-label="delete">${ic("del")}</button></div>`;
  const dots = $("#pp-dots", root);
  const paint = () => $$("i", dots).forEach((d, i) => d.classList.toggle("f", i < val.length));
  const fail = (msg) => { $("#pp-hint", root).textContent = msg; dots.classList.remove("shake"); void dots.offsetWidth; dots.classList.add("shake"); if (navigator.vibrate) navigator.vibrate(120); val = ""; setTimeout(paint, 300); };
  const press = (k) => { if (val.length >= 4) return; val += k; paint(); if (val.length === 4) { const v = val; setTimeout(() => onDone(v, fail), 140); } };
  $$("[data-k]", root).forEach((b) => b.onclick = () => press(b.dataset.k));
  $("[data-back]", root).onclick = () => { val = val.slice(0, -1); paint(); };
  const fb = $("[data-fp]", root); if (fb) fb.onclick = tryFp;
  const cb = $("[data-cancel]", root); if (cb) cb.onclick = onCancel;
  root.onkeydown = null;
  const kh = (e) => { if (!document.body.contains(dots)) { document.removeEventListener("keydown", kh); return; } if (/^\d$/.test(e.key)) press(e.key); if (e.key === "Backspace") { val = val.slice(0, -1); paint(); } };
  document.addEventListener("keydown", kh);
}
function setupPin() {
  const el = $("#lock");
  el.classList.remove("hidden");
  let first = "";
  const cancel = () => { el.classList.add("hidden"); el.innerHTML = ""; };
  const step1 = () => pinPad(el, { title: t("pinLock"), hint: t("setPin"), onCancel: cancel, onDone: (p) => { first = p; step2(); } });
  const step2 = () => pinPad(el, { title: t("pinLock"), hint: t("confirmPin"), onCancel: cancel, onDone: async (p, fail) => {
    if (p !== first) { fail(t("pinMismatch")); setTimeout(step1, 900); return; }
    const salt = b64(crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(16)) : new TextEncoder().encode(uid()));
    S().pinSalt = salt; S().pinHash = await hashPin(p, salt); save(); cancel(); toast(t("pinSet")); render(false);
  } });
  step1();
}
function verifyPinThen(fn) {
  const el = $("#lock"); el.classList.remove("hidden");
  const cancel = () => { el.classList.add("hidden"); el.innerHTML = ""; };
  pinPad(el, { title: t("security"), hint: t("enterPin"), onCancel: cancel, onDone: async (p, fail) => {
    if ((await hashPin(p, S().pinSalt)) === S().pinHash) { cancel(); fn(); } else fail(t("wrongPin"));
  } });
}
let lastActive = Date.now(), hiddenAt = 0;
["pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => window.addEventListener(ev, () => { lastActive = Date.now(); }, { passive: true }));
setInterval(() => { if (!locked && S().pinHash && S().autoLockMin > 0 && Date.now() - lastActive > S().autoLockMin * 60000) lockApp(); }, 5000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (!locked && S().pinHash && hiddenAt && Date.now() - hiddenAt > Math.max(15000, S().autoLockMin * 60000)) lockApp();
});

/* ---------- settings ---------- */
function resizePhoto(file, cb) {
  const r = new FileReader();
  r.onload = () => { const img = new Image(); img.onload = () => {
    const s = 320, cv = document.createElement("canvas"); cv.width = cv.height = s;
    const k = Math.max(s / img.width, s / img.height), w = img.width * k, h = img.height * k;
    const ctx = cv.getContext("2d"); ctx.drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
    cb(cv.toDataURL("image/jpeg", 0.86));
  }; img.src = r.result; };
  r.readAsDataURL(file);
}
function renderSettings(view) {
  const st = S();
  const fpOk = fpSupported();
  view.innerHTML = `
    <div class="card profile-card reveal">${avatar()}<b>${esc(ownerName())}</b><small>${esc(st.shopName)}</small>
      <div class="btn-row" style="margin-top:14px;width:100%;max-width:360px"><label class="btn btn-primary" style="cursor:pointer">${ic("camera")}<span class="ell">${esc(t("changePhoto"))}</span><input type="file" accept="image/*" id="s-photo" hidden /></label>
      <button class="btn btn-ghost" id="s-rmphoto" ${st.photo ? "" : "disabled style=\"opacity:.5\""}>${ic("trash")}<span class="ell">${esc(t("removePhoto"))}</span></button></div></div>
    <div class="card reveal"><h3>${esc(t("profile"))}</h3>
      <div class="field"><label for="s-shop">${esc(t("shopName"))}</label><input id="s-shop" maxlength="40" value="${esc(st.shopName)}" /></div>
      <div class="grid2"><div class="field"><label for="s-own">${esc(t("ownerName"))} (پښتو)</label><input id="s-own" maxlength="40" value="${esc(st.ownerName)}" /></div>
      <div class="field"><label for="s-own-en">${esc(t("ownerName"))} (English)</label><input id="s-own-en" dir="ltr" maxlength="40" value="${esc(st.ownerNameEn)}" /></div></div>
      <button class="btn btn-primary block" id="s-save">${ic("check")}${esc(t("save"))}</button></div>
    <div class="card reveal"><h3>${esc(t("appearance"))}</h3>
      <div class="set-row"><span class="si">${ic("palette")}</span><div class="mid"><b>${esc(t("themeColor"))}</b><div class="swatches">${THEMES.map((th) => `<button class="swatch ${st.theme === th.id ? "on" : ""}" data-theme="${th.id}" style="background:${th.c}" aria-label="${th.id}"></button>`).join("")}</div></div></div>
      <button class="set-row" id="s-dark"><span class="si">${ic("moon")}</span><div class="mid"><b>${esc(t("darkMode"))}</b></div><span class="toggle ${st.mode === "dark" ? "on" : ""}"></span></button>
      <div class="set-row"><span class="si">${ic("globe")}</span><div class="mid"><b>${esc(t("language"))}</b></div>
        <div class="seg" style="margin:0"><button data-lang="ps" class="${st.lang === "ps" ? "on" : ""}">پښتو</button><button data-lang="en" class="${st.lang === "en" ? "on" : ""}">English</button></div></div></div>
    <div class="card reveal"><h3>${esc(t("security"))}</h3>
      <button class="set-row" id="s-pin"><span class="si">${ic("lock")}</span><div class="mid"><b>${esc(t("pinLock"))}</b><small>${esc(st.pinHash ? t("pinOn") : t("pinOff"))}</small></div><span class="toggle ${st.pinHash ? "on" : ""}"></span></button>
      <button class="set-row" id="s-fp" ${fpOk ? "" : "disabled style=\"opacity:.55\""}><span class="si">${ic("finger")}</span><div class="mid"><b>${esc(t("fingerprint"))}</b><small>${esc(fpOk ? (st.fpId ? t("on") : t("off")) : t("fpNA"))}</small></div><span class="toggle ${st.fpId ? "on" : ""}"></span></button>
      <div class="set-row"><span class="si">${ic("clock")}</span><div class="mid"><b>${esc(t("autoLock"))}</b></div>
        <select id="s-auto" style="padding:8px 10px;border-radius:12px;border:1.5px solid var(--line);background:var(--card-2)">${[1, 2, 5, 10, 30].map((m) => `<option value="${m}" ${st.autoLockMin === m ? "selected" : ""}>${m} ${esc(t("minutes"))}</option>`).join("")}</select></div>
      ${st.pinHash ? `<button class="btn btn-ghost block" id="s-locknow" style="margin-top:10px">${ic("lock")}${esc(t("lockNow"))}</button>` : ""}</div>
    <div class="card reveal"><h3>${esc(t("backup"))}</h3>
      <button class="set-row" id="s-exp"><span class="si">${ic("download")}</span><div class="mid"><b>${esc(t("exportJson"))}</b></div></button>
      <label class="set-row" style="cursor:pointer"><span class="si">${ic("upload")}</span><div class="mid"><b>${esc(t("importJson"))}</b></div><input type="file" accept="application/json,.json" id="s-imp" hidden /></label>
      <button class="set-row" id="s-csv"><span class="si">${ic("file")}</span><div class="mid"><b>${esc(t("exportCsv"))}</b></div></button>
      ${state.customers.some((c) => c.sample) ? `<button class="set-row" id="s-rmsample"><span class="si">${ic("broom")}</span><div class="mid"><b>${esc(t("removeSamples"))}</b></div></button>` : ""}
      <button class="set-row" id="s-reset"><span class="si bg-debt">${ic("trash")}</span><div class="mid"><b class="c-debt">${esc(t("dangerReset"))}</b></div></button></div>
    <div class="card reveal"><h3>${esc(t("about"))}</h3><p style="margin:0;color:var(--muted);font-size:13.5px">${esc(t("aboutText"))}</p>
      <p style="margin:10px 0 0;font-size:13px;font-weight:700">${esc(t("builtBy"))} · <span style="font-family:Manrope,sans-serif;letter-spacing:.1em">ATAL</span></p></div>`;
  $("#s-photo").onchange = (e) => { const f = e.target.files[0]; if (f) resizePhoto(f, (d) => { st.photo = d; save(); toast(t("saved")); render(false); }); };
  $("#s-rmphoto").onclick = () => { if (!st.photo) return; st.photo = ""; save(); render(false); };
  $("#s-save").onclick = () => { st.shopName = $("#s-shop").value.trim() || "ATAL KHATA"; st.ownerName = $("#s-own").value.trim(); st.ownerNameEn = $("#s-own-en").value.trim(); save(); applyLook(); toast(t("saved")); render(false); };
  $$("[data-theme]", view).forEach((b) => b.onclick = () => { st.theme = b.dataset.theme; save(); applyLook(); $$(".swatch", view).forEach((x) => x.classList.toggle("on", x === b)); });
  $("#s-dark").onclick = () => { st.mode = st.mode === "dark" ? "light" : "dark"; save(); applyLook(); render(false); };
  $$("[data-lang]", view).forEach((b) => b.onclick = () => { st.lang = b.dataset.lang; save(); applyLook(); render(); });
  $("#s-pin").onclick = () => { if (st.pinHash) verifyPinThen(() => { st.pinHash = ""; st.pinSalt = ""; st.fpId = ""; save(); toast(t("pinRemoved")); render(false); }); else setupPin(); };
  $("#s-fp").onclick = async () => {
    if (!fpOk) return;
    if (st.fpId) { st.fpId = ""; save(); render(false); return; }
    if (!st.pinHash) { toast(t("fpNeedPin"), "info"); return; }
    try { st.fpId = await fpRegister(); save(); toast(t("fpSet")); render(false); } catch { toast(t("fpFail"), "err"); }
  };
  $("#s-auto").onchange = (e) => { st.autoLockMin = parseInt(e.target.value, 10) || 2; save(); };
  const ln = $("#s-locknow"); if (ln) ln.onclick = lockApp;
  $("#s-exp").onclick = exportJSON;
  $("#s-imp").onchange = (e) => { const f = e.target.files[0]; if (f) importJSON(f); e.target.value = ""; };
  $("#s-csv").onclick = exportCSV;
  const rs = $("#s-rmsample"); if (rs) rs.onclick = () => { removeSamplesIfAny(); render(false); };
  $("#s-reset").onclick = () => confirmBox(t("confirmReset"), t("yesDelete"), () => { state.customers = []; state.entries = []; save(); toast(t("deleted")); go(""); });
}

/* ---------- PWA: service worker + install banner ---------- */
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); deferredPrompt = e;
  if (Date.now() - (S().installDismissed || 0) < 3 * 864e5) return;
  const root = $("#install-root");
  root.innerHTML = `<div class="install"><img src="icons/icon.svg" alt="" /><div class="mid"><b>${esc(t("install"))}</b><small>${esc(t("installText"))}</small></div>
    <button class="btn btn-ghost" id="in-no">${esc(t("later"))}</button><button class="btn btn-primary" id="in-yes">${esc(t("install"))}</button></div>`;
  $("#in-no").onclick = () => { S().installDismissed = Date.now(); save(); root.innerHTML = ""; };
  $("#in-yes").onclick = async () => { root.innerHTML = ""; deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch {} deferredPrompt = null; };
});
window.addEventListener("appinstalled", () => { $("#install-root").innerHTML = ""; });
window.addEventListener("offline", () => toast(t("offline"), "info"));

/* ---------- start ---------- */
function start() {
  load();
  applyLook();
  window.addEventListener("hashchange", () => { closeSheet(true); render(); window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" }); });
  window.addEventListener("scroll", () => $("#topbar").classList.toggle("scrolled", window.scrollY > 6), { passive: true });
  window.addEventListener("resize", () => renderNav(currentRoute()));
  render();
  if (S().pinHash) lockApp();
  setTimeout(() => $("#splash").classList.add("out"), reduceMotion() ? 0 : 650);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
