const SIM = {};
const once = (sl, s) => $(s, sl);
const E = (t, a = {}, p) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", t);
  for (const k in a) e.setAttribute(k, a[k]);
  p && p.append(e);
  return e;
};
SIM[2] = (sl, n) => {
  const f = SC.terrain($(".gl", sl));
  loops[n] = f;
};
/* SDG: sorot tujuan terkait */
SIM[3] = (sl) => {
  const svg = $(".links", sl),
    hs = $$("[data-sdg]", sl),
    gs = $$("[data-goal]", sl);
  const M = { 6: [1, 2, 4, 6], 7: [5], 11: [3, 6] },
    col = { 6: "#0A84FF", 7: "#E8AD00", 11: "#E31B23" };
  const L = [];
  const draw = () => {
    const k = +stage.dataset.k,
      o = lbox(svg);
    svg.innerHTML = "";
    L.length = 0;
    for (const h of hs) {
      const s = +h.dataset.sdg,
        a = lbox(h);
      M[s].forEach((g, i) => {
        const b = lbox(gs[g - 1]);
        const x1 = (a.right - o.left) / k,
          y1 = (a.top + a.height / 2 - o.top) / k + (i - (M[s].length - 1) / 2) * 14,
          x2 = (b.left - o.left) / k,
          y2 = (b.top + b.height / 2 - o.top) / k + (s - 8) * 3;
        const mx = x1 + (x2 - x1) * (0.32 + 0.12 * i + (s === 7 ? 0.1 : 0));
        const d = `M${x1} ${y1}H${mx}V${y2}H${x2}`;
        const G = E("g", { class: "ln", "data-s": s, "data-g": g }, svg);
        E("path", { d, stroke: col[s], class: "bs" }, G);
        E("path", { d, class: "fl" }, G);
        L.push(G);
      });
    }
  };
  draw();
  const hl = (s, g) => {
    sl.classList.toggle("foc", !!(s || g));
    L.forEach((x) => x.classList.toggle("hi", (s && x.dataset.s == s) || (g && x.dataset.g == g)));
    hs.forEach((h) => h.classList.toggle("hi", h.dataset.sdg == s || (g && M[h.dataset.sdg].includes(+g))));
    gs.forEach((q) => q.classList.toggle("hi", q.dataset.goal == g || (s && M[s].includes(+q.dataset.goal))));
  };
  hs.forEach((h) => {
    h.onpointerenter = () => hl(h.dataset.sdg);
    h.onpointerleave = () => hl();
  });
  gs.forEach((h) => {
    h.onpointerenter = () => hl(0, h.dataset.goal);
    h.onpointerleave = () => hl();
  });
};
/* arsitektur */
SIM[6] = (sl) => {
  const h = $(".ovr", sl);
  h.innerHTML = ART.bb.over;
  const s = $("svg", h);
  sl._tab = (i) => {
    h.dataset.f = ["up", "dn", "pw"][i];
  };
  sl._tab(+sl.dataset.tab || 0);
};
/* servo valve */
SIM[8] = (sl, n) => {
  const st = { ntu: 1.4, pos: 1, on: 0, off: 0, stale: false };
  let f = null;
  const R = $("#ntu"),
    v = $(".ntuv", sl),
    ps = $(".vpos", sl),
    c1 = $(".c1", sl),
    c2 = $(".c2", sl),
    ch = $("#ntuc"),
    hist = [];
  let last = 0;
  const ui = () => {
    v.textContent = fmt(st.ntu);
    ps.textContent = st.pos ? "BYPASS 90°" : "FILTRASI 0°";
    ps.dataset.p = st.pos;
    c1.textContent = st.pos ? `${st.on} dari 2 sampel ≥ 3,0` : "–";
    c2.textContent = st.pos ? "–" : `${st.off} dari 2 sampel < 2,5`;
  };
  const draw = () => {
    const X = (i) => 8 + i * 7,
      Y = (q) => 92 - (q / 6) * 66;
    ch.innerHTML =
      `<text x="6" y="16" font-size="15" fill="#56606E">Riwayat sampel (NTU)</text><rect x="4" y="${Y(3)}" width="286" height="${Y(2.5) - Y(3)}" fill="#FFF1BF"/><line x1="4" x2="290" y1="${Y(3)}" y2="${Y(3)}" stroke="#E31B23" stroke-width="2"/><line x1="4" x2="290" y1="${Y(2.5)}" y2="${Y(2.5)}" stroke="#0A84FF" stroke-width="2"/><text x="296" y="${Y(3)}" font-size="16" font-weight="600" fill="#C2131B">3,0</text><text x="296" y="${Y(2.5) + 12}" font-size="16" font-weight="600" fill="#005FC4">2,5</text>` +
      hist.map((h, i) => `<circle cx="${X(i)}" cy="${Y(Math.min(6, h.n))}" r="3.2" fill="${h.p ? "#0A84FF" : "#E31B23"}"/>`).join("");
  };
  const sample = () => {
    if (st.stale) {
      st.pos = 0;
      st.on = st.off = 0;
    } else if (st.pos) {
      st.on = st.ntu >= 3 ? st.on + 1 : 0;
      if (st.on >= 2) {
        st.pos = 0;
        st.on = 0;
      }
    } else {
      st.off = st.ntu < 2.5 ? st.off + 1 : 0;
      if (st.off >= 2) {
        st.pos = 1;
        st.off = 0;
      }
    }
    hist.push({ n: st.ntu, p: st.pos });
    if (hist.length > 39) hist.shift();
    ui();
    draw();
  };
  R.oninput = () => {
    st.ntu = +R.value;
    ui();
  };
  const b = $("#stale");
  b.onclick = () => {
    st.stale = !st.stale;
    b.setAttribute("aria-pressed", st.stale);
    b.textContent = st.stale ? "Data pulih" : "Data kedaluwarsa";
  };
  ui();
  draw();
  const el = $(".vw", sl);
  loops[n] = (t) => {
    if (t - last > 1) {
      last = t;
      sample();
    }
    if (el._mode === "sim") {
      f = f || SC.valve($("[data-m=sim] .gl", sl), st);
      f(t);
    }
  };
  sl._st = st;
};
/* tautan LoRa */
SIM[9] = (sl) => {
  const d = $("#dist"),
    p = $("#ptx"),
    g = $("#prof"),
    PT = [10, 13, 17, 22],
    W = 1080,
    H = 380;
  const base = (q) => {
    const x = q;
    return (
      250 -
      150 * Math.exp(-Math.pow((x - 0.02) / 0.2, 2)) -
      52 * Math.exp(-Math.pow((x - 0.42) / 0.13, 2)) -
      38 * Math.exp(-Math.pow((x - 0.68) / 0.09, 2)) -
      16 * Math.exp(-Math.pow((x - 0.95) / 0.12, 2)) +
      62 * x
    );
  };
  function draw() {
    const D = +d.value / 1000,
      P = PT[+p.value],
      f = 922.125,
      E1 = P + 3 - 1,
      F = 32.44 + 20 * Math.log10(D) + 20 * Math.log10(f),
      pr = E1 - F + 2,
      m = pr + 147,
      r = 17.32 * Math.sqrt(D / ((4 * f) / 1000));
    $(".dv", sl).textContent = Math.round(D * 1000) + " m";
    $(".pv", sl).textContent = P + " dBm";
    const set = (k, v, bad) => {
      const e = $(`[data-o=${k}]`, sl);
      e.firstChild.textContent = v;
      e.classList.toggle("bad", !!bad);
    };
    set("eirp", fmt(E1, 0) + " dBm", E1 > 20);
    set("fspl", fmt(F) + " dB");
    set("prx", fmt(pr) + " dBm");
    set("mar", fmt(m) + " dB");
    set("r1", fmt(r) + " m");
    let gr = "M0 380";
    for (let i = 0; i <= 108; i++) gr += `L${i * 10} ${base(i / 108).toFixed(1)}`;
    gr += "L1080 380Z";
    const x1 = 46,
      x2 = 1034,
      y1 = base(x1 / W) - 70,
      y2 = base(x2 / W) - 70,
      cx = (x1 + x2) / 2,
      cy = (y1 + y2) / 2,
      len = Math.hypot(x2 - x1, y2 - y1) / 2,
      an = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
      ry = Math.min(95, r * 6.2);
    g.innerHTML = `<g transform="translate(${cx} ${cy}) rotate(${an})"><ellipse rx="${len}" ry="${ry}" fill="#0A84FF" opacity=".12"/><ellipse rx="${len}" ry="${ry}" fill="none" stroke="#0A84FF" stroke-width="2"/><ellipse rx="${len}" ry="${ry * 0.6}" fill="#FFC400" opacity=".28"/><line x1="0" y1="0" x2="0" y2="${-ry}" stroke="#1D1D1F" stroke-width="2"/></g>
  <path d="${gr}" fill="#E3EDF8" stroke="#7FA6CF" stroke-width="2.5"/>${[...Array(26)]
    .map((_, i) => {
      const q = 0.07 + i * 0.034;
      if (q > 0.93) return "";
      const y = base(q),
        h = 14 + ((i * 37) % 13);
      return `<path d="M${q * W} ${y + 2}l-8 0l8 ${-h}l8 ${h}z" fill="#8FB7E0"/>`;
    })
    .join("")}
  <path d="M${x1} ${y1}L${x2} ${y2}" stroke="#E31B23" stroke-width="3"/><path class="fl" style="stroke:#fff;stroke-width:3" d="M${x1} ${y1}L${x2} ${y2}"/>
  ${[
    [x1, y1, "Node A"],
    [x2, y2, "Node B"],
  ]
    .map(
      ([x, y, t], i) =>
        `<path d="M${x} ${y}v70" stroke="#1D1D1F" stroke-width="5"/><circle cx="${x}" cy="${y}" r="9" fill="#E31B23"/><text x="${x + (i ? -16 : 18)}" y="${y + (i ? 46 : -16)}" font-size="22" font-weight="600" text-anchor="${i ? "end" : "start"}" fill="#1D1D1F">${t}</text>`,
    )
    .join("")}
  <text x="${cx + 14}" y="${cy - ry - 14}" font-size="21" font-weight="600" fill="#005FC4">r₁ = ${fmt(r)} m di tengah lintasan</text><text x="${cx - 10}" y="${cy + ry + 16}" font-size="21" font-weight="600" text-anchor="end" fill="#6B5200">60% = ${fmt(r * 0.6)} m</text>`;
  }
  d.oninput = p.oninput = draw;
  draw();
  sl._draw = draw;
};
/* paket dan ACK */
SIM[10] = (sl, n) => {
  const F = [
    ["Header", 1, "0xA5, penanda awal paket"],
    ["ID node", 1, "0x01 untuk Node A"],
    ["Nomor urut", 2, "0–65535, mendeteksi paket hilang dan ganda"],
    ["Timestamp", 4, "Detik sejak epoch dari RTC"],
    ["Debit", 2, "L/menit × 100"],
    ["Level", 2, "cm"],
    ["Turbiditas", 2, "NTU × 10"],
    ["TDS", 2, "ppm"],
    ["Panel V, I", 4, "mV dan mA"],
    ["Aki V, I", 4, "mV dan mA"],
    ["I beban", 2, "mA"],
    ["Flag", 1, "Bit data tidak valid tiap besaran"],
    ["CRC-16", 2, "Pemeriksaan galat seluruh paket"],
  ];
  const c = [
    "#E31B23",
    "#E31B23",
    "#E31B23",
    "#E31B23",
    "#0A84FF",
    "#0A84FF",
    "#0A84FF",
    "#0A84FF",
    "#FFC400",
    "#FFC400",
    "#FFC400",
    "#1D1D1F",
    "#1D1D1F",
  ];
  $(".bytes", sl).innerHTML = F.map(
    (f, i) =>
      `<div style="flex:${f[1]};--c:${c[i]};--t:${c[i] === "#FFC400" ? "#1D1D1F" : "#fff"}" data-t="${f[0]}, ${f[1]} byte|${f[2]}"><b>${f[1]}</b><span>${f[0]}</span></div>`,
  ).join("");
  const s = $("#seq"),
    st = $(".seqs", sl),
    log = $(".led", sl);
  let mode = 1,
    t0 = 0,
    run = [];
  const plan = () =>
    mode
      ? [
          ["tx", "Paket 812, 29 byte"],
          ["ack", "ACK 812, 11 byte"],
        ]
      : [
          ["lost", "Paket 812"],
          ["wait", "Tunggu 2 s"],
          ["lost", "Kirim ulang 1"],
          ["wait", "Tunggu 2 s"],
          ["lost", "Kirim ulang 2"],
          ["wait", "Tunggu 2 s"],
          ["lost", "Kirim ulang 3"],
          ["buf", "Simpan di buffer lokal"],
        ];
  const y0 = 60,
    X1 = 190,
    X2 = 890;
  const start = (m) => {
    mode = m;
    t0 = -1;
    $$(".sq button", sl).forEach((b, i) => b.setAttribute("aria-selected", (i === 0) === !!m));
    thumb($(".sq", sl));
  };
  $$(".sq button", sl).forEach((b, i) => (b.onclick = () => start(i === 0)));
  loops[n] = (t) => {
    if (t0 < 0) t0 = t;
    const P = plan(),
      D = mode ? 1.5 : 0.8;
    let k = (t - t0) / D;
    const tot = P.length + (mode ? 1.2 : 2.4);
    if (k > tot) {
      t0 = t;
      k = 0;
    }
    if (still()) k = P.length;
    const gap = mode ? 130 : 34;
    let h = `<rect x="${X1 - 120}" y="4" width="240" height="42" rx="21" fill="#0A84FF"/><text x="${X1}" y="32" text-anchor="middle" font-size="21" font-weight="600" fill="#fff">Node A</text><rect x="${X2 - 120}" y="4" width="240" height="42" rx="21" fill="#0A84FF"/><text x="${X2}" y="32" text-anchor="middle" font-size="21" font-weight="600" fill="#fff">Node B</text><path d="M${X1} 46V360M${X2} 46V360" stroke="#B9C7D8" stroke-width="3"/>`;
    P.forEach((p, i) => {
      const q = Math.min(1, Math.max(0, k - i));
      if (q <= 0) return;
      const y = y0 + 34 + i * gap;
      if (p[0] === "tx" || p[0] === "ack" || p[0] === "lost") {
        const a = p[0] === "ack",
          l = p[0] === "lost",
          xa = a ? X2 : X1,
          xb = a ? X1 : X2,
          xe = xa + (xb - xa) * (l ? 0.62 : 1) * q,
          co = a ? "#1E9E4A" : l ? "#E31B23" : "#0A84FF";
        h += `<path d="M${xa} ${y}L${xe} ${y + (mode ? 18 * q : 7 * q)}" stroke="${co}" stroke-width="5" stroke-linecap="round"/><circle cx="${xe}" cy="${y + (mode ? 18 * q : 7 * q)}" r="${mode ? 11 : 8}" fill="${co}"/><text x="${mode ? 540 : X1 + 22}" y="${y - (mode ? 12 : 7)}" font-size="${mode ? 22 : 18}" text-anchor="${mode ? "middle" : "start"}" fill="#1D1D1F">${p[1]}</text>`;
        if (l && q === 1) h += `<path d="M${xe - 9} ${y - 2}l18 18m0-18l-18 18" stroke="#E31B23" stroke-width="5" stroke-linecap="round"/>`;
      } else
        h += `<path d="M${X1} ${y - 14}v${28 * q}" stroke="${p[0] === "buf" ? "#1D1D1F" : "#FFC400"}" stroke-width="11" stroke-linecap="round"/><text x="${X1 + 22}" y="${y + 7}" font-size="18" fill="#5B6472">${p[1]}</text>`;
    });
    s.innerHTML = h;
    const ok = mode && k >= 2,
      bad = !mode && k >= P.length;
    log.dataset.s = ok ? "g" : bad ? "r" : "";
    st.textContent = ok
      ? "LED hijau, Node B memeriksa CRC lalu membalas ACK"
      : bad
        ? "LED merah setelah 3 siklus berturut-turut tanpa ACK"
        : mode
          ? "Mengirim paket telemetri"
          : "Menunggu ACK, paling lama 2 s";
  };
  enter[n] = () => start(mode);
  t0 = -1;
};
/* neraca energi */
SIM[11] = (sl) => {
  const v = $(".vw", sl);
  v._draw = (m, nd) => {
    if (m !== "bal") return;
    const A = nd === "A",
      d = A ? [56, 42.7, 13.3, 40.4, "1,78", 12.0] : [130.2, 233.3, -103.1, 7.1, "9,72", 11.5];
    const K = 700 / 240,
      x = 250;
    $("#bal").innerHTML =
      [
        ["Energi surya", d[0], "#FFC400"],
        ["Kebutuhan 24 jam", d[1], "#0A84FF"],
      ]
        .map(
          (r, i) =>
            `<text x="${x - 22}" y="${74 + i * 92}" text-anchor="end" font-size="24" fill="#1D1D1F">${r[0]}</text><rect x="${x}" y="${40 + i * 92}" width="${r[1] * K}" height="54" rx="10" fill="${r[2]}"/><text x="${x + r[1] * K + 16}" y="${76 + i * 92}" font-size="26" font-weight="600" fill="#1D1D1F">${fmt(r[1])} Wh</text>`,
        )
        .join("") +
      (A
        ? `<rect x="${x + d[1] * K}" y="132" width="${d[2] * K}" height="54" rx="10" fill="none" stroke="#1E9E4A" stroke-width="3"/><text x="${x}" y="236" font-size="24" fill="#157A38" font-weight="600">Surplus +13,3 Wh/hari, tanpa PLN</text>`
        : `<rect x="${x + d[0] * K}" y="40" width="${103.1 * K}" height="54" rx="10" fill="#FBE3E4" stroke="#E31B23" stroke-width="3"/><path class="fl" style="stroke:#E31B23;stroke-width:4" d="M${x + 233.3 * K} 67H${x + d[0] * K + 8}"/><text x="${x + (d[0] + 52) * K}" y="30" font-size="21" text-anchor="middle" fill="#B5121A" font-weight="600">PLN 103,1 Wh</text><text x="${x}" y="236" font-size="24" fill="#B5121A" font-weight="600">Defisit −103,1 Wh/hari ditutup PLN selama 3,7–3,9 jam</text>`) +
      [
        ["Beban rata-rata", d[4] + " W"],
        ["Kapasitas efektif aki", fmt(d[5]) + " Ah"],
        ["Waktu cadangan", "±" + fmt(d[3]) + " jam"],
      ]
        .map(
          (q, i) =>
            `<g transform="translate(${20 + i * 350} 286)"><rect width="330" height="130" rx="20" fill="#fff" stroke="#DDE5EE" stroke-width="2"/><text x="24" y="44" font-size="22" fill="#5B6472">${q[0]}</text><text x="24" y="100" font-size="46" font-weight="600" fill="#1D1D1F">${q[1]}</text></g>`,
        )
        .join("");
  };
};
/* pengisian PLN */
SIM[12] = (sl, n) => {
  const st = { v: 12.35, r: 0, pln: 1, ton: 0, toff: 0, tp: 0, al: 0 },
    H = [];
  let last = 0,
    acc = 0;
  const C = $("#plnc"),
    ch = $(".chain", sl),
    b = $("#plnb");
  b.onclick = () => {
    st.pln ^= 1;
    b.setAttribute("aria-pressed", !st.pln);
    b.textContent = st.pln ? "Padamkan PLN" : "Nyalakan PLN";
  };
  const Y = (v) => 384 - ((v - 11) / 3.4) * 366;
  const tick = () => {
    // satu langkah = 1 s kendali, tegangan dipercepat
    if (st.r && st.pln) st.v += 0.028 + (14.4 - st.v) * 0.012;
    else st.v -= st.v > 12.6 ? 0.035 : 0.018;
    st.v = Math.max(11.05, st.v);
    const vp = st.pln ? 14.4 : 0,
      ip = st.r && st.pln ? 2.4 : 0;
    if (!st.r) {
      const c = st.v <= 11.8 && vp >= 14;
      st.ton = c ? st.ton + 1 : 0;
      if (st.ton >= 5 || (st.v <= 11.2 && st.pln)) {
        st.r = 1;
        st.ton = 0;
        st.toff = 0;
        st.tp = 0;
      }
    } else {
      if (ip < 0.1 && st.v < 13.8) {
        if (++st.tp >= 5) {
          st.r = 0;
          st.tp = 0;
        }
      } else st.tp = 0;
      st.toff = st.v >= 13.8 ? st.toff + 1 : 0;
      if (st.toff >= 5) {
        st.r = 0;
        st.toff = 0;
      }
    }
    st.al = st.v <= 11.2;
    H.push({ v: st.v, r: st.r && st.pln, p: st.pln });
    if (H.length > 150) H.shift();
  };
  const draw = () => {
    const X = (i) => 70 + i * 5.2;
    const L = (v, c, t) =>
      `<line x1="70" x2="862" y1="${Y(v)}" y2="${Y(v)}" stroke="${c}" stroke-width="2"/><text x="60" y="${Y(v) + 7}" font-size="19" text-anchor="end" fill="#1D1D1F">${fmt(v)}</text><text x="876" y="${Y(v) + 7}" font-size="19" font-weight="500" fill="${c === "#FFC400" ? "#7A5C00" : c}">${t}</text>`;
    let band = "",
      a = -1;
    H.forEach((h, i) => {
      if (h.r && a < 0) a = i;
      if ((!h.r || i === H.length - 1) && a >= 0) {
        band += `<rect x="${X(a)}" y="10" width="${X(i) - X(a)}" height="380" fill="#FFC400" opacity=".22"/>`;
        a = -1;
      }
    });
    C.innerHTML =
      band +
      L(14.2, "#5B6472", "XH-M604 putus 14,2 V") +
      L(13.8, "#1E8E45", "Relay padam 13,8 V") +
      L(11.8, "#FFC400", "Relay nyala 11,8 V") +
      L(11.2, "#E31B23", "Alarm 11,2 V") +
      `<polyline points="${H.map((h, i) => X(i) + "," + Y(h.v)).join(" ")}" fill="none" stroke="#0A84FF" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>` +
      (H.length ? `<circle cx="${X(H.length - 1)}" cy="${Y(st.v)}" r="9" fill="#0A84FF"/>` : "");
    ch.classList.toggle("live", !!st.pln);
    ch.classList.toggle("chg", !!(st.r && st.pln));
    $(".vb", sl).textContent = fmt(st.v, 2) + " V";
    const s = $(".rs", sl);
    s.textContent = st.r
      ? st.pln
        ? "Mengisi dari PLN"
        : `Arus PLN hilang, ${st.tp} s`
      : !st.pln
        ? "PLN padam, relay mati"
        : st.ton
          ? `Syarat nyala ${st.ton} s dari 5 s`
          : "Relay mati, aki dipakai";
    s.dataset.s = st.r && st.pln ? "y" : st.al || !st.pln ? "r" : "";
  };
  for (let i = 0; i < 120; i++) tick();
  draw();
  loops[n] = (t) => {
    if (still()) return;
    if (t - last > 0.09) {
      last = t;
      tick();
      draw();
    }
  };
};
/* prediksi */
SIM[14] = (sl) => {
  const p = [
      -1.1, -1.3, -1.4, -1.4, -1.2, -0.8, -0.2, 0.4, 0.9, 1.2, 1.3, 1.2, 0.9, 0.6, 0.4, 0.3, 0.2, 0.3, 0.5, 0.6, 0.3, -0.2, -0.6, -0.9,
    ],
    Q = 20,
    T = 0.05,
    C = $("#fc"),
    R = $("#hz"),
    o = $(".fco", sl);
  let sd = 7;
  const rn = () => {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647 - 0.5;
  };
  const act = [...Array(48)].map((_, i) => 18.2 + (i / 47) * 1.8 + p[i % 24] + rn() * 0.9);
  const X = (i) => 70 + i * (990 / 71),
    Y = (v) => 330 - ((v - 15) / 8) * 300;
  const draw = () => {
    const n = +R.value,
      f = (k) => Q + T * k + p[(k - 1) % 24];
    const v = f(n);
    let g = "";
    for (const y of [16, 18, 20, 22])
      g += `<line x1="70" x2="1060" y1="${Y(y)}" y2="${Y(y)}" stroke="#E3E9F0" stroke-width="2"/><text x="58" y="${Y(y) + 7}" font-size="19" text-anchor="end" fill="#5B6472">${y}</text>`;
    C.innerHTML =
      g +
      `<rect x="${X(47)}" y="20" width="${X(71) - X(47)}" height="318" fill="#0A84FF" opacity=".07"/><polyline points="${act.map((a, i) => X(i) + "," + Y(a)).join(" ")}" fill="none" stroke="#1D1D1F" stroke-width="4" stroke-linejoin="round"/><polyline points="${[...Array(24)].map((_, i) => X(48 + i) + "," + Y(act[24 + i])).join(" ")}" fill="none" stroke="#C9A100" stroke-width="3" /><polyline points="${X(47)},${Y(act[47])} ${[...Array(24)].map((_, i) => X(48 + i) + "," + Y(f(i + 1))).join(" ")}" fill="none" stroke="#0A84FF" stroke-width="5" stroke-linejoin="round"/><line x1="${X(47 + n)}" x2="${X(47 + n)}" y1="20" y2="338" stroke="#E31B23" stroke-width="2.5"/><circle cx="${X(47 + n)}" cy="${Y(v)}" r="10" fill="#E31B23"/><text x="${X(23)}" y="372" font-size="20" text-anchor="middle" fill="#5B6472">48 jam terakhir</text><text x="${X(59)}" y="372" font-size="20" text-anchor="middle" fill="#005FC4">24 jam ke depan</text>`;
    $(".hv", sl).textContent = n + " jam";
    const s = p[(n - 1) % 24];
    o.innerHTML = `Q<sub>p</sub> = 20 + 0,05 × ${n} ${s < 0 ? "−" : "+"} ${fmt(Math.abs(s))} = <b>${fmt(v, 2)} L/menit</b>`;
  };
  R.oninput = draw;
  draw();
};
prep(0);
const h0 = parseInt(location.hash.slice(1));
S[0].classList.add("on");
try {
  history.replaceState(null, "");
} catch (e) {}
if (TOUCH && innerWidth > innerHeight) {
  mode = "land";
  pushLand();
}
fit();
mark();
if (h0 > 1) go(h0 - 1);
requestAnimationFrame(frame);
