/* Amelora — the Christmas Chocolate Collection (names, prices and box sizes exactly as in the catalogue). */
(function () {
  "use strict";

  const PRODUCTS = [
    {
      id: "cubes", no: "01", name: "Cacao Cubes", shape: "Square",
      line: "Square-shaped premium chocolates",
      desc: "Neat little squares in milk and white chocolate, each pressed with its own design. A small, perfect bite.",
      price: 240, img: "assets/cacao-cubes.png",
    },
    {
      id: "bars", no: "02", name: "Velvet Bars", shape: "Rectangle",
      line: "Rectangular-shaped premium chocolates",
      desc: "Smooth segmented bars in milk and white chocolate. Snap off a square or keep the bar whole.",
      price: 240, img: "assets/velvet-bars.png",
    },
    {
      id: "halos", no: "03", name: "Choco Halos", shape: "Donut",
      line: "Donut-shaped chocolates",
      desc: "Chocolate rings finished with a zig-zag drizzle and festive sprinkles. Pretty enough to gift.",
      price: 260, img: "assets/choco-halos.png",
    },
    {
      id: "noel", no: "04", name: "Noel Collection", shape: "Festive shapes",
      line: "Exclusive Christmas-themed chocolates",
      desc: "Santa Claus, Christmas trees, bells, stars and other festive shapes, made only for the season.",
      price: 400, img: "assets/noel.png", tag: "Christmas exclusive",
    },
    {
      id: "stix", no: "05", name: "Cacao Stix", shape: "Sticks",
      line: "Premium chocolate sticks",
      desc: "Slim chocolate sticks, bundled and tied with a bow. Easy to share across the table.",
      price: 280, img: "assets/cacao-stix.png",
    },
    {
      id: "mystery", no: "06", name: "Mystery Box", shape: "Surprise",
      line: "A surprise assortment of specially curated chocolates",
      desc: "Squares, rings, hearts and more. The shapes stay a secret until the lid comes off.",
      price: 320, img: "assets/mystery-box.png",
    },
  ];

  /* site settings from config.js */
  const CONFIG = Object.assign({ priceFactor: 1, label: "", key: "normal" }, window.AMELORA_CONFIG || {});
  PRODUCTS.forEach((p) => { p.price = Math.round(p.price * CONFIG.priceFactor); });

  const WHATSAPP = ["7338972643", "6374231507"];
  const inr = (n) => "₹" + n.toLocaleString("en-IN");

  /* items: [{p, qty}] — builds the pre-filled WhatsApp order */
  function orderMessage(items, note) {
    let total = 0;
    let msg = "Hello Amelora! I'd like to pre-book from the Christmas Chocolate Collection" + (CONFIG.label ? ` (${CONFIG.label})` : "") + ":\n\n";
    items.forEach(({ p, qty }, i) => {
      const amt = p.price * qty;
      total += amt;
      msg += `${i + 1}. N° ${p.no} ${p.name} (${p.shape})\n   Pieces needed: ${qty * 6} (${qty} box${qty > 1 ? "es" : ""} × ${inr(p.price)})\n   Amount: ${inr(amt)}\n\n`;
    });
    msg += `Total: ${inr(total)}\n50% advance to confirm: ${inr(Math.ceil(total / 2))}\n\n`;
    if (note && note.trim()) msg += `Allergies / special requests: ${note.trim()}\n\n`;
    msg += "Name:\nDelivery or collection:\nDate needed:";
    return msg;
  }
  const waUrl = (number, msg) => `https://wa.me/91${number}` + (msg ? `?text=${encodeURIComponent(msg)}` : "");

  /* dark dessert plate with cocoa dust and a couple of rose petals, the chocolate sits on top */
  function plateSVG(p) {
    let s = 0;
    for (const c of p.id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    let dust = "";
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 70;
      dust += `<circle cx="${(100 + Math.cos(a) * d).toFixed(1)}" cy="${(100 + Math.sin(a) * d).toFixed(1)}" r="${(0.6 + r() * 1.2).toFixed(1)}" fill="#8a5a36" opacity=".55"/>`;
    }
    for (let i = 0; i < 3; i++) {
      const a = r() * 6.283, d = 58 + r() * 8, x = 100 + Math.cos(a) * d, y = 100 + Math.sin(a) * d;
      dust += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="3.4" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#e9a7b8"/>`;
    }
    return (
      '<svg class="plate-svg" viewBox="0 0 200 200" aria-hidden="true">' +
      '<circle cx="100" cy="100" r="96" fill="#2b1a12" stroke="#c4af81" stroke-width="1.6"/>' +
      '<circle cx="100" cy="100" r="88" fill="none" stroke="#c4af81" stroke-opacity=".5" stroke-width=".8"/>' +
      '<circle cx="100" cy="100" r="74" fill="#3a2419"/>' +
      dust +
      `<image class="plate-choc" href="${p.img}" x="30" y="40" width="140" height="120" preserveAspectRatio="xMidYMid meet"/>` +
      "</svg>"
    );
  }

  window.AMELORA = { PRODUCTS, WHATSAPP, CONFIG, inr, orderMessage, waUrl, plateSVG };
})();
