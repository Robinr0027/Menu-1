/* Amelora — the chocolate wheel: one big chocolate on top of a turning wooden wheel,
   floating nuts around it, details on the left, and "Add to order" drops it into the order box. */
(function () {
  "use strict";
  const { PRODUCTS, FLAVOURS, flavourSVG, CONFIG, inr, orderMessage, waUrl } = window.AMELORA;
  const A = window.AMELORA;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const CART_KEY = "amelora-cart-v3-" + CONFIG.key;

  const listEl = $("allList");
  const stage = $("stage"), disc = $("disc"), slotsEl = $("slots"), garnish = $("garnish"), dotsEl = $("index");
  const tray = $("tray"), linesEl = $("lines"), noteEl = $("note"), swapEl = $("swap");
  const C = { no: $("cNo"), of: $("cOf"), tag: $("cTag"), name: $("cName"), line: $("cLine"), desc: $("cDesc"), tops: $("cTops"), price: $("cPrice"), add: $("cAdd") };

  const n = PRODUCTS.length, step = 360 / n;
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const mod = (a, m) => ((a % m) + m) % m;
  const desktop = () => matchMedia("(min-width: 900px)").matches;
  let angle = 0, vel = 0, target = 0, front = -1, settled = false;
  let dragging = false, moved = 0, lastX = 0, lastT = 0, dragVel = 0;

  /* ================= cart ================= */
  const cart = new Map(); // id -> {qty, on, note (typed flavour), li}
  try {
    const s = JSON.parse(localStorage.getItem(CART_KEY) || "null");
    if (s) {
      (s.items || []).forEach((it) => { if (byId(it.id) && it.qty > 0) cart.set(it.id, { qty: it.qty, on: it.on !== false, note: it.note || "" }); });
      noteEl.value = s.note || "";
    }
  } catch (e) { /* ignore */ }
  function save() {
    try { localStorage.setItem(CART_KEY, JSON.stringify({ note: noteEl.value, items: [...cart].map(([id, c]) => ({ id, qty: c.qty, on: c.on, note: c.note })) })); }
    catch (e) { /* private mode */ }
  }

  /* ================= flavours (shown for information; the customer types theirs) ================= */
  const swatch = (f) => f.photo ? `<img src="${f.photo}" alt="">` : flavourSVG(f);
  $("cFlList").textContent = FLAVOURS.map((f) => f.name).join(", ");
  const chip = (f) => `<li title="${f.note}"><span class="fl-sw">${swatch(f)}</span>${f.full}</li>`;
  $("flMain").innerHTML = FLAVOURS.filter((f) => f.main).map(chip).join("");
  $("flRec").innerHTML = FLAVOURS.filter((f) => f.rec).map(chip).join("");
  const flCards = $("flCards");
  if (flCards) flCards.innerHTML = FLAVOURS.map((f) =>
    `<li class="${f.main ? "rec" : "extra"}" style="--fl:${f.base};--fl2:${f.deep}">${f.main ? '<em class="fl-badge">★ Recommended</em>' : ""}<span class="fl-sw big">${swatch(f)}</span><strong class="serif">${f.full}</strong><span>${f.note}</span></li>`).join("");

  /* ================= the wheel ================= */
  PRODUCTS.forEach((p, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "w-item";
    b.tabIndex = -1;
    b.style.setProperty("--t", i * step + "deg");
    b.setAttribute("aria-label", p.name);
    b.innerHTML = `<span class="w-shadow"></span><img src="${p.img}" alt="" draggable="false">`;
    b.addEventListener("click", () => {
      if (moved > 6) return;
      if (i === front) add(p.id); else turnTo(i);
    });
    slotsEl.appendChild(b);

    const li = document.createElement("li");
    li.innerHTML = `<button type="button" aria-label="${p.name}"><span class="in"></span></button>`;
    li.firstChild.addEventListener("click", () => turnTo(i));
    dotsEl.appendChild(li);

    const row = document.createElement("li");
    row.innerHTML = `<button type="button" class="hl-pick"><img src="${p.img}" alt=""><span class="hl-name">${p.name}</span><span class="hl-price">${inr(p.price)}</span><span class="hl-in" title="In your order">✓</span></button><button type="button" class="hl-add" aria-label="Add ${p.name} to your order"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-plus"/></svg></button>`;
    row.querySelector(".hl-pick").addEventListener("click", () => turnTo(i));
    row.querySelector(".hl-add").addEventListener("click", () => { turnTo(i); add(p.id, row.querySelector("img")); });
    listEl.appendChild(row);
  });
  C.of.textContent = String(n).padStart(2, "0");

  /* size everything from the stage: a wheel much bigger than the stage, its top arc showing */
  let S = 300;
  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const D = desktop() ? Math.max(w * 1.45, h * 1.5) : w * 1.75;
    S = Math.min(desktop() ? w * 0.6 : w * 0.66, h * 0.62);
    const top = h * 0.07;
    const ring = D / 2 - top - S * 0.56;          // distance from the wheel centre to the top chocolate
    disc.style.width = disc.style.height = D + "px";
    disc.style.left = (w - D) / 2 + "px";
    disc.style.top = top - S * 0.04 + "px";
    stage.style.setProperty("--S", S + "px");
    stage.style.setProperty("--ring", ring + "px");
    stage.style.setProperty("--cy", top - S * 0.04 + D / 2 - ring + "px");   // centre of the top chocolate
  }
  layout();
  addEventListener("resize", layout);

  /* ================= floating nuts around the chocolate on top ================= */
  const NUTS = { almond: [0, 3, 6, 7], pistachio: [1, 2, 4, 5], cranberry: [8, 9, 11], cashew: [10, 12], gold: [13, 14, 15] };
  const SPOTS = [[-0.66, -0.18, 0.2], [0.64, -0.3, 0.17], [-0.58, 0.36, 0.16], [0.66, 0.3, 0.19], [-0.3, -0.62, 0.13], [0.3, -0.6, 0.15], [0.02, 0.66, 0.12], [-0.8, 0.08, 0.11]];
  function dressGarnish(p, seed) {
    let s = seed + 7;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    garnish.innerHTML = SPOTS.map(([x, y, size], k) => {
      const kind = p.nuts[k % p.nuts.length], list = NUTS[kind], file = list[Math.floor(r() * list.length)];
      return `<img class="nut" src="assets/nuts/n${file}.png" alt="" style="--x:${x};--y:${y};--s:${size};--r:${Math.round(r() * 360)}deg;--d:${(k * 0.05).toFixed(2)}s;--f:${(3 + r() * 2.5).toFixed(1)}s;--z:${(0.5 + r()).toFixed(2)}">`;
    }).join("");
    garnish.classList.remove("in"); void garnish.offsetWidth; garnish.classList.add("in");
  }
  // nuts drift with the pointer for depth
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    stage.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });

  /* ================= motion ================= */
  function nearest(k) { const base = -k * step; return base + Math.round((angle - base) / 360) * 360; }
  function turnTo(k) { target = nearest(mod(k, n)); }
  function turnBy(dir) {
    const cur = mod(Math.round(-target / step), n);
    target = nearest(cur + dir);
    if (dir > 0 && target > angle) target -= 360;
    if (dir < 0 && target < angle) target += 360;
  }
  function tick() {
    if (!dragging) {
      if (reduced) { angle = target; vel = 0; }
      else { vel += (target - angle) * 0.06; vel *= 0.76; angle += vel; }
    }
    disc.style.setProperty("--a", angle.toFixed(2) + "deg");
    const idx = mod(Math.round(-angle / step), n);
    if (idx !== front) setFront(idx);
    const now = !dragging && Math.abs(target - angle) < 0.6 && Math.abs(vel) < 0.2;
    if (now !== settled) { settled = now; stage.classList.toggle("settled", now); }
    requestAnimationFrame(tick);
  }

  function setFront(idx) {
    front = idx;
    const p = PRODUCTS[idx];
    slotsEl.querySelectorAll(".w-item").forEach((b, i) => {
      b.classList.toggle("front", i === idx);
      b.tabIndex = i === idx ? 0 : -1;
      b.setAttribute("aria-label", i === idx ? `Add ${PRODUCTS[i].name} to your order` : `Turn to ${PRODUCTS[i].name}`);
    });
    dotsEl.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === idx)));
    listEl.querySelectorAll(".hl-pick").forEach((b, i) => b.setAttribute("aria-current", String(i === idx)));
    swapEl.classList.remove("swap"); void swapEl.offsetWidth; swapEl.classList.add("swap");
    C.no.textContent = p.no;
    C.tag.hidden = !p.tag;
    C.tag.textContent = p.tag || "";
    C.name.textContent = p.name;
    C.line.textContent = p.line;
    C.desc.textContent = p.desc;
    C.tops.innerHTML = (p.tops || []).map((t) => `<li>${t}</li>`).join("");
    C.price.textContent = inr(p.price);
    C.price.nextElementSibling.textContent = A.perLabel(p);
    dressGarnish(p, idx * 97);
    syncAddBtn();
  }

  function syncAddBtn() {
    const p = PRODUCTS[front];
    if (!p) return;
    const c = cart.get(p.id);
    C.add.innerHTML = c
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-check"/></svg><span>In your order</span>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-plus"/></svg><span>Add to order</span>';
    C.add.classList.toggle("added", !!c);
    C.add.setAttribute("aria-label", c ? `${p.name} is in your order. Choose pieces in Your order.` : `Add ${p.name} to your order`);
  }

  /* ================= add: the chocolate flies off the wheel and drops into the order box ================= */
  // the gift box if it is on screen, otherwise the floating order bar (phones)
  function inView(el) { const r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight - 70; }
  function boxTarget() {
    const g = $("trayBox");
    if (desktop() || tray.classList.contains("open")) return g;
    return $("trayPeek");
  }
  /* the chocolate flies up to Santa in the header; he catches it and throws it into the gift box */
  function flight(el, from, to, opts) {
    return new Promise((res) => {
      const dx = to.x - from.x, dy = to.y - from.y;
      const anim = el.animate([
        { transform: `translate(0,0) scale(${opts.s0}) rotate(0)` },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - opts.arc}px) scale(${(opts.s0 + opts.s1) / 2}) rotate(${opts.spin / 2}deg)`, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${opts.s1}) rotate(${opts.spin}deg)`, opacity: opts.fade ? 0.2 : 1 },
      ], { duration: opts.ms, easing: "cubic-bezier(.4,.1,.35,1)", fill: "forwards" });
      anim.onfinish = res;
      setTimeout(res, opts.ms + 600);   // never get stuck if the animation is paused (background tab)
    });
  }
  const gift = $("trayBox");
  function giftOpen() { gift.classList.remove("pack"); gift.classList.add("open"); }
  function giftPack() {
    gift.classList.remove("open", "pack"); void gift.offsetWidth; gift.classList.add("pack");
    clearTimeout(giftPack.t); giftPack.t = setTimeout(() => gift.classList.remove("pack"), 1600);
  }
  async function flyToBox(p, srcEl, done) {
    const dest = boxTarget(), fun = window.AMELORA_FUN;
    if (dest === gift) giftOpen();
    if (reduced || !srcEl || !dest || !srcEl.animate) { done(); return; }
    const a = srcEl.getBoundingClientRect(), b0 = dest.getBoundingClientRect();
    // aim into the open box, a little below its rim
    const b = dest === gift ? { left: b0.left + b0.width * 0.25, top: b0.top + b0.height * 0.45, width: b0.width * 0.5, height: b0.height * 0.3 } : b0;
    const size = Math.max(60, Math.min(a.width, 260));
    const fly = document.createElement("img");
    fly.src = p.img; fly.alt = ""; fly.className = "fly-choc";
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    Object.assign(fly.style, { left: ax - size / 2 + "px", top: ay - size / 2 + "px", width: size + "px", height: size + "px" });
    document.body.appendChild(fly);
    const start = { x: 0, y: 0 }, rel = (pt) => ({ x: pt.x - ax, y: pt.y - ay });
    const box = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    const hand = fun && fun.hands ? fun.hands() : null;
    if (hand) {
      // 1) up to Santa's hand
      fun.ready();
      await flight(fly, start, rel(hand), { s0: a.width / size, s1: 60 / size, arc: 60, spin: -25, ms: 700 });
      fun.caught();
      await new Promise((r) => setTimeout(r, 260));
      // 2) Santa throws it into the box
      fly.getAnimations().forEach((x) => x.cancel());
      const h2 = fun.hands() || hand;
      Object.assign(fly.style, { left: h2.x - 30 + "px", top: h2.y - 30 + "px", width: "60px", height: "60px" });
      fun.throwIt();
      await flight(fly, { x: 0, y: 0 }, { x: box.x - h2.x, y: box.y - h2.y }, { s0: 1, s1: Math.max(0.4, Math.min(b.width, b.height) / 60), arc: 120, spin: 540, ms: 720, fade: true });
    } else {
      await flight(fly, start, rel(box), { s0: a.width / size, s1: 0.25, arc: 140, spin: 20, ms: 900, fade: true });
    }
    fly.remove();
    done();
  }
  function catchIt() {
    giftPack();
    if (!desktop()) { const pk = $("trayPeek"); pk.classList.remove("catch"); void pk.offsetWidth; pk.classList.add("catch"); }
    tray.classList.remove("bump"); void tray.offsetWidth; tray.classList.add("bump");
  }
  const flying = new Set();   // chocolates on their way to the box (stops double taps adding twice)
  function add(id, srcEl) {
    const c = cart.get(id), p = byId(id);
    if (flying.has(id)) return;
    if (c) {
      c.on = true;
      render(id);
      if (desktop()) {
        showLine(id);
        toast(`${p.name} is in your order. Choose pieces and type your flavour there.`);
      } else {
        // phones: never open the order by itself; only the red bag opens it
        const pk = $("trayPeek"); pk.classList.remove("catch"); void pk.offsetWidth; pk.classList.add("catch");
        toast(`${p.name} is already in your order · tap the bag to change pieces`);
      }
      return;
    }
    if (!srcEl) {
      const item = slotsEl.querySelector(".w-item.front");
      item.classList.remove("lift"); void item.offsetWidth; item.classList.add("lift");
      srcEl = item.querySelector("img");
    }
    flying.add(id);
    flyToBox(p, srcEl, () => {
      flying.delete(id);
      if (!cart.has(id)) cart.set(id, { qty: 1, on: true, note: "" });
      render(id);
      catchIt();
      if (window.AMELORA_FUN) window.AMELORA_FUN.deliver(p.name);
      toast(`✓ ${p.name} dropped into your order`);
    });
  }
  function showLine(id) {
    const c = cart.get(id);
    if (!c || !c.li) return;
    if (!desktop()) openSheet();
    setTimeout(() => c.li.scrollIntoView({ block: desktop() ? "nearest" : "center", behavior: "smooth" }), desktop() ? 0 : 420);
  }
  C.add.addEventListener("click", () => { if (front >= 0) add(PRODUCTS[front].id); });

  /* ================= order tray ================= */
  function render(flashId) {
    if (!desktop()) cart.forEach((c) => { c.on = true; });   // phones have no tick boxes: everything in the order is included
    linesEl.querySelectorAll(".tl").forEach((li) => { const c = cart.get(li.dataset.id); if (!c || (c.li && c.li !== li)) li.remove(); });
    cart.forEach((c, id) => {
      const p = byId(id);
      if (!c.li || !c.li.isConnected) {
        const li = document.createElement("li");
        li.className = "tl";
        li.dataset.id = id;
        li.innerHTML = `
          <label class="tick"><input type="checkbox" aria-label="Include ${p.name} in my order"><span></span></label>
          <img class="tl-img" src="${p.img}" alt="">
          <span class="tl-name"><small>N° ${p.no} · ${p.shape}</small>${p.name}</span>
          <span class="tl-amt"></span>
          <div class="tl-ctrl">
            <span class="pcs-label caps">${p.pcs > 1 ? "Pieces" : "Bars"} needed</span>
            <span class="qty"><button type="button" data-a="dec" aria-label="${p.pcs > 1 ? p.pcs + " fewer pieces" : "One less"} of ${p.name}">−</button><span class="pcs" aria-live="polite"></span><button type="button" data-a="inc" aria-label="${p.pcs > 1 ? p.pcs + " more pieces" : "One more"} of ${p.name}">+</button></span>
          </div>
          <label class="tl-custom"><span class="caps pcs-label">Flavour</span><input type="text" maxlength="80" placeholder="Type flavour, e.g. Pista + Dark" aria-label="Type the flavour you want for ${p.name}"></label>
          <div class="tl-foot"><span class="boxes"></span><button type="button" class="tl-rm" aria-label="Remove ${p.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-trash"/></svg>Remove</button></div>`;
        const box = li.querySelector(".tick input");
        box.checked = c.on;
        box.addEventListener("change", () => { c.on = box.checked; render(); });
        li.querySelector('[data-a="inc"]').addEventListener("click", () => { c.qty++; c.on = true; render(); });
        li.querySelector('[data-a="dec"]').addEventListener("click", () => { if (--c.qty <= 0) cart.delete(id); render(); });
        li.querySelector(".tl-rm").addEventListener("click", () => { cart.delete(id); render(); });
        const flIn = li.querySelector(".tl-custom input");
        flIn.value = c.note || "";
        flIn.addEventListener("input", () => { c.note = flIn.value; refreshLinks(); save(); });
        linesEl.appendChild(li);
        c.li = li;
      }
      c.li.querySelector(".tick input").checked = c.on;
      c.li.classList.toggle("off", !c.on);
      c.li.querySelector(".pcs").textContent = c.qty * p.pcs;
      c.li.querySelector(".boxes").textContent = `${c.qty} ${A.plural(p, c.qty)} × ${inr(p.price)}`;
      c.li.querySelector(".tl-amt").textContent = inr(p.price * c.qty);
      if (flashId === id) { c.li.classList.remove("hl"); void c.li.offsetWidth; c.li.classList.add("hl"); }
    });

    let total = 0, boxes = 0, pieces = 0;
    cart.forEach((c, id) => { if (c.on) { total += byId(id).price * c.qty; boxes += c.qty; pieces += c.qty * byId(id).pcs; } });
    $("trayEmpty").hidden = cart.size > 0;
    $("totals").hidden = cart.size === 0;
    $("total").textContent = inr(total);
    $("advance").textContent = inr(Math.ceil(total / 2));
    $("peekCount").textContent = pieces;
    $("peekTotal").textContent = inr(total);
    tray.classList.toggle("has-items", boxes > 0);

    const chosen = [...cart].filter(([, c]) => c.on).map(([id]) => byId(id));
    const k = chosen.length, unticked = cart.size - k;
    const sel = k ? `${k} chocolate${k > 1 ? "s" : ""} selected` : (cart.size ? "None ticked" : "Nothing selected yet");
    const badge = $("peekBadge");
    badge.textContent = k; badge.hidden = k === 0;
    $("trayPeek").setAttribute("aria-label", k ? `Your order: ${k} chocolate${k > 1 ? "s" : ""}, ${inr(total)}` : "Your order is empty");
    $("peekSel").textContent = k ? `${k} chocolate${k > 1 ? "s" : ""}` : (cart.size ? "None ticked" : "Nothing yet");
    $("traySummary").textContent = k ? `${sel} · ${pieces} pieces · ${inr(total)}` + (unticked ? ` · ${unticked} not ticked` : "") : sel;
    $("selText").textContent = k ? `${k} chocolate${k > 1 ? "s" : ""} · ${pieces} pieces` : "—";
    const giftItems = $("giftItems");
    giftItems.innerHTML = chosen.slice(-5).map((p, i) => `<img src="${p.img}" alt="" style="--i:${i}">`).join("");
    gift.classList.toggle("full", k > 0);
    const thumbs = $("peekThumbs");
    thumbs.innerHTML = chosen.slice(0, 3).map((p) => `<img src="${p.img}" alt="">`).join("") + (k > 3 ? `<span>+${k - 3}</span>` : "");
    thumbs.hidden = k === 0;
    dotsEl.querySelectorAll(".in").forEach((d, i) => d.classList.toggle("on", cart.has(PRODUCTS[i].id)));
    listEl.querySelectorAll("li").forEach((r, i) => r.classList.toggle("on", cart.has(PRODUCTS[i].id)));
    syncAddBtn();
    refreshLinks();
    save();
  }

  /* every WhatsApp number on the page carries the current order */
  function refreshLinks() {
    const items = [];
    cart.forEach((c, id) => { if (c.on) items.push({ p: byId(id), qty: c.qty, flavour: c.note || "" }); });
    const msg = items.length ? orderMessage(items, noteEl.value) : "";
    document.querySelectorAll("a[data-num]").forEach((a) => {
      a.href = waUrl(a.dataset.num, msg);
      if (a.classList.contains("send")) {
        if (items.length) a.removeAttribute("aria-disabled");
        else a.setAttribute("aria-disabled", "true");
      }
    });
  }
  noteEl.addEventListener("input", () => { refreshLinks(); save(); });

  /* tapping a number: copy it, and let the link open WhatsApp with the order */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const t = document.createElement("textarea");
      t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      t.remove(); return ok;
    }
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-num]");
    if (!a || a.getAttribute("aria-disabled") === "true") return;
    const num = a.dataset.num;
    copy(num).then((ok) => {
      a.classList.add("copied");
      setTimeout(() => a.classList.remove("copied"), 1600);
      const pretty = num.replace(/(\d{5})(\d{5})/, "$1 $2");
      const hasOrder = [...cart.values()].some((c) => c.on);
      toast(`${ok ? "Copied " + pretty : pretty} · opening WhatsApp${hasOrder ? " with your order" : ""}`);
    });
  });

  let toastT;
  function toast(text) {
    const t = $("toast");
    t.textContent = text;
    t.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("on"), 2400);
  }

  /* mobile bottom sheet */
  // phones: the order panel sits on the page like on a computer; the floating bar jumps to it
  /* phones: "Your order" opens as a sheet with a big X; the floating bar opens it */
  const peek = $("trayPeek");
  document.body.appendChild(peek);                 // keep the bar fixed to the screen, outside the sheet
  const backdrop = document.createElement("div");
  backdrop.className = "sheet-backdrop";
  document.body.appendChild(backdrop);
  function openSheet() {
    if (desktop()) return;
    tray.classList.add("open");
    document.body.classList.add("sheet-open");
    peek.setAttribute("aria-expanded", "true");
    if (!history.state || !history.state.sheet) history.pushState({ sheet: 1 }, "");
    setTimeout(() => $("trayX").focus(), 50);
  }
  function closeSheet(fromHistory) {
    if (!tray.classList.contains("open")) return;
    tray.classList.remove("open");
    document.body.classList.remove("sheet-open");
    peek.setAttribute("aria-expanded", "false");
    if (!fromHistory && history.state && history.state.sheet) history.back();
  }
  peek.addEventListener("click", openSheet);
  $("trayX").addEventListener("click", () => closeSheet());
  $("trayBack").addEventListener("click", () => closeSheet());
  backdrop.addEventListener("click", () => closeSheet());
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
  addEventListener("popstate", () => closeSheet(true));   // phone back button closes the sheet

  /* swipe the order sheet down to close it (from the top bar, or anywhere once the list is scrolled to the top) */
  {
    const body = $("trayBody");
    let sy = null, st = 0, dy = 0, pulling = false, fromTop = false;
    tray.addEventListener("touchstart", (e) => {
      if (desktop() || !tray.classList.contains("open") || e.touches.length > 1) return;
      if (e.target.closest("textarea, input")) return;
      const t = e.touches[0];
      fromTop = t.clientY - tray.getBoundingClientRect().top < 70;
      if (!fromTop && body.scrollTop > 0) return;
      sy = t.clientY; st = performance.now(); dy = 0; pulling = false;
    }, { passive: true });
    tray.addEventListener("touchmove", (e) => {
      if (sy === null) return;
      dy = e.touches[0].clientY - sy;
      if (!pulling) {
        if (dy < -6 || (!fromTop && body.scrollTop > 0)) { sy = null; return; }   // scrolling the list up: leave it alone
        if (dy < 8) return;
        pulling = true;
        tray.classList.add("pulling");
      }
      e.preventDefault();
      tray.style.transform = `translateY(${Math.max(0, dy)}px)`;
    }, { passive: false });
    const end = () => {
      if (sy === null) return;
      const fast = dy > 60 && dy / Math.max(1, performance.now() - st) > 0.5;
      sy = null;
      if (!pulling) return;
      pulling = false;
      tray.classList.remove("pulling");
      tray.style.transform = "";
      if (dy > 120 || fast) closeSheet();
    };
    tray.addEventListener("touchend", end);
    tray.addEventListener("touchcancel", end);
  }

  /* if a host badge covers the order bar on phones, lift the bar above it */
  function liftTray() {
    if (desktop()) { document.documentElement.style.removeProperty("--tray-lift"); return; }
    let lift = 0;
    [[innerWidth - 30, innerHeight - 20], [innerWidth / 2, innerHeight - 20], [30, innerHeight - 20]].forEach(([x, y]) => {
      const el = document.elementFromPoint(x, y);
      if (!el || tray.contains(el) || peek.contains(el) || el === document.body || el === document.documentElement || el.closest("main, footer, .site-foot, .santa-hang")) return;
      let box = el;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const pos = getComputedStyle(p).position;
        if (pos === "fixed" || pos === "sticky") box = p;
      }
      const r = box.getBoundingClientRect();
      if (r.top > innerHeight * 0.6) lift = Math.max(lift, innerHeight - r.top + 6);
    });
    if (lift) document.documentElement.style.setProperty("--tray-lift", Math.round(lift) + "px");
    tray.classList.toggle("lifted", !!lift || tray.classList.contains("lifted"));
  }
  [600, 1800, 4000, 8000].forEach((t) => setTimeout(liftTray, t));
  addEventListener("resize", () => setTimeout(liftTray, 300));

  /* ================= input: drag, arrows, keys, trackpad ================= */
  let pressed = false, pid = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".turn, .hw-dots, .img-note")) return;
    pressed = true; moved = 0; pid = e.pointerId;
    lastX = e.clientX; lastT = performance.now(); dragVel = 0;
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pressed) return;
    const dx = e.clientX - lastX, now = performance.now();
    moved += Math.abs(dx);
    if (!dragging && moved > 6) {
      dragging = true;
      try { stage.setPointerCapture(pid); } catch (err) { /* ignore */ }
      stage.classList.add("dragging");
    }
    if (dragging) {
      const k = 90 / Math.max(300, stage.clientWidth);   // drag across the stage ≈ a quarter turn
      angle += dx * k;
      dragVel = ((dx * k) / Math.max(1, now - lastT)) * 16;
    }
    lastX = e.clientX; lastT = now;
  });
  function endDrag() {
    pressed = false;
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("dragging");
    target = Math.round((angle + dragVel * 6) / step) * step;
    vel = dragVel;
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("lostpointercapture", endDrag);

  let wheelAcc = 0;
  stage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    wheelAcc += e.deltaX;
    if (Math.abs(wheelAcc) > 50) { turnBy(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; }
  }, { passive: false });

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { turnBy(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { turnBy(-1); e.preventDefault(); }
    else if (e.key === "Enter" && e.target === stage) { add(PRODUCTS[front].id); e.preventDefault(); }
  });
  $("next").addEventListener("click", () => turnBy(1));
  $("prev").addEventListener("click", () => turnBy(-1));

  /* ================= go ================= */
  render();
  if (!reduced) { angle = 140; vel = -6; }
  setFront(mod(Math.round(-angle / step), n));   // details show straight away, even before the first frame
  requestAnimationFrame(tick);
})();
