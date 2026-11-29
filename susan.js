/* Amelora — lazy Susan, pop-out on the plate, order list with per-box customisation, WhatsApp send */
(function () {
  "use strict";
  const { PRODUCTS, CONFIG, inr, orderMessage, waUrl, plateSVG } = window.AMELORA;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const CART_KEY = "amelora-cart-v3-" + CONFIG.key;
  const pcs = (boxes) => `${boxes * 6} pieces`;

  const wrap = $("wrap"), stage = $("stage"), disc = $("disc"), slotsEl = $("slots");
  const pop = $("pop"), popImg = $("popImg");
  const callout = $("callout"), counter = $("counter"), indexEl = $("index");
  const tray = $("tray"), linesEl = $("lines"), noteEl = $("note");
  const C = { no: $("cNo"), tag: $("cTag"), name: $("cName"), line: $("cLine"), shape: $("cShape"), price: $("cPrice"), desc: $("cDesc"), add: $("cAdd") };

  const n = PRODUCTS.length, step = 360 / n;
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  let angle = 0, vel = 0, target = 0, front = -1, settled = false;
  let active = false, shown = false; // pop-up only after the visitor turns the table
  let dragging = false, moved = 0, lastX = 0, lastT = 0, dragVel = 0;
  const mod = (a, m) => ((a % m) + m) % m;
  const desktop = () => matchMedia("(min-width: 900px)").matches;

  /* ================= cart ================= */
  const cart = new Map(); // id -> {qty, on, note, li}
  try {
    const s = JSON.parse(localStorage.getItem(CART_KEY) || "null");
    if (s) {
      (s.items || []).forEach((it) => { if (byId(it.id) && it.qty > 0) cart.set(it.id, { qty: it.qty, on: it.on !== false, note: it.note || "" }); });
      noteEl.value = s.note || "";
    }
  } catch (e) { /* ignore */ }
  function save() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify({ note: noteEl.value, items: [...cart].map(([id, c]) => ({ id, qty: c.qty, on: c.on, note: c.note })) }));
    } catch (e) { /* private mode */ }
  }

  /* ================= side index ================= */
  PRODUCTS.forEach((p, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<button type="button"><span class="in"></span><span class="n">N° ${p.no}</span><span class="t">${p.name}</span><span class="p">${inr(p.price)}</span></button>`;
    li.firstChild.addEventListener("click", () => { turnTo(i); activate(); });
    indexEl.appendChild(li);
  });

  /* ================= ring of plates ================= */
  PRODUCTS.forEach((p, i) => {
    const s = document.createElement("div");
    s.className = "slot";
    s.style.setProperty("--t", i * step + "deg");
    const b = document.createElement("button");
    b.className = "dish"; b.type = "button"; b.tabIndex = -1;
    b.setAttribute("aria-label", p.name);
    b.innerHTML = plateSVG(p);
    b.addEventListener("click", () => {
      if (moved > 6) return;
      if (i === front && shown) add(p.id);
      else { if (i !== front) turnTo(i); activate(); }
    });
    s.appendChild(b);
    slotsEl.appendChild(s);
  });

  function layout() {
    const w = disc.offsetWidth;
    const p = w * 0.29, r = w / 2 - p / 2 - w * 0.035;
    slotsEl.querySelectorAll(".slot").forEach((s) => { s.style.setProperty("--p", p + "px"); s.style.setProperty("--r", r + "px"); });
    if (shown) requestAnimationFrame(placePop);
  }
  layout();
  addEventListener("resize", layout);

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
      else { vel += (target - angle) * 0.07; vel *= 0.74; angle += vel; }
    }
    disc.style.setProperty("--a", angle.toFixed(2) + "deg");
    const idx = mod(Math.round(-angle / step), n);
    if (idx !== front) setFront(idx);
    const now = !dragging && Math.abs(target - angle) < 0.8 && Math.abs(vel) < 0.25;
    if (now !== settled) setSettled(now);
    requestAnimationFrame(tick);
  }

  /* put the pop-out exactly on the front plate, and the description beside it */
  function placePop() {
    const dish = slotsEl.querySelector(".slot.front .dish");
    if (!dish) return;
    const r = dish.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    stage.style.setProperty("--px", cx - sr.left + "px");
    stage.style.setProperty("--py", cy - sr.top + "px");
    stage.style.setProperty("--pw", r.width + "px");
  }

  /* the pop-up appears only after the visitor turns the table, and closes on a tap on empty space */
  function setSettled(on) { settled = on; updateShow(); }
  function activate() { active = true; stopHint(); updateShow(); }
  function dismiss() { active = false; updateShow(); }
  function updateShow() {
    const on = settled && active;
    callout.classList.toggle("idle", !active);
    if (on === shown) return;
    shown = on;
    clearTimeout(updateShow.t);
    if (on) {
      const p = PRODUCTS[front];
      pop.classList.remove("leaving");
      popImg.src = p.img;
      popImg.alt = p.name;
      pop.setAttribute("aria-label", `Add ${p.name} to your order`);
      placePop();
    } else {
      // let the chocolate sink back onto its plate instead of vanishing
      pop.classList.add("leaving");
      updateShow.t = setTimeout(() => pop.classList.remove("leaving"), 360);
    }
    callout.classList.toggle("on", on);
    stage.classList.toggle("settled", on);
  }

  function setFront(idx) {
    front = idx;
    slotsEl.querySelectorAll(".slot").forEach((s, i) => s.classList.toggle("front", i === idx));
    indexEl.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === idx)));
    const cur = indexEl.querySelectorAll("li")[idx];
    if (cur && indexEl.scrollWidth > indexEl.clientWidth + 2) {
      indexEl.scrollTo({ left: cur.offsetLeft - indexEl.offsetLeft - indexEl.clientWidth / 2 + cur.offsetWidth / 2, behavior: "smooth" });
    }
    const p = PRODUCTS[idx];
    if (active) { const b = callout.querySelector(".callout-body"); b.classList.remove("swap"); void b.offsetWidth; b.classList.add("swap"); }
    counter.textContent = `${p.no} / ${String(n).padStart(2, "0")}`;
    C.no.textContent = "N° " + p.no;
    C.tag.hidden = !p.tag;
    C.tag.textContent = p.tag || "";
    C.name.textContent = p.name;
    C.line.textContent = p.line;
    C.shape.textContent = p.shape;
    C.price.textContent = inr(p.price);
    C.desc.textContent = p.desc;
    syncAddBtn();
  }

  function syncAddBtn() {
    const p = PRODUCTS[front];
    if (!p) return;
    const c = cart.get(p.id);
    C.add.textContent = c ? "✓ Added to your order" : "+ Add to order";
    C.add.classList.toggle("added", !!c);
    C.add.setAttribute("aria-label", c ? `${p.name} is in your order. Choose pieces in Your order.` : `Add ${p.name} to your order`);
  }

  /* ================= add ================= */
  function add(id) {
    pop.classList.remove("tap"); void pop.offsetWidth; pop.classList.add("tap");
    setTimeout(() => pop.classList.remove("tap"), 380);
    tray.classList.remove("bump"); void tray.offsetWidth; tray.classList.add("bump");
    const c = cart.get(id);
    if (c) {
      // already in the order: point them to the pieces picker instead of silently adding more
      c.on = true;
      render(id);
      showLine(id);
      toast(`${byId(id).name} is in your order. Choose pieces there.`);
      return;
    }
    cart.set(id, { qty: 1, on: true });
    render(id);
    toast(`✓ ${byId(id).name} added to your order`);
  }
  function showLine(id) {
    const c = cart.get(id);
    if (!c || !c.li) return;
    if (!desktop()) { tray.classList.add("open"); $("trayPeek").setAttribute("aria-expanded", "true"); }
    c.li.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  pop.addEventListener("click", () => { if (shown && front >= 0) add(PRODUCTS[front].id); });
  C.add.addEventListener("click", () => { if (front >= 0) add(PRODUCTS[front].id); });

  /* tap on empty space closes the pop-up */
  document.addEventListener("click", (e) => {
    if (!active) return;
    if (e.target.closest(".pop, .callout, .turn, .dish, .index, .tray, .site-head, .toast")) return;
    if (e.target.closest(".stage") && moved > 6) return; // that was a drag, not a tap
    dismiss();
  });

  /* ================= order tray ================= */
  function render(flashId) {
    linesEl.querySelectorAll(".tl").forEach((li) => { if (!cart.has(li.dataset.id)) li.remove(); });
    cart.forEach((c, id) => {
      const p = byId(id);
      if (!c.li || !c.li.isConnected) {
        const li = document.createElement("li");
        li.className = "tl";
        li.dataset.id = id;
        li.innerHTML = `
          <label class="tick"><input type="checkbox" aria-label="Include ${p.name} in my order"><span></span></label>
          <img src="${p.img}" alt="">
          <span class="tl-name"><small>N° ${p.no} · ${p.shape}</small>${p.name}</span>
          <span class="tl-amt"></span>
          <div class="tl-ctrl">
            <span class="pcs-label caps">Pieces needed</span>
            <span class="qty"><button type="button" data-a="dec" aria-label="6 fewer pieces of ${p.name}">−</button><span class="pcs" aria-live="polite"></span><button type="button" data-a="inc" aria-label="6 more pieces of ${p.name}">+</button></span>
          </div>
          <div class="tl-foot"><span class="boxes"></span><button type="button" class="tl-rm">✕ Remove</button></div>`;
        const box = li.querySelector(".tick input");
        box.checked = c.on;
        box.addEventListener("change", () => { c.on = box.checked; render(); });
        li.querySelector('[data-a="inc"]').addEventListener("click", () => { c.qty++; c.on = true; render(); });
        li.querySelector('[data-a="dec"]').addEventListener("click", () => { if (--c.qty <= 0) cart.delete(id); render(); });
        li.querySelector(".tl-rm").addEventListener("click", () => { cart.delete(id); render(); });
        linesEl.appendChild(li);
        c.li = li;
      }
      c.li.querySelector(".tick input").checked = c.on;
      c.li.classList.toggle("off", !c.on);
      c.li.querySelector(".pcs").textContent = c.qty * 6;
      c.li.querySelector(".boxes").textContent = `${c.qty} box${c.qty > 1 ? "es" : ""} × ${inr(p.price)}`;
      c.li.querySelector(".tl-amt").textContent = inr(p.price * c.qty);
      if (flashId === id) { c.li.classList.remove("hl"); void c.li.offsetWidth; c.li.classList.add("hl"); }
    });

    let total = 0, boxes = 0;
    cart.forEach((c, id) => { if (c.on) { total += byId(id).price * c.qty; boxes += c.qty; } });
    $("trayEmpty").hidden = cart.size > 0;
    $("totals").hidden = cart.size === 0;
    $("total").textContent = inr(total);
    $("advance").textContent = inr(Math.ceil(total / 2));
    $("peekCount").textContent = boxes * 6;
    $("peekTotal").textContent = inr(total);
    tray.classList.toggle("has-items", boxes > 0);

    // clear summary: how many chocolates, how many pieces, which ones
    const chosen = [...cart].filter(([, c]) => c.on).map(([id]) => byId(id));
    const k = chosen.length, unticked = cart.size - k;
    const sel = k ? `${k} chocolate${k > 1 ? "s" : ""} selected` : (cart.size ? "None ticked" : "Nothing selected yet");
    $("peekSel").textContent = sel;
    $("traySummary").textContent = k ? `${sel} · ${boxes * 6} pieces · ${inr(total)}` + (unticked ? ` · ${unticked} not ticked` : "") : sel;
    $("selText").textContent = k ? `${k} chocolate${k > 1 ? "s" : ""} · ${boxes * 6} pieces` : "—";
    const thumbs = $("peekThumbs");
    thumbs.innerHTML = chosen.slice(0, 3).map((p) => `<img src="${p.img}" alt="">`).join("") + (k > 3 ? `<span>+${k - 3}</span>` : "");
    thumbs.hidden = k === 0;
    indexEl.querySelectorAll(".in").forEach((d, i) => d.classList.toggle("on", cart.has(PRODUCTS[i].id)));
    syncAddBtn();
    refreshLinks();
    save();
  }

  /* every WhatsApp number on the page carries the current order */
  function refreshLinks() {
    const items = [];
    cart.forEach((c, id) => { if (c.on) items.push({ p: byId(id), qty: c.qty }); });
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
    toastT = setTimeout(() => t.classList.remove("on"), 2200);
  }

  /* mobile bottom sheet */
  $("trayPeek").addEventListener("click", () => {
    const open = tray.classList.toggle("open");
    $("trayPeek").setAttribute("aria-expanded", String(open));
  });

  /* Some hosts (e.g. a "Powered by Netlify" badge) pin their own badge to the bottom of the screen.
     If something that isn't ours covers the order bar, lift the bar above it. */
  function liftTray() {
    if (desktop()) { document.documentElement.style.removeProperty("--tray-lift"); return; }
    const prev = tray.style.visibility;
    let lift = 0;
    const pts = [[innerWidth - 30, innerHeight - 20], [innerWidth / 2, innerHeight - 20], [30, innerHeight - 20]];
    pts.forEach(([x, y]) => {
      let el = document.elementFromPoint(x, y);
      if (!el || tray.contains(el) || el === document.body || el === document.documentElement || el.closest("main, footer, .site-foot")) return;
      // climb to the outermost fixed/sticky element — that's the badge
      let box = el;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const pos = getComputedStyle(p).position;
        if (pos === "fixed" || pos === "sticky") box = p;
      }
      const r = box.getBoundingClientRect();
      if (r.top > innerHeight * 0.6) lift = Math.max(lift, innerHeight - r.top + 6);
    });
    tray.style.visibility = prev;
    if (lift) document.documentElement.style.setProperty("--tray-lift", Math.round(lift) + "px");
    tray.classList.toggle("lifted", !!lift || tray.classList.contains("lifted"));
  }
  [600, 1800, 4000, 8000].forEach((t) => setTimeout(liftTray, t));
  addEventListener("resize", () => setTimeout(liftTray, 300));

  /* ================= input ================= */
  const arrows = [$("prev"), $("next")];
  function stopHint() { arrows.forEach((b) => b.classList.remove("hint")); }
  arrows.forEach((b) => b.classList.add("hint"));

  // a press only becomes a drag after the finger/mouse really moves, so plain taps stay taps
  let pressed = false, pid = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".turn") || (e.target.closest(".pop") && shown)) return;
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
      angle -= dx * 0.32;
      dragVel = ((-dx * 0.32) / Math.max(1, now - lastT)) * 16;
    }
    lastX = e.clientX; lastT = now;
  });
  function endDrag() {
    pressed = false;
    if (!dragging) return;
    dragging = false;
    stage.classList.remove("dragging");
    if (moved > 6) activate();
    target = -Math.round(-(angle + dragVel * 6) / step) * step;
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
    if (Math.abs(wheelAcc) > 50) { turnBy(wheelAcc > 0 ? 1 : -1); activate(); wheelAcc = 0; }
  }, { passive: false });

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { turnBy(1); activate(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { turnBy(-1); activate(); e.preventDefault(); }
    else if (e.key === "Enter") { if (shown) add(PRODUCTS[front].id); else activate(); e.preventDefault(); }
    else if (e.key === "Escape") dismiss();
  });
  $("next").addEventListener("click", () => { turnBy(1); activate(); });
  $("prev").addEventListener("click", () => { turnBy(-1); activate(); });

  /* ================= go ================= */
  render();
  if (!reduced) { angle = 200; vel = -8; }
  requestAnimationFrame(tick);
  if (document.fonts) document.fonts.ready.then(() => settled && placePop());
})();
