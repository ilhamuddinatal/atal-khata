/* ATAL KHATA — 4/5: dashboard, customers, customer khata, item and payment forms. */
"use strict";
/* ---------- dashboard ---------- */
function clockSVG() {
  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, major = i % 5 === 0;
    const r1 = major ? 80 : 84, r2 = 89;
    ticks += `<line class="tick ${major ? "major" : ""}" x1="${100 + r1 * Math.sin(a)}" y1="${100 - r1 * Math.cos(a)}" x2="${100 + r2 * Math.sin(a)}" y2="${100 - r2 * Math.cos(a)}"/>`;
  }
  let nums = "";
  for (let h = 1; h <= 12; h++) { const a = (h * 30 * Math.PI) / 180; nums += `<text class="numeral" x="${100 + 66 * Math.sin(a)}" y="${100 - 66 * Math.cos(a)}">${h}</text>`; }
  return `<svg class="analog" viewBox="0 0 200 200" role="img" aria-label="clock">
    <circle class="ring" cx="100" cy="100" r="98"/><circle class="face" cx="100" cy="100" r="93"/>${ticks}${nums}
    <text x="100" y="138" text-anchor="middle" style="font:800 9px Manrope,sans-serif;letter-spacing:.2em;fill:var(--brand-2)">ATAL</text>
    <line id="hh" class="hand h" x1="100" y1="112" x2="100" y2="55"/>
    <line id="mh" class="hand m" x1="100" y1="116" x2="100" y2="34"/>
    <line id="sh" class="hand s" x1="100" y1="122" x2="100" y2="26"/>
    <circle class="cap" cx="100" cy="100" r="6"/></svg>`;
}
function startClock() {
  const hh = $("#hh"), mh = $("#mh"), sh = $("#sh"), dg = $("#digital"), db = $("#datebar");
  if (!hh) return;
  let lastSec = -1, lastDay = "";
  const tick = () => {
    if (!document.body.contains(hh)) return;
    const n = new Date();
    const ms = n.getMilliseconds(), s = n.getSeconds() + (reduceMotion() ? 0 : ms / 1000), m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60;
    hh.setAttribute("transform", `rotate(${h * 30} 100 100)`);
    mh.setAttribute("transform", `rotate(${m * 6} 100 100)`);
    sh.setAttribute("transform", `rotate(${s * 6} 100 100)`);
    if (n.getSeconds() !== lastSec) {
      lastSec = n.getSeconds();
      const H = n.getHours(), h12 = H % 12 || 12;
      const ampm = isPs() ? (H < 12 ? "غ.م" : "غ.و") : (H < 12 ? "AM" : "PM");
      dg.innerHTML = `<span>${pad(h12)}</span><span class="colon">:</span><span>${pad(n.getMinutes())}</span><span class="sec">:${pad(n.getSeconds())}</span><span class="ampm">${ampm}</span>`;
      const key = todayISO(n) + S().lang;
      if (key !== lastDay) { lastDay = key; const ld = longDate(n); db.innerHTML = `${esc(ld.main)}${ld.sub ? `<small>${esc(ld.sub)}</small>` : ""}`; }
    }
    clockTimer = requestAnimationFrame(tick);
  };
  tick();
}
function chartSVG(days) {
  const W = 340, H = 170, padL = 6, padB = 26, top = 10;
  const max = Math.max(1, ...days.map((d) => Math.max(d.sales, d.paid)));
  const slot = (W - padL * 2) / days.length, bw = Math.min(14, slot / 3.2);
  const y = (v) => H - padB - ((H - padB - top) * v) / max;
  let g = "";
  for (let i = 0; i <= 3; i++) { const yy = top + ((H - padB - top) * i) / 3; g += `<line class="grid" x1="0" x2="${W}" y1="${yy}" y2="${yy}"/>`; }
  const order = isPs() ? [...days].reverse() : days;
  const bars = order.map((d, i) => {
    const cx = padL + slot * i + slot / 2;
    const hs = H - padB - y(d.sales), hp = H - padB - y(d.paid);
    const isToday = d.iso === todayISO();
    const lbl = isPs() ? PS_DAYS_SHORT[d.d.getDay()] : EN_DAYS[d.d.getDay()].slice(0, 3);
    return `<g><title>${esc(dayName(d.d))}: ${moneyTxt(d.sales)} / ${moneyTxt(d.paid)}</title>
      <rect class="bar" style="animation-delay:${i * 70}ms" x="${cx - bw - 1.5}" y="${y(d.sales)}" width="${bw}" height="${Math.max(hs, d.sales ? 2 : 0)}" rx="4" fill="var(--debt)"/>
      <rect class="bar" style="animation-delay:${i * 70 + 40}ms" x="${cx + 1.5}" y="${y(d.paid)}" width="${bw}" height="${Math.max(hp, d.paid ? 2 : 0)}" rx="4" fill="var(--paid)"/>
      <text class="axis" x="${cx}" y="${H - 8}" style="${isToday ? "fill:var(--brand);font-weight:800" : ""}">${esc(lbl)}</text></g>`;
  }).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t("last7"))}">${g}${bars}</svg>
    <div class="legend"><span><i style="background:var(--debt)"></i>${esc(t("sales"))}</span><span><i style="background:var(--paid)"></i>${esc(t("payments"))}</span></div>`;
}
const amountCell = (n, cls = "", sign = "") => `<b class="${cls}">${sign}<span class="num">${fmt(n)}</span></b><small>${t("afn")}</small>`;
const sortTx = (arr) => [...arr].sort((a, b) => (a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : a.date < b.date ? 1 : -1));
function txRow(e, showCustomer = true) {
  const c = customerById(e.customerId);
  const sale = e.type === "sale";
  const title = sale ? `${e.item || t("saleT")}${e.qty && num(e.qty) !== 1 ? ` × ${e.qty}` : ""}` : t("payment");
  return `<button class="row" data-go="customer/${esc(e.customerId)}">
    <div class="tx-ic ${sale ? "bg-debt" : "bg-paid"}">${ic(sale ? "cart" : "cash")}</div>
    <div class="mid"><b class="ell">${esc(showCustomer && c ? c.name : title)}</b><small class="ell">${esc(showCustomer ? title + " · " : "")}${esc(shortDate(e.date))}</small></div>
    <div class="end">${amountCell(e.amount, sale ? "c-debt" : "c-paid", sale ? "+" : "−")}</div></button>`;
}
function renderDashboard(view) {
  const g = globalTotals();
  const debtors = state.customers.map((c) => ({ c, b: totalsFor(c.id).balance })).filter((x) => x.b > 0).sort((a, b) => b.b - a.b).slice(0, 5);
  const recent = sortTx(state.entries).slice(0, 6);
  const hasSample = state.customers.some((c) => c.sample);
  view.innerHTML = `
  <section class="hero">
    <div class="hero-top">${avatar()}<div class="who"><div class="greet">${esc(greeting())} 👋</div><div class="name ell">${esc(ownerName())}</div><span class="shop ell">${ic("store").replace("<svg", "<svg style=\"width:13px;height:13px\"")}${esc(S().shopName || "ATAL KHATA")}</span></div></div>
    <div class="clock-wrap">${clockSVG()}<div class="digital" id="digital"></div><div class="datebar" id="datebar"></div></div>
    <div class="debt-box"><div class="lbl">${esc(t("totalDebt"))}${isPs() ? "" : " (پور)"}</div><div class="big">${countMoney(g.debt)}</div><span class="chip-debt">${esc(t("debtNote"))}</span></div>
  </section>
  <div class="quick reveal">
    <button class="qbtn" id="q-new"><span class="qi">${ic("userPlus")}</span><span class="ell">${esc(t("newCustomer"))}</span></button>
    <button class="qbtn" data-go="customers"><span class="qi">${ic("users")}</span><span class="ell">${esc(t("allCustomers"))}</span></button>
    <button class="qbtn" data-go="report"><span class="qi">${ic("chart")}</span><span class="ell">${esc(t("viewReport"))}</span></button>
  </div>
  ${hasSample ? `<div class="card reveal" style="display:flex;gap:10px;align-items:center;padding:12px 14px"><span class="badge sample">${esc(t("sample"))}</span><small style="flex:1;min-width:0;color:var(--muted)">${isPs() ? "دا نمونه پیرودونکي دي. کله چې لومړی رښتیا پیرودونکی ورزیات کړئ، دا به پخپله لرې شي." : "These are sample customers. They are removed automatically when you add your first real customer."}</small></div>` : ""}
  <div class="stats">
    <div class="stat reveal"><span class="dot bg-debt">${ic("arrowUp")}</span><div class="k">${esc(t("totalSales"))}</div><div class="v c-debt">${countMoney(g.sales)}</div></div>
    <div class="stat reveal"><span class="dot bg-paid">${ic("arrowDown")}</span><div class="k">${esc(t("received"))}</div><div class="v c-paid">${countMoney(g.paid)}</div></div>
    <div class="stat reveal"><span class="dot bg-debt">${ic("cart")}</span><div class="k">${esc(t("todaySales"))}</div><div class="v c-debt">${countMoney(g.todaySales)}</div></div>
    <div class="stat reveal"><span class="dot bg-paid">${ic("cash")}</span><div class="k">${esc(t("todayPay"))}</div><div class="v c-paid">${countMoney(g.todayPay)}</div></div>
  </div>
  <div class="stats" style="grid-template-columns:1fr">
    <div class="stat reveal" style="display:flex;align-items:center;gap:12px"><span class="dot bg-brand" style="position:static">${ic("users")}</span><div style="flex:1;min-width:0"><div class="k">${esc(t("customerCount"))}</div><div class="v"><span class="num" data-count="${g.customers}">0</span></div></div></div>
  </div>
  <div class="dash-grid">
    <div class="card reveal"><h3>${esc(t("last7"))}</h3>${chartSVG(last7())}</div>
    <div class="card reveal">
      <h3>${esc(t("topDebtors"))}<a class="link" href="#/customers">${esc(t("seeAll"))}</a></h3>
      <div class="list">${debtors.length ? debtors.map(({ c, b }) => `<button class="row" data-go="customer/${esc(c.id)}"><div class="cust-av">${esc(initials(c.name))}</div><div class="mid"><b class="ell">${esc(c.name)}</b><small class="ell num" style="text-align:start">${esc(c.phone || "")}</small></div><div class="end">${amountCell(b, "c-debt")}</div></button>`).join("") : `<div class="empty">${esc(t("noDebtors"))}</div>`}</div>
      <div class="sub-h" style="margin-top:16px">${esc(t("recent"))}</div>
      <div class="list">${recent.length ? recent.map((e) => txRow(e)).join("") : `<div class="empty">${esc(t("noTx"))}</div>`}</div>
    </div>
  </div>`;
  $("#q-new").onclick = () => customerForm();
  bindGo(view);
  startClock();
}
function bindGo(root) { $$("[data-go]", root).forEach((el) => el.addEventListener("click", (ev) => { ev.preventDefault(); go(el.dataset.go); })); }

/* ---------- customers ---------- */
const ui = { q: "", filter: "all", sort: "debt", period: "30" };
function renderCustomers(view) {
  view.innerHTML = `
    <div class="searchbar">${ic("search")}<input id="c-q" type="search" placeholder="${esc(t("searchPh"))}" value="${esc(ui.q)}" autocomplete="off" /></div>
    <div class="seg" id="c-filter">${[["all", t("all")], ["owing", t("owing")], ["settled", t("settledF")]].map(([k, l]) => `<button data-f="${k}" class="${ui.filter === k ? "on" : ""}">${esc(l)}</button>`).join("")}
      <span style="width:1px;background:var(--line);margin:4px 2px;flex:none"></span>
      ${[["debt", t("byDebt")], ["name", t("byName")], ["recent", t("byRecent")]].map(([k, l]) => `<button data-s="${k}" class="${ui.sort === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>
    <div class="card" style="padding:6px 12px"><div class="list" id="c-list"></div></div>
    <button class="fab" id="c-add" aria-label="${esc(t("newCustomer"))}">${ic("userPlus")}</button>`;
  const list = $("#c-list");
  const draw = () => {
    const q = ui.q.trim().toLowerCase();
    let rows = state.customers.map((c) => ({ c, tt: totalsFor(c.id) }));
    if (q) rows = rows.filter(({ c }) => (c.name || "").toLowerCase().includes(q) || (c.phone || "").replace(/\s/g, "").includes(q.replace(/\s/g, "")) || (c.address || "").toLowerCase().includes(q));
    if (ui.filter === "owing") rows = rows.filter((r) => r.tt.balance > 0);
    if (ui.filter === "settled") rows = rows.filter((r) => r.tt.balance <= 0);
    rows.sort(ui.sort === "name" ? (a, b) => a.c.name.localeCompare(b.c.name) : ui.sort === "recent" ? (a, b) => String(b.c.createdAt).localeCompare(String(a.c.createdAt)) : (a, b) => b.tt.balance - a.tt.balance);
    list.innerHTML = rows.length ? rows.map(({ c, tt }, i) => `
      <button class="row" data-go="customer/${esc(c.id)}" style="animation:viewIn .4s var(--ease) both;animation-delay:${Math.min(i, 10) * 35}ms">
        <div class="cust-av">${esc(initials(c.name))}</div>
        <div class="mid"><b class="ell">${esc(c.name)} ${c.sample ? `<span class="badge sample">${esc(t("sample"))}</span>` : ""}</b><small class="ell"><span class="num">${esc(c.phone || "—")}</span>${c.address ? " · " + esc(c.address) : ""}</small></div>
        <div class="end">${tt.balance > 0 ? amountCell(tt.balance, "c-debt") : tt.balance < 0 ? `${amountCell(tt.balance, "c-paid")}` : `<span class="badge settled">${ic("check").replace("<svg", "<svg style=\"width:12px;height:12px\"")}${esc(t("settled"))}</span>`}</div>
      </button>`).join("") : `<div class="empty">${ic("users")}${esc(state.customers.length ? "—" : t("noCustomers"))}</div>`;
    bindGo(list);
  };
  draw();
  $("#c-q").addEventListener("input", (e) => { ui.q = e.target.value; draw(); });
  $$("#c-filter [data-f]").forEach((b) => b.onclick = () => { ui.filter = b.dataset.f; $$("#c-filter [data-f]").forEach((x) => x.classList.toggle("on", x === b)); draw(); });
  $$("#c-filter [data-s]").forEach((b) => b.onclick = () => { ui.sort = b.dataset.s; $$("#c-filter [data-s]").forEach((x) => x.classList.toggle("on", x === b)); draw(); });
  const fab = $("#c-add");
  fab.onclick = () => customerForm();
  $("#fab-root").appendChild(fab);
}

function customerForm(existing) {
  const c = existing || { name: "", phone: "", address: "" };
  openSheet(`<h2>${esc(existing ? t("editCustomer") : t("newCustomer"))}</h2>
    <form id="cf" novalidate>
      <div class="field"><label for="cf-name">${esc(t("name"))} *</label><input id="cf-name" maxlength="60" value="${esc(c.name)}" autocomplete="off" required /></div>
      <div class="field"><label for="cf-phone">${esc(t("phone"))}</label><input id="cf-phone" type="tel" inputmode="tel" dir="ltr" maxlength="20" placeholder="07XX XXX XXX" value="${esc(c.phone)}" /></div>
      <div class="field"><label for="cf-addr">${esc(t("address"))}</label><input id="cf-addr" maxlength="120" value="${esc(c.address)}" /></div>
      <div class="err" id="cf-err"></div>
      <div class="btn-row"><button type="button" class="btn btn-ghost" data-close>${esc(t("cancel"))}</button><button class="btn btn-primary" type="submit">${ic("check")}${esc(t("save"))}</button></div>
    </form>`, (s) => {
    $("#cf", s).addEventListener("submit", (ev) => {
      ev.preventDefault();
      const name = $("#cf-name", s).value.trim();
      if (!name) { $("#cf-err", s).textContent = t("needName"); $("#cf-name", s).focus(); return; }
      const phone = $("#cf-phone", s).value.trim(), address = $("#cf-addr", s).value.trim();
      if (existing) {
        Object.assign(existing, { name, phone, address });
        if (existing.sample) { existing.sample = false; existing.name = name.replace(/\s*\((نمونه|Sample)\)\s*/g, " ").trim() || name; }
        save(); closeSheet(); toast(t("saved")); render(false);
      } else {
        removeSamplesIfAny();
        const nc = { id: uid(), name, phone, address, createdAt: todayISO() + "T" + Date.now() };
        state.customers.push(nc); save(); closeSheet(); toast(t("saved")); go("customer/" + nc.id);
      }
    });
  });
}

/* ---------- customer khata ---------- */
function renderCustomer(view, id) {
  const c = customerById(id);
  const tt = totalsFor(id);
  const txs = sortTx(state.entries.filter((e) => e.customerId === id));
  let lastDate = "";
  const rows = txs.map((e) => {
    const sep = e.date !== lastDate ? `<div class="day-sep">${esc(shortDate(e.date))}</div>` : "";
    lastDate = e.date;
    const sale = e.type === "sale";
    return `${sep}<div class="tx">
      <div class="tx-ic ${sale ? "bg-debt" : "bg-paid"}">${ic(sale ? "cart" : "cash")}</div>
      <div class="mid"><b>${esc(sale ? e.item : t("payment"))}</b>
        ${sale ? `<small><span class="num">${fmt(e.price)}</span> × <span class="num">${esc(e.qty)}</span></small>` : ""}
        ${e.note ? `<div class="note">${esc(e.note)}</div>` : ""}</div>
      <div class="amt"><b class="${sale ? "c-debt" : "c-paid"}">${sale ? "+" : "−"}<span class="num">${fmt(e.amount)}</span></b>
        <div class="acts"><button data-edit="${esc(e.id)}" aria-label="${esc(t("edit"))}">${ic("edit")}</button><button data-del="${esc(e.id)}" aria-label="${esc(t("delete"))}">${ic("trash")}</button></div></div>
    </div>`;
  }).join("");
  view.innerHTML = `
    <div class="card reveal">
      <div class="c-head"><div class="cust-av">${esc(initials(c.name))}</div>
        <div class="info"><b>${esc(c.name)} ${c.sample ? `<span class="badge sample">${esc(t("sample"))}</span>` : ""} ${tt.balance <= 0 && tt.count ? `<span class="badge settled">${esc(t("settled"))}</span>` : ""}</b>
          ${c.phone ? `<small>${ic("phone").replace("<svg", "<svg style=\"width:13px;height:13px;vertical-align:-2px\"")} <span class="num">${esc(c.phone)}</span></small>` : ""}
          ${c.address ? `<small>${ic("pin").replace("<svg", "<svg style=\"width:13px;height:13px;vertical-align:-2px\"")} ${esc(c.address)}</small>` : ""}</div>
        <button class="icon-btn" id="cu-edit" aria-label="${esc(t("edit"))}">${ic("edit")}</button></div>
      <div class="balance">
        <div><span>${esc(t("total"))}</span><b class="c-debt"><span class="num" data-count="${tt.sales}">0</span></b></div>
        <div><span>${esc(t("paid"))}</span><b class="c-paid"><span class="num" data-count="${tt.paid}">0</span></b></div>
        <div style="background:${tt.balance > 0 ? "var(--debt-soft)" : "var(--paid-soft)"}"><span>${esc(tt.balance < 0 ? t("credit") : t("remaining"))}</span><b class="${tt.balance > 0 ? "c-debt" : "c-paid"}"><span class="num" data-count="${Math.abs(tt.balance)}">0</span></b></div>
      </div>
    </div>
    <div class="btn-row reveal" style="margin-bottom:10px">
      <button class="btn btn-debt" id="cu-sale">${ic("cart")}<span class="ell">${esc(t("saleBtn"))}</span></button>
      <button class="btn btn-paid" id="cu-pay">${ic("cash")}<span class="ell">${esc(t("payBtn"))}</span></button>
    </div>
    <div class="btn-row btn-row3 reveal" style="margin-bottom:14px">
      <button class="btn btn-wa" id="cu-wa">${ic("wa")}<span class="ell">${isPs() ? "واټساپ" : "WhatsApp"}</span></button>
      <a class="btn btn-ghost" id="cu-call" ${c.phone ? `href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}"` : ""}>${ic("phone")}<span class="ell">${esc(t("call"))}</span></a>
      <button class="btn btn-ghost" id="cu-print">${ic("printer")}<span class="ell">${esc(t("print"))}</span></button>
    </div>
    <div class="card reveal"><h3>${esc(t("history"))} <small style="color:var(--muted);font-weight:700" class="num">${txs.length}</small></h3>
      ${rows || `<div class="empty">${ic("book")}${esc(t("noTx"))}</div>`}</div>
    <button class="btn btn-danger block reveal" id="cu-del">${ic("trash")}${esc(t("delete"))} — ${esc(c.name)}</button>`;
  $("#cu-edit").onclick = () => customerForm(c);
  $("#cu-sale").onclick = () => entryForm(c.id, "sale");
  $("#cu-pay").onclick = () => entryForm(c.id, "payment");
  $("#cu-wa").onclick = () => sendWhatsApp(c);
  $("#cu-call").onclick = (e) => { if (!c.phone) { e.preventDefault(); toast(t("noPhone"), "info"); } };
  $("#cu-print").onclick = () => printStatement(c);
  $("#cu-del").onclick = () => confirmBox(t("confirmDelCustomer"), t("yesDelete"), () => {
    state.customers = state.customers.filter((x) => x.id !== c.id);
    state.entries = state.entries.filter((e) => e.customerId !== c.id);
    save(); toast(t("deleted")); go("customers");
  });
  $$("[data-edit]", view).forEach((b) => b.onclick = () => { const e = state.entries.find((x) => x.id === b.dataset.edit); if (e) entryForm(c.id, e.type, e); });
  $$("[data-del]", view).forEach((b) => b.onclick = () => confirmBox(t("confirmDelTx"), t("yesDelete"), () => {
    state.entries = state.entries.filter((x) => x.id !== b.dataset.del); save(); toast(t("deleted")); render(false);
  }));
}

function entryForm(cid, type, existing) {
  const sale = type === "sale";
  const e = existing || { item: "", price: "", qty: 1, amount: "", date: todayISO(), note: "" };
  const c = customerById(cid);
  openSheet(`<h2>${esc(existing ? (sale ? t("editSale") : t("editPayment")) : (sale ? t("addSale") : t("addPayment")))}<small style="display:block;font-size:13px;color:var(--muted);font-weight:600">${esc(c ? c.name : "")}</small></h2>
    <form id="ef" novalidate>
      ${sale ? `<div class="field"><label for="ef-item">${esc(t("item"))} *</label><input id="ef-item" maxlength="80" value="${esc(e.item)}" autocomplete="off" list="ef-items" /><datalist id="ef-items">${[...new Set(state.entries.filter((x) => x.type === "sale").map((x) => x.item))].slice(0, 30).map((i) => `<option value="${esc(i)}">`).join("")}</datalist></div>
      <div class="grid2"><div class="field"><label for="ef-price">${esc(t("unitPrice"))} *</label><input id="ef-price" type="number" inputmode="decimal" min="0" step="any" dir="ltr" value="${esc(e.price)}" /></div>
      <div class="field"><label for="ef-qty">${esc(t("qty"))}</label><input id="ef-qty" type="number" inputmode="decimal" min="0" step="any" dir="ltr" value="${esc(e.qty)}" /></div></div>`
      : `<div class="field"><label for="ef-amount">${esc(t("amount"))} *</label><input id="ef-amount" type="number" inputmode="decimal" min="0" step="any" dir="ltr" value="${esc(e.amount)}" />
         <div class="hint">${esc(t("remaining"))}: ${moneyTxt(totalsFor(cid).balance)}</div></div>`}
      <div class="field"><label for="ef-date">${esc(t("date"))}</label><input id="ef-date" type="date" dir="ltr" value="${esc(e.date)}" /><div class="hint" id="ef-day"></div></div>
      <div class="field"><label for="ef-note">${esc(t("note"))}</label><textarea id="ef-note" maxlength="200">${esc(e.note)}</textarea></div>
      <div class="total-preview ${sale ? "" : "pay"}"><span>${esc(t("total"))}</span><b class="${sale ? "c-debt" : "c-paid"}" id="ef-total">0</b></div>
      <div class="err" id="ef-err"></div>
      <div class="btn-row"><button type="button" class="btn btn-ghost" data-close>${esc(t("cancel"))}</button><button class="btn ${sale ? "btn-debt" : "btn-paid"}" type="submit">${ic("check")}${esc(t("save"))}</button></div>
    </form>`, (s) => {
    const totalOf = () => (sale ? round2(num($("#ef-price", s).value) * (($("#ef-qty", s).value === "" ? 1 : num($("#ef-qty", s).value)))) : round2(num($("#ef-amount", s).value)));
    const upd = () => {
      $("#ef-total", s).textContent = moneyTxt(totalOf());
      const dv = $("#ef-date", s).value; $("#ef-day", s).textContent = dv ? dayName(parseISO(dv)) : "";
    };
    $$("input", s).forEach((i) => i.addEventListener("input", upd)); upd();
    $("#ef", s).addEventListener("submit", (ev) => {
      ev.preventDefault();
      const amount = totalOf();
      const date = $("#ef-date", s).value || todayISO();
      const note = $("#ef-note", s).value.trim();
      if (sale) {
        const item = $("#ef-item", s).value.trim();
        const price = num($("#ef-price", s).value), qty = $("#ef-qty", s).value === "" ? 1 : num($("#ef-qty", s).value);
        if (!item || !(price > 0) || !(qty > 0)) { $("#ef-err", s).textContent = t("needItem"); return; }
        upsert({ type: "sale", item, price, qty, amount, date, note });
      } else {
        if (!(amount > 0)) { $("#ef-err", s).textContent = t("needAmount"); return; }
        upsert({ type: "payment", amount, date, note });
      }
    });
    function upsert(data) {
      if (existing) { Object.assign(existing, data); existing.sample = false; }
      else state.entries.push({ id: uid(), customerId: cid, createdAt: Date.now(), ...data });
      save(); closeSheet(); toast(t("saved"));
      const bal = totalsFor(cid).balance;
      if (data.type === "payment" && bal <= 0) setTimeout(() => toast(`${t("settled")} ✓`), 400);
      render(false);
    }
  });
}

