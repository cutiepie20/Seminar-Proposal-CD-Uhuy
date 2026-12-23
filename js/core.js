const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $("#stage"),
  S = $$(".slide"),
  fmt = (v, d = 1) => v.toFixed(d).replace(".", ",").replace("-", "−");
let cur = 0,
  busy = false,
  T0 = performance.now();
const loops = {},
  enter = {},
  leave = {},
  still = () => document.body.classList.contains("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
/* ---- skala layar. Desktop: satu panggung penuh. Layar sentuh: mode 'home' (potret) atau 'land' (landscape) ---- */
const app = $("#app"),
  TOUCH = matchMedia("(pointer:coarse)").matches,
  cls = document.body.classList;
let mode = "home",
  rot = false,
  LW = innerWidth,
  LH = innerHeight,
  wasP = innerHeight > innerWidth;
function place(k, x, y) {
  stage.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  stage.dataset.k = k;
}
function fit() {
  const W = innerWidth,
    H = innerHeight;
  if (!TOUCH) {
    LW = W;
    LH = H;
    const k = Math.min(W / 1920, H / 1080);
    return place(k, (W - 1920 * k) / 2, (H - 1080 * k) / 2);
  }
  const P = H > W,
    land = mode === "land";
  rot = land && P;
  LW = rot ? H : W;
  LH = rot ? W : H;
  app.style.cssText = rot ? `width:${LW}px;height:${LH}px;transform:translate(${W}px,0) rotate(90deg)` : "";
  cls.add("touch");
  cls.toggle("land", land);
  cls.toggle("home", !land);
  cls.toggle("side", !land && !P);
  if (land) {
    const k = Math.min((LW - 52) / 1920, LH / 984);
    place(k, (LW - 52 - 1920 * k) / 2, (LH - 984 * k) / 2);
  } else {
    const k = (P ? W : W * 0.5) / 1920;
    place(k, 0, 0);
    app.style.setProperty("--sw", 1920 * k + "px");
    app.style.setProperty("--sh", 984 * k + "px");
    app.style.setProperty("--rz", Math.min(1.1, ((P ? W : W * 0.5) - 32) / 480));
  }
}
/* saat #app diputar 90 derajat, ukuran dan koordinat sentuh dikembalikan ke arah slide */
function lbox(el) {
  const r = el.getBoundingClientRect();
  if (!rot) return r;
  const left = r.top,
    top = innerWidth - r.right,
    width = r.height,
    height = r.width;
  return { left, top, width, height, x: left, y: top, right: left + width, bottom: top + height };
}
for (const t of ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerover"])
  addEventListener(
    t,
    (e) => {
      if (!rot) return;
      const x = e.clientY,
        y = innerWidth - e.clientX;
      for (const [k, v] of [
        ["clientX", x],
        ["pageX", x],
        ["clientY", y],
        ["pageY", y],
      ])
        Object.defineProperty(e, k, { value: v });
    },
    true,
  );
function setMode(m) {
  if (!TOUCH) return;
  mode = m;
  $$(".vw.big").forEach((v) => big(v, false));
  bigText(false);
  ov(false);
  showTip();
  fit();
  mark();
  $$(".seg", S[cur]).forEach(thumb);
}
const pushLand = () => {
  try {
    if (!history.state?.land) history.pushState({ land: 1 }, "");
  } catch (e) {}
};
async function toLand() {
  pushLand();
  // Android bisa mengunci arah layar. Bila tidak bisa (iPhone), setMode memutar tampilan lewat CSS.
  try {
    await Promise.race([
      document.documentElement.requestFullscreen().then(() => screen.orientation.lock("landscape")),
      new Promise((r) => setTimeout(r, 900)),
    ]);
  } catch (e) {}
  setMode("land");
}
function toHome() {
  if (mode === "home") return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  setMode("home");
  try {
    if (history.state?.land) history.back();
  } catch (e) {}
}
addEventListener("popstate", () => {
  if (mode === "land") toHome();
});
addEventListener("resize", () => {
  const P = innerHeight > innerWidth;
  if (TOUCH && P !== wasP) {
    wasP = P;
    if (!P && mode === "home") {
      pushLand();
      return setMode("land");
    }
    if (P && mode === "land") return toHome();
  }
  fit();
});
/* ---- keterangan saat kursor diarahkan ---- */
const tip = $("#tip");
let tipOn = false;
function showTip(e, h) {
  if (!h) {
    tip.classList.remove("on");
    return;
  }
  tip.innerHTML = h;
  tip.classList.add("on");
  const w = tip.offsetWidth,
    H = tip.offsetHeight;
  let x = e.clientX + 22,
    y = e.clientY + 22;
  if (x + w > LW - 12) x = e.clientX - w - 18;
  if (y + H > LH - 12) y = e.clientY - H - 18;
  tip.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`;
}
const card = (t, b, s) => `<b>${t}</b>${b ? `<span>${b}</span>` : ""}${s ? `<i>${s}</i>` : ""}`;
const partInfo = (k, ref) => {
  const v = INFO.find((i) => i[0].test(k));
  return v ? card((ref ? ref + " " : "") + v[1], v[2], v[3] || (ref ? k : "")) : ref ? card(ref, k) : "";
};
const netInfo = (n) => {
  const m = N0[BB[n] || n.replace(/ \(.*/, "").replace(/^\+/, "")];
  return m ? card(m[0], m[1]) : card(n);
};
for (const ev of ["pointermove", "pointerdown"])
  document.addEventListener(ev, (e) => {
    if (e.target.closest("canvas")) return;
    const p = e.target.closest("[data-k],[data-n],[data-l],[data-t]");
    if (!p) return showTip();
    let h = "";
    if (p.dataset.t) h = card(...p.dataset.t.split("|"));
    else if (p.dataset.l) h = card(...(LK[p.dataset.l] || [p.dataset.l]));
    else if (p.dataset.n) h = netInfo(p.dataset.n);
    else h = partInfo(p.dataset.k, p.dataset.ref);
    showTip(e, h);
  });
document.addEventListener("pointerover", (e) => {
  const w = e.target.closest(".w,.net,.lk");
  $$(".hotnet").forEach((x) => x.classList.remove("hotnet"));
  const sv = w && w.closest("svg");
  $$("svg.dim").forEach((x) => x !== sv && x.classList.remove("dim"));
  if (w) {
    const n = w.dataset.n;
    (n && n !== "sig" ? $$(`[data-n="${CSS.escape(n)}"]`, sv) : [w]).forEach((x) => x.classList.add("hotnet"));
    sv.classList.add("dim");
  }
});
/* ---- tab penjelasan ---- */
function tab(sl, i) {
  const b = $$(".seg.main button", sl),
    p = $$(".tabp", sl);
  if (!b[i]) return false;
  b.forEach((x, k) => {
    x.setAttribute("aria-selected", k === i);
  });
  p.forEach((x, k) => x.classList.toggle("on", k === i));
  sl.dataset.tab = i;
  const g = $(".seg.main", sl);
  thumb(g);
  const f = sl._tab;
  f && f(i);
  return true;
}
function thumb(g) {
  const a = $("[aria-selected=true]", g);
  if (!a) return;
  g.style.setProperty("--x", a.offsetLeft + "px");
  g.style.setProperty("--w", a.offsetWidth + "px");
}
S.forEach((sl, n) => {
  $$(".seg.main button", sl).forEach((b, i) => (b.onclick = () => tab(sl, i)));
  tab(sl, 0);
});
/* ---- navigasi ---- */
const bar = $("#prog");
S.forEach((s, i) => {
  const b = document.createElement("button");
  b.dataset.t = `${i + 1}. ${s.dataset.title}|${s.dataset.who}`;
  b.setAttribute("aria-label", `Slide ${i + 1}: ${s.dataset.title}`);
  b.onclick = () => go(i);
  bar.append(b);
  const l = document.createElement("button");
  l.innerHTML = `<em>${i + 1}</em><p>${s.dataset.title}<span>${s.dataset.who}</span></p>`;
  l.onclick = () => go(i);
  $("#hl").append(l);
  const o = document.createElement("button");
  o.innerHTML = `<em>${i + 1}</em><b>${s.dataset.title}</b><span>${s.dataset.who}</span>`;
  o.onclick = () => {
    ov(false);
    go(i);
  };
  $("#ovg").append(o);
});
function mark() {
  $$("button", bar).forEach((b, i) => {
    b.classList.toggle("past", i < cur);
    b.setAttribute("aria-current", i === cur ? "true" : "false");
  });
  $("#num").textContent = `${cur + 1} / ${S.length}`;
  $$("#ovg button").forEach((b, i) => b.setAttribute("aria-current", i === cur));
  try {
    history.replaceState(history.state, "", "#" + (cur + 1));
  } catch (e) {}
  if (TOUCH) reader();
}
function go(n, dir) {
  n = Math.max(0, Math.min(S.length - 1, n));
  if (n === cur || busy) return;
  dir = dir || (n > cur ? 1 : -1);
  const a = S[cur],
    b = S[n];
  leave[cur] && leave[cur]();
  $$(".vw.big").forEach((v) => big(v, false));
  bigText(false);
  cur = n;
  tab(b, 0);
  b.classList.add("on");
  prep(n);
  mark();
  showTip();
  if (still()) {
    a.classList.remove("on");
    enter[n] && enter[n]();
    return;
  }
  busy = true;
  stage.dataset.dir = dir;
  a.classList.add("out");
  b.classList.add("in");
  const w = $("#wipe");
  w.classList.remove("run");
  void w.getBoundingClientRect();
  w.classList.add("run");
  enter[n] && enter[n]();
  setTimeout(() => {
    a.classList.remove("on", "out");
    b.classList.remove("in");
    busy = false;
  }, 780);
}
function step(d) {
  if (busy) return;
  const s = S[cur],
    t = +(s.dataset.tab || 0) + d,
    n = $$(".seg.main button", s).length;
  if (t >= 0 && t < n) return tab(s, t);
  go(cur + d, d);
}
/* ---- isi slide versi baca untuk layar potret ---- */
function reader() {
  const s = S[cur],
    h = $("#home");
  $("h2", h).textContent = $("h1,h2", s).textContent;
  $(".by", h).textContent = s.dataset.who;
  const rd = $(".rd", h);
  rd.innerHTML = "";
  const p = $(".panel:not(.full .panel)", s),
    L = p ? $$(".seg.main button", p).map((b) => b.textContent) : [];
  const put = (t, el) => {
    const x = document.createElement("section");
    if (t) {
      const a = document.createElement("h3");
      a.textContent = t;
      x.append(a);
    }
    const c = el.cloneNode(true);
    [c, ...$$("[id]", c)].forEach((e) => e.removeAttribute("id"));
    x.append(c);
    rd.append(x);
  };
  $$(".crew,.sup", s).forEach((e) => put("", e));
  p && $$(".tabp", p).forEach((t, i) => put(L[i], t));
  const r = $(".rail", s);
  r && put("Kaitan dengan CD-1, CD-2, dan CD-3", r);
  $(".note.more", h).textContent = p || s.matches(".cover") ? "" : "Isi lengkap slide ini lebih nyaman dibaca dalam mode landscape.";
  h.scrollTop = 0;
  $$(".pos").forEach((e) => (e.textContent = `${cur + 1}/${S.length}`));
  $$("#hl button").forEach((b, i) => b.setAttribute("aria-current", i === cur));
  $("#aa").disabled = !p || !!s.querySelector(".wide .panel");
}
function bigText(v) {
  const p = $(".panel", S[cur]);
  if (!p) return;
  v = v ?? !p.classList.contains("big");
  p.classList.toggle("big", v);
  $("#aa").setAttribute("aria-pressed", v);
  const g = $(".seg.main", p);
  g && thumb(g);
}
function fs() {
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
}
document.addEventListener("fullscreenchange", () => {
  const f = !!document.fullscreenElement;
  $("#fs").classList.toggle("act", f);
  $("#fs").dataset.t = f ? "Keluar layar penuh|Tombol F atau Esc" : "Layar penuh|Tombol F";
  if (TOUCH && !f && mode === "land") toHome();
  fit();
});
function ov(v) {
  const o = $("#ov");
  v = v ?? !o.classList.contains("on");
  o.classList.toggle("on", v);
  o.inert = !v;
  if (v) $$("#ovg button")[cur].focus();
}
function pause() {
  document.body.classList.toggle("still");
  const p = document.body.classList.contains("still");
  $("#pz").classList.toggle("act", p);
  $("#pz").dataset.t = (p ? "Jalankan animasi" : "Hentikan animasi") + "|Tombol A";
  $$("svg").forEach((s) => {
    try {
      p ? s.pauseAnimations() : s.unpauseAnimations();
    } catch (e) {}
  });
}
$("#pv").onclick = () => go(cur - 1);
$("#nx").onclick = () => go(cur + 1);
$("#fs").onclick = fs;
$("#gd").onclick = () => ov();
$("#pz").onclick = pause;
$("#ovx").onclick = () => ov(false);
$("#peek").onclick = $("#hb .go").onclick = toLand;
$("#hb .p").onclick = () => go(cur - 1);
$("#hb .n").onclick = () => go(cur + 1);
$("#rl .x").onclick = toHome;
$("#rl .g").onclick = () => ov();
$("#rl .p").onclick = () => step(-1);
$("#rl .n").onclick = () => step(1);
$("#aa").onclick = () => bigText();
addEventListener("keydown", (e) => {
  if (e.target.matches("input") && /Arrow/.test(e.key)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "Escape") {
    $$(".vw.big").forEach((v) => big(v, false));
    return ov(false);
  }
  if ($("#ov").classList.contains("on") && /Enter| /.test(k)) return;
  if (k === " " && e.target.matches("button")) return;
  if (k === "ArrowRight" || k === "PageDown" || k === " ") {
    e.preventDefault();
    e.shiftKey ? go(cur + 1) : step(1);
  } else if (k === "ArrowLeft" || k === "PageUp") {
    e.preventDefault();
    e.shiftKey ? go(cur - 1) : step(-1);
  } else if (k === "ArrowDown") go(cur + 1);
  else if (k === "ArrowUp") go(cur - 1);
  else if (k === "Home") go(0);
  else if (k === "End") go(S.length - 1);
  else if (/^f$/i.test(k)) fs();
  else if (/^g$/i.test(k)) ov();
  else if (/^a$/i.test(k)) pause();
});
let tx = null;
addEventListener(
  "touchstart",
  (e) => {
    const t = e.touches[0];
    tx =
      e.touches.length > 1 || (visualViewport?.scale || 1) > 1.05 || e.target.closest("canvas,input,.v-svg,.fx")
        ? null
        : [t.clientX, t.clientY];
  },
  { passive: true },
);
addEventListener(
  "touchend",
  (e) => {
    if (!tx) return;
    const t = e.changedTouches[0];
    let a = t.clientX - tx[0],
      b = t.clientY - tx[1];
    tx = null;
    if (rot) [a, b] = [b, -a];
    if (Math.abs(a) > 60 && Math.abs(a) > 1.5 * Math.abs(b)) {
      const d = a < 0 ? 1 : -1;
      mode === "home" && TOUCH ? go(cur + d) : step(d);
    }
  },
  { passive: true },
);
/* ---- gambar rangkaian: zoom dan geser ---- */
function pan(box, svg) {
  if (svg._pz) return;
  svg._pz = 1;
  const v0 = svg.getAttribute("viewBox").split(/\s+/).map(Number);
  let v = [...v0];
  const set = () => svg.setAttribute("viewBox", v.join(" "));
  const zoom = (f, cx, cy) => {
    const w = Math.min(v0[2], Math.max(v0[2] / 9, v[2] * f)),
      r = w / v[2];
    v = [cx - (cx - v[0]) * r, cy - (cy - v[1]) * r, w, v[3] * r];
    cl();
  };
  const cl = () => {
    v[0] = Math.min(v0[0] + v0[2] - v[2] * 0.5, Math.max(v0[0] - v[2] * 0.5, v[0]));
    v[1] = Math.min(v0[1] + v0[3] - v[3] * 0.5, Math.max(v0[1] - v[3] * 0.5, v[1]));
    if (v[2] >= v0[2] * 0.999) v = [...v0];
    set();
  };
  const pt = (e) => {
    const b = lbox(svg),
      s = Math.min(b.width / v[2], b.height / v[3]);
    return { x: v[0] + (e.clientX - b.left - (b.width - v[2] * s) / 2) / s, y: v[1] + (e.clientY - b.top - (b.height - v[3] * s) / 2) / s };
  };
  svg.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const p = pt(e);
      zoom(e.deltaY > 0 ? 1.18 : 0.85, p.x, p.y);
    },
    { passive: false },
  );
  let d = null;
  const fg = new Map(),
    span = () => {
      const [a, b] = [...fg.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
  let sp = 0;
  svg.addEventListener("pointerdown", (e) => {
    fg.set(e.pointerId, { x: e.clientX, y: e.clientY });
    d = fg.size > 1 ? null : pt(e);
    if (fg.size === 2) sp = span();
    svg.setPointerCapture(e.pointerId);
    svg.classList.add("grab");
  });
  svg.addEventListener("pointermove", (e) => {
    if (fg.has(e.pointerId)) fg.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fg.size === 2) {
      const n = span(),
        [a, b] = [...fg.values()],
        m = pt({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
      zoom(sp / n, m.x, m.y);
      sp = n;
      return;
    }
    if (!d || v[2] >= v0[2] * 0.999) return;
    const p = pt(e);
    v[0] += d.x - p.x;
    v[1] += d.y - p.y;
    cl();
  });
  const up = (e) => {
    fg.delete(e.pointerId);
    d = null;
    svg.classList.remove("grab");
  };
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("dblclick", () => {
    v = [...v0];
    set();
  });
  svg._zoom = (f) => (f ? zoom(f, v[0] + v[2] / 2, v[1] + v[3] / 2) : ((v = [...v0]), set()));
}
function mount(host, key) {
  if (host.dataset.has === key) return;
  host.dataset.has = key;
  if (ART.bb[key]) host.innerHTML = ART.bb[key];
  else {
    const j = ART.sch[key].j;
    let o = '<g class="ov">';
    for (const n in j.flow) {
      const g = n === "GND";
      const d = j.flow[n].map((s) => `M${s[0]} ${s[1]}L${s[2]} ${s[3]}`).join("");
      o += `<g class="net${g ? " gnd" : /^(5V|3V3|V12|PV|BAT|LOAD|VIN|AC|PSU|PLN|RPI|\+5V)/.test(n) ? " pwr" : ""}" data-n="${n}"><path class="hit" d="${d}"/>${g ? "" : `<path class="fl" d="${d}"/>`}</g>`;
    }
    for (const c of j.comp) {
      const [b0, b1, b2, b3] = c.b;
      o += `<rect class="cp" x="${b0 - 0.6}" y="${b1 - 0.6}" width="${b2 - b0 + 1.2}" height="${b3 - b1 + 1.2}" rx="1" data-k="${c.v}" data-ref="${c.r}"/>`;
    }
    host.innerHTML = ART.sch[key].s.replace("<!--OV-->", o + "</g>");
  }
  pan(host, $("svg", host));
}
/* ---- penampil rangkaian ---- */
const pcbs = [];
function big(el, v) {
  v = v ?? !el.classList.contains("big");
  el.classList.toggle("big", v);
  const b = $(".bg", el);
  b.setAttribute("aria-pressed", v);
  b.textContent = v ? "Kembali ke slide" : "Perbesar gambar";
}
function viewer(el) {
  const sl = el.closest(".slide"),
    n = S.indexOf(sl),
    cfg = JSON.parse(el.dataset.v);
  let mode = Object.keys(cfg)[0],
    node = el.dataset.node || "A";
  const views = $(".views", el),
    hint = $(".hint", el);
  const segs = $$(".seg", el);
  function draw() {
    segs.forEach((g) => {
      $$("button", g).forEach((b) => b.setAttribute("aria-selected", (b.dataset.m || b.dataset.nd) === (b.dataset.m ? mode : node)));
      thumb(g);
    });
    const c = cfg[mode];
    $$(":scope>div", views).forEach((v) => v.classList.toggle("on", v.dataset.m === mode));
    const v = $(`:scope>[data-m="${mode}"]`, views);
    if (typeof c === "object") {
      mount(v, c[node] || c.A);
    }
    const nd = $(".seg[data-g=node]", el);
    if (nd) nd.style.visibility = (typeof c === "object" && c.A && c.B) || c === "pcb" || c === "bal" ? "" : "hidden";
    const z = $(".zm", el);
    if (z) z.style.display = typeof c === "object" ? "" : "none";
    const x = $(".xp", el);
    if (x) x.style.display = c === "pcb" ? "" : "none";
    hint.textContent =
      c === "pcb"
        ? (TOUCH ? "Sentuh" : "Arahkan kursor ke") + " komponen, seret untuk memutar"
        : typeof c === "object"
          ? TOUCH
            ? "Sentuh komponen atau kabel, cubit untuk memperbesar"
            : "Arahkan kursor ke komponen atau kabel, gulir untuk memperbesar"
          : hint.dataset.d || "";
    el._node = node;
    el._mode = mode;
    if (c === "pcb") el._pcb();
    el._draw && el._draw(mode, node);
  }
  el.addEventListener("click", (e) => {
    const b = e.target.closest(".seg button");
    if (b && !b.closest(".main")) {
      b.dataset.m ? (mode = b.dataset.m) : (node = b.dataset.nd);
      draw();
    }
    if (e.target.closest(".bg")) {
      big(el);
    }
    const z = e.target.closest(".zm button");
    if (z) {
      const s = $(".views>.on svg", el);
      s && s._zoom(+z.dataset.z);
    }
  });
  el._pcb = () => {
    const h = $("[data-m=pcb]", views);
    if (!el.api) {
      el.api = SC.pcb(h, ART.pcb, ART.tex, (c, e) => showTip(e, c ? partInfo(c.v, c.r) : ""));
      el.api.lab = (k, b, cur) => {
        const L = $$("[data-ly]", h);
        L.forEach((x) => {
          x.style.opacity = k > 0.6 ? 1 : 0;
        });
      };
      const x = $(".xp", el);
      x &&
        (x.onclick = () => {
          const v = x.getAttribute("aria-pressed") !== "true";
          x.setAttribute("aria-pressed", v);
          x.textContent = v ? "Rakit kembali" : "Buka lapisan";
          el.api.explode(v);
        });
    }
    el.api.set(node);
  };
  el._tick = (t) => {
    if (mode === "pcb" && el.api) el.api(t);
  };
  el._draw0 = draw;
  return draw;
}
const VW = $$(".vw").map((e) => [S.indexOf(e.closest(".slide")), e, viewer(e)]);
const done = {};
function prep(n) {
  VW.forEach((v) => v[0] === n && v[2]());
  $$(".seg", S[n]).forEach(thumb);
  if (done[n]) return;
  done[n] = 1;
  SIM[n + 1] && SIM[n + 1](S[n], n);
}
function frame(now) {
  const t = (now - T0) / 1000;
  loops[cur] && loops[cur](t);
  VW.forEach((v) => v[0] === cur && v[1]._tick(t));
  requestAnimationFrame(frame);
}
