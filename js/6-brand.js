/* ATAL KHATA — 6/6: brand effects (pointer spotlight) and safe keeping of data from the earlier ATAL KHATA app. */
"use strict";
/* pointer spotlight on cards */
document.addEventListener("pointermove", (e) => {
  const el = e.target.closest && e.target.closest(".card,.stat");
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
  el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
}, { passive: true });

/* data saved by the earlier app on this address is never deleted; the owner can download it from Settings */
function legacyData() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k === KEY || k.startsWith("atal-khata-v1")) continue;
      out[k] = localStorage.getItem(k);
    }
  } catch { /* storage not available */ }
  return out;
}
const LEGACY_TXT = {
  ps: { title: "د زاړه اپ معلومات", body: "په دې وسیله کې د مخکیني ATAL KHATA اپ معلومات پیدا شول. هغه نه دي ړنګ شوي او همداسې خوندي پاتې دي. د خوندیتوب لپاره یې فایل ښکته کړئ.", btn: "زاړه معلومات ښکته کړئ", toast: "د زاړه اپ معلومات خوندي دي. په تنظیماتو کې یې ښکته کولی شئ." },
  en: { title: "Data from the earlier app", body: "Data saved by the earlier ATAL KHATA app was found on this device. It has not been deleted and stays as it was. Download it as a file to keep it safe.", btn: "Download earlier data", toast: "Data from the earlier app is kept. You can download it in Settings." },
};
const lt = (k) => (LEGACY_TXT[S().lang] || LEGACY_TXT.ps)[k];
const baseRenderSettings = renderSettings;
renderSettings = function (view) {
  baseRenderSettings(view);
  const data = legacyData();
  if (!Object.keys(data).length) return;
  const card = document.createElement("div");
  card.className = "card legacy reveal in";
  card.innerHTML = `<h3>${esc(lt("title"))}</h3><p>${esc(lt("body"))}</p><button class="btn btn-primary block" id="s-legacy">${ic("download")}${esc(lt("btn"))}</button>`;
  view.prepend(card);
  $("#s-legacy", card).onclick = () => download(`atal-khata-earlier-app-data-${todayISO()}.json`, JSON.stringify({ app: "ATAL KHATA (earlier app)", exportedAt: new Date().toISOString(), localStorage: data }, null, 2), "application/json");
};
if (Object.keys(legacyData()).length && !S().legacyNoticed) {
  S().legacyNoticed = 1; save();
  setTimeout(() => toast(lt("toast"), "info"), 1400);
}
/* inside the ATAL KHATA Android app: save backups to the phone and print through Android */
if (window.AtalAndroid) {
  download = function (name, text, type) { window.AtalAndroid.saveText(name, text, type || "application/octet-stream"); };
  window.print = function () { window.AtalAndroid.print(); };
  document.documentElement.classList.add("in-app");
}
if (currentRoute().name === "settings") render(false);
