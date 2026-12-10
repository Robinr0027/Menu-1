/* Amelora — the Christmas Chocolate Collection (names, prices and box sizes exactly as in the catalogue). */
(function () {
  "use strict";

  const PRODUCTS = [
    {
      id: "cubes", no: "01", name: "Cacao Cubes", shape: "Square",
      line: "Square-shaped premium chocolates",
      desc: "Glossy squares in milk, dark and white chocolate, each crowned with a whole almond, pistachio, cranberry and a flake of gold.",
      price: 280, tops: ["Whole almond", "Pistachio", "Cranberry", "Gold leaf"], nuts: ["almond", "pistachio", "cranberry", "gold"], img: "assets/cut/cubes.png?v=18",
    },
    {
      id: "bars", no: "02", name: "Velvet Bars", shape: "Rectangle",
      line: "Rectangular-shaped premium chocolates",
      desc: "Thick, glossy bars loaded with whole almonds, cashews, pistachios and cranberries. Snap off a piece or share the bar.",
      price: 280, tops: ["Almonds", "Cashews", "Pistachio", "Cranberry"], nuts: ["almond", "cashew", "pistachio", "cranberry"], img: "assets/cut/bars.png?v=18",
    },
    {
      id: "noel", no: "03", name: "Noel Collection", shape: "Festive shapes",
      line: "Exclusive Christmas-themed chocolates",
      desc: "Santa, Christmas tree, bell and star in milk, dark and white chocolate, finished with gold leaf. Made only for the season.",
      price: 430, tops: ["Gold leaf", "Gold dust", "Pistachio"], nuts: ["gold", "pistachio", "cranberry"], img: "assets/cut/noel.png?v=18", tag: "Christmas exclusive",
    },
    {
      id: "stix", no: "04", name: "Cacao Sticks", shape: "Sticks",
      line: "Premium chocolate sticks",
      desc: "Slim chocolate sticks topped with almond slivers, pistachios and cranberries, tied with a gold bow. Easy to share.",
      price: 310, tops: ["Almond slivers", "Pistachio", "Cranberry", "Gold leaf"], nuts: ["almond", "pistachio", "cranberry", "gold"], img: "assets/cut/stix.png?v=18",
    },
    {
      id: "mystery", no: "05", name: "Mystery Box", shape: "Surprise",
      line: "A surprise assortment of specially curated chocolates",
      desc: "Squares, hearts, rings and more in one gift box. The shapes stay a secret until the lid comes off.",
      price: 350, tops: ["Assorted", "Gold leaf", "Almonds", "Pistachio"], nuts: ["almond", "pistachio", "gold", "cranberry", "cashew"], img: "assets/cut/mystery.png?v=18",
    },
    {
      id: "signature", no: "06", name: "Signature Bar", shape: "Slab",
      line: "Our signature loaded chocolate slab",
      desc: "A thick milk chocolate slab packed with almonds, cashews, walnuts, pumpkin seeds and chocolate chips, finished with gold pearls.",
      price: 350, tops: ["Almonds", "Cashews", "Walnuts", "Pumpkin seeds"], nuts: ["almond", "cashew", "gold"], img: "assets/cut/signature.png?v=21", tag: "New", pcs: 1, unit: "bar",
    },
  ];

  /* Flavours — every box can be made in one or more of these (no extra cost).
     To show a real photo instead of the colour dot, add  photo: "assets/flavours/pista.jpg"  to that flavour. */
  const FLAVOURS = [
    // main flavours
    { id: "milk",    name: "Milk",    full: "Milk chocolate",    main: true, note: "Creamy and smooth",              base: "#a8693f", deep: "#7a4526", top: "#e9c9a3", bits: "" },
    { id: "dark",    name: "Dark",    full: "Dark chocolate",    main: true, note: "Rich cocoa, gently bittersweet", base: "#4a2618", deep: "#2a130b", top: "#7a4a33", bits: "" },
    { id: "classic", name: "Classic", full: "Classic chocolate", main: true, note: "Our everyday house chocolate",   base: "#7a4a2c", deep: "#57311b", top: "#c99a72", bits: "" },
    // recommended specials
    { id: "pista",   name: "Pista",   full: "Pista",             rec: true,  note: "Roasted pistachio, lightly nutty", base: "#b9c98a", deep: "#8ea35c", top: "#eef3d6", bits: "#5f8a3a" },
    { id: "mango",   name: "Mango",   full: "Mango",             rec: true,  note: "Sunny mango, fruity",            base: "#f4b544", deep: "#de8f1f", top: "#ffe3a3", bits: "#e0731a" },
  ];
  const flavourById = (id) => FLAVOURS.find((f) => f.id === id);

  /* flavour swatch: a glossy dot in the flavour's colour */
  function flavourSVG(f) {
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="g-${f.id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${f.top}"/><stop offset=".45" stop-color="${f.base}"/><stop offset="1" stop-color="${f.deep}"/></radialGradient></defs><circle cx="20" cy="20" r="19" fill="url(#g-${f.id})"/></svg>`;
  }

  /* site settings from config.js */
  const CONFIG = Object.assign({ priceFactor: 1, label: "", key: "normal" }, window.AMELORA_CONFIG || {});
  PRODUCTS.forEach((p) => { p.price = Math.round(p.price * CONFIG.priceFactor); p.pcs = p.pcs || 6; p.unit = p.unit || "box"; });
  const plural = (p, n) => p.unit + (n > 1 ? (p.unit === "box" ? "es" : "s") : "");
  const perLabel = (p) => p.pcs > 1 ? `per ${p.unit} · ${p.pcs} pieces` : `per ${p.unit}`;

  const WHATSAPP = ["7338972643", "6374231507"];
  const inr = (n) => "₹" + n.toLocaleString("en-IN");

  /* items: [{p, qty, fl: [flavour ids]}] — builds the pre-filled WhatsApp order */
  function orderMessage(items, note) {
    let total = 0;
    let msg = "Hello Amelora! I'd like to pre-book from the Christmas Chocolate Collection" + (CONFIG.label ? ` (${CONFIG.label})` : "") + ":\n\n";
    items.forEach(({ p, qty, flavour }, i) => {
      const amt = p.price * qty;
      total += amt;
      const need = p.pcs > 1 ? `Pieces needed: ${qty * p.pcs} (${qty} ${plural(p, qty)} × ${inr(p.price)})` : `${p.unit[0].toUpperCase() + p.unit.slice(1)}s needed: ${qty} (${qty} × ${inr(p.price)})`;
      msg += `${i + 1}. N° ${p.no} ${p.name} (${p.shape})\n   ${need}\n   Flavour: ${(flavour || "").trim()}\n   Amount: ${inr(amt)}\n\n`;
    });
    msg += `(Please type the flavour you want for each box if not filled. Recommended: ${FLAVOURS.filter((f) => f.main).map((f) => f.full).join(", ")}. Also: ${FLAVOURS.filter((f) => f.rec).map((f) => f.full).join(", ")}. You can mix two or more.)\n\n`;
    msg += `Total: ${inr(total)}\n50% advance to confirm: ${inr(Math.ceil(total / 2))}\n\n`;
    if (note && note.trim()) msg += `Allergies / special requests: ${note.trim()}\n\n`;
    msg += "Name:\nDelivery or collection:\nDate needed:";
    return msg;
  }
  const waUrl = (number, msg) => `https://wa.me/91${number}` + (msg ? `?text=${encodeURIComponent(msg)}` : "");

  /* fine porcelain plate: thin double gold rim, the photo fills the well */
  function plateSVG(p, src) {
    return (
      '<svg class="plate-svg" viewBox="0 0 200 200" aria-hidden="true">' +
      `<defs><clipPath id="pc-${p.id}"><circle cx="100" cy="100" r="86"/></clipPath>` +
      `<linearGradient id="pg-${p.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e7b8"/><stop offset=".45" stop-color="#c4a45e"/><stop offset=".7" stop-color="#8a6a35"/><stop offset="1" stop-color="#e2c98a"/></linearGradient>` +
      `<radialGradient id="pv-${p.id}" cx=".45" cy=".4" r=".62"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>` +
      `<radialGradient id="ps-${p.id}" cx=".3" cy=".22" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="100" cy="100" r="98" fill="url(#pg-${p.id})"/>` +
      '<circle cx="100" cy="100" r="94.5" fill="#1a0f0a"/>' +
      `<circle cx="100" cy="100" r="90" fill="none" stroke="url(#pg-${p.id})" stroke-width=".9"/>` +
      `<image class="plate-choc" href="${src || p.img}" x="14" y="14" width="172" height="172" clip-path="url(#pc-${p.id})" preserveAspectRatio="xMidYMid slice"/>` +
      `<circle cx="100" cy="100" r="86" fill="url(#pv-${p.id})"/>` +
      `<circle cx="100" cy="100" r="86" fill="url(#ps-${p.id})"/>` +
      "</svg>"
    );
  }

  window.AMELORA = { plural, perLabel, PRODUCTS, FLAVOURS, flavourById, flavourSVG, WHATSAPP, CONFIG, inr, orderMessage, waUrl, plateSVG };
})();
