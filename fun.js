/* Amelora — festive fun.
   Santa hangs upside-down on a thread at the very top of the screen, in the header band only,
   like a spider. He stays put; try to touch him and he zips up his thread and drops down
   somewhere else along the top: he can't be caught.
   When a chocolate goes into the order, he cheers. */
(function () {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the "images for presentation" note: tap to open on phones ---------- */
  const note = document.querySelector(".img-note");
  if (note) {
    note.addEventListener("click", (e) => { e.stopPropagation(); note.classList.toggle("open"); });
    document.addEventListener("click", () => note.classList.remove("open"));
  }

  /* ---------- hanging Santa ---------- */
  const head = document.querySelector(".site-head");
  const santa = document.createElement("div");
  santa.className = "santa-hang";
  santa.setAttribute("aria-hidden", "true");
  santa.innerHTML = '<div class="sh-pend"><span class="sh-thread"></span><div class="sh-swing"><img class="sh-img" src="assets/santa-hang.png?v=18" alt="" draggable="false"></div></div><span class="sh-bubble"></span>';
  document.body.appendChild(santa);
  const bubble = santa.querySelector(".sh-bubble");
  let x = 0, busy = false, bubbleT, hideT;

  const W = () => santa.offsetWidth || 56;
  const band = () => (head ? head.getBoundingClientRect().height : 70);
  const clampX = (v) => Math.max(8, Math.min(innerWidth - W() - 8, v));

  function say(text, ms = 1700) {
    bubble.textContent = text;
    santa.classList.add("talk");
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => santa.classList.remove("talk"), ms);
  }
  function setX(v, ms) {
    santa.style.transitionDuration = ms + "ms";
    x = clampX(v);
    santa.style.setProperty("--x", x + "px");
  }
  /* zip up out of sight, then drop down at a new spot along the top */
  const ESC = ["Ho ho! Too slow!", "Can't catch me!", "Ho ho ho!", "Nope!", "Busy with chocolates!"];
  function escape(fromX) {
    if (busy) return;
    busy = true;
    santa.classList.add("up");
    let nx;
    do { nx = Math.random() * (innerWidth - W()); } while (Math.abs(nx - fromX) < innerWidth * 0.3 && innerWidth > 500);
    clearTimeout(hideT);
    hideT = setTimeout(() => {
      setX(nx, 0);
      santa.classList.remove("up");
      santa.classList.add("drop");
      setTimeout(() => { santa.classList.remove("drop"); busy = false; say(ESC[Math.floor(Math.random() * ESC.length)]); }, 650);
    }, 420);
  }
  /* swing along the header to where the page was tapped */
  function swingTo(px) {
    if (busy) return;
    const nx = clampX(px - W() / 2), dist = Math.abs(nx - x);
    if (dist < 10) return;
    santa.classList.toggle("left", nx < x);
    santa.classList.add("swing");
    setX(nx, Math.min(1100, 350 + dist * 0.7));
    clearTimeout(swingTo.t);
    swingTo.t = setTimeout(() => santa.classList.remove("swing"), Math.min(1100, 350 + dist * 0.7));
  }
  function deliver(name) {
    if (reduced) return;
    santa.classList.remove("cheer"); void santa.offsetWidth; santa.classList.add("cheer");
    say(name ? `Ho ho ho! ${name} added!` : "Ho ho ho!", 2200);
  }

  if (reduced) { santa.hidden = true; }
  else {
    setX(innerWidth * 0.42, 0);
    santa.classList.add("up");
    setTimeout(() => { santa.classList.remove("up"); santa.classList.add("drop"); setTimeout(() => santa.classList.remove("drop"), 650); }, 900);
    setTimeout(() => say("Ho ho! Try to catch me!"), 1700);

    // he is never clickable: the moment a finger or mouse reaches him, he escapes
    santa.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); escape(x); });
    santa.addEventListener("pointerenter", () => escape(x));
    let last = 0;
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || busy || e.clientY > band() + 60) return;
      const cx = x + W() / 2;
      if (Math.abs(e.clientX - cx) < 90 && performance.now() - last > 700) { last = performance.now(); escape(x); }
    });
    addEventListener("resize", () => setX(x, 0));
  }

  /* catching and throwing chocolates into the order box */
  const img = santa.querySelector(".sh-img");
  function hands() {
    if (santa.hidden || santa.classList.contains("up") || !img) return null;
    const r = img.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left + r.width * 0.86, y: r.top + r.height * 0.86 };   // his open glove
  }
  let holdT;
  function ready() { clearTimeout(holdT); santa.classList.add("hold"); busy = true; }
  function caught() { santa.classList.remove("catchc"); void santa.offsetWidth; santa.classList.add("catchc"); }
  function throwIt() {
    santa.classList.remove("throw"); void santa.offsetWidth; santa.classList.add("throw");
    holdT = setTimeout(() => { santa.classList.remove("hold", "throw", "catchc"); busy = false; }, 900);
  }

  window.AMELORA_FUN = { deliver, hands, ready, caught, throwIt };
})();
