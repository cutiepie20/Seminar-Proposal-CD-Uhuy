const SC = (() => {
  const { OrbitControls, RoomEnvironment } = THREE;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("still");
  function base(host, { fov = 32, pos, target = [0, 0, 0], min = 10, max = 600, env = true }) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(r.domElement);
    const s = new THREE.Scene(),
      cam = new THREE.PerspectiveCamera(fov, 1, 0.5, 3000);
    cam.position.set(...pos);
    if (env) {
      const p = new THREE.PMREMGenerator(r);
      s.environment = p.fromScene(new RoomEnvironment(), 0.04).texture;
      s.environmentIntensity = 0.55;
    }
    const sun = new THREE.DirectionalLight(0xffffff, 2.1);
    s.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0xb9c7d8, 0.9));
    const c = new OrbitControls(cam, r.domElement);
    c.target.set(...target);
    c.enableDamping = true;
    c.minDistance = min;
    c.maxDistance = max;
    c.maxPolarAngle = 1.5;
    c.enablePan = false;
    c.update();
    let w = 0,
      h = 0;
    const size = () => {
      const k = +document.getElementById("stage").dataset.k;
      const W = Math.round(host.offsetWidth * k),
        H = Math.round(host.offsetHeight * k);
      if (W && H && (W !== w || H !== h)) {
        w = W;
        h = H;
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        r.setSize(W, H, false);
        cam.aspect = W / H;
        cam.updateProjectionMatrix();
      }
    };
    const lab = (o, el) => {
      const v = o.clone().project(cam);
      el.style.left = (v.x * 0.5 + 0.5) * 100 + "%";
      el.style.top = (-v.y * 0.5 + 0.5) * 100 + "%";
      el.style.visibility = v.z > 1 ? "hidden" : "";
    };
    return {
      r,
      s,
      cam,
      c,
      sun,
      size,
      lab,
      host,
      render() {
        r.render(s, cam);
      },
    };
  }
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o));
  function mesh(g, m, x = 0, y = 0, z = 0, p) {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p && p.add(o);
    return o;
  }
  const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (r, h, m, x, y, z, p, n = 40) => mesh(new THREE.CylinderGeometry(r, r, h, n), m, x, y, z, p);
  function shadowBox(b, k, d = k * 2) {
    Object.assign(b.sun.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: 1, far: d * 3 });
    b.sun.castShadow = true;
    b.sun.shadow.mapSize.set(2048, 2048);
    b.sun.shadow.bias = -0.0006;
    b.sun.shadow.normalBias = 0.05;
    b.sun.shadow.radius = 4;
  }

  /* ---------- medan: sumber, penampungan, jalur jalan kaki, tautan LoRa ---------- */
  function terrain(host) {
    const b = base(host, { fov: 30, pos: [-6, 38, 58], target: [0, 2.2, 0], min: 35, max: 95 });
    b.sun.position.set(-26, 40, 16);
    shadowBox(b, 36, 40);
    const A = [-19, -6],
      B = [19, 4];
    const hf = (x, z) => {
      const g = (cx, cz, r, a) => a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
      let h =
        g(-22, -10, 11, 11) +
        g(-6, -15, 9, 6.5) +
        g(3, -4, 6.5, 3.6) +
        g(10, -14, 8, 5) +
        g(-10, 9, 8, 3.2) +
        g(6, 12, 7, 2.4) +
        0.35 * Math.sin(x * 0.7) * Math.cos(z * 0.6) +
        1;
      const flat = (p, r, v) => {
        const d = Math.hypot(x - p[0], z - p[1]),
          k = Math.min(1, Math.max(0, (d - r) / 3));
        h = v + (h - v) * k * k * (3 - 2 * k);
      };
      flat(A, 2.6, 7.2);
      flat(B, 3.4, 1.38);
      return h;
    };
    const N = 220,
      g = new THREE.PlaneGeometry(58, 36, N, Math.round(N * 0.62));
    g.rotateX(-Math.PI / 2);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, hf(P.getX(i), P.getZ(i)));
    g.computeVertexNormals();
    const m = M(0xffffff, { roughness: 0.95 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float k=vW.y/.55; float f=abs(fract(k-.5)-.5)/fwidth(k); float mj=abs(fract(k/5.-.5)-.5)/fwidth(k/5.);
      vec3 c=mix(vec3(.80,.89,.98),vec3(.97,.985,1.),smoothstep(0.,9.,vW.y));
      c=mix(vec3(.45,.68,.93),c,smoothstep(.6,1.6,f)); c=mix(vec3(.10,.45,.88),c,smoothstep(1.,2.2,mj)); diffuseColor.rgb=c;`,
      );
    };
    const t = new THREE.Mesh(g, m);
    t.receiveShadow = true;
    t.castShadow = true;
    b.s.add(t);
    const skirt = box(58, 1.2, 36, M(0xe6eef7, { roughness: 0.9 }), 0, -0.4, 0, b.s);
    skirt.castShadow = false;
    const at = (p, dy = 0) => V(p[0], hf(...p) + dy, p[1]);
    // curug: tirai air + kolam
    const wt = new THREE.CanvasTexture(
      (() => {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 128;
        const x = c.getContext("2d");
        x.fillStyle = "#5BB4FF";
        x.fillRect(0, 0, 64, 128);
        for (let i = 0; i < 46; i++) {
          x.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`;
          x.fillRect(Math.random() * 64, Math.random() * 128, 1.5, 14 + Math.random() * 30);
        }
        return c;
      })(),
    );
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const fall = mesh(new THREE.PlaneGeometry(2.3, 4.4), new THREE.MeshBasicMaterial({ map: wt }), A[0] - 2.1, 9.3, A[1] - 1.4, b.s);
    fall.rotation.set(-0.16, 0.9, 0);
    fall.castShadow = false;
    cyl(1.7, 0.25, M(0x0a84ff, { roughness: 0.12 }), A[0] - 1, 7.3, A[1] + 0.3, b.s);
    const mast = (p, dx, dz) => {
      const q = at(p);
      const G = new THREE.Group();
      G.position.set(q.x + dx, q.y, q.z + dz);
      b.s.add(G);
      cyl(0.09, 4.4, M(0x4a5563, { metalness: 0.6 }), 0, 2.2, 0, G);
      cyl(0.14, 1, M(0xe31b23), 0, 4.8, 0, G);
      box(1, 0.9, 0.5, M(0xffffff), 0, 1.7, 0.3, G);
      const pv = box(2.3, 0.1, 1.5, M(0x143a78, { roughness: 0.2, metalness: 0.4 }), 0, 3.1, 0.55, G);
      pv.rotation.x = 0.5;
      return V(G.position.x, G.position.y + 5.2, G.position.z);
    };
    const a = mast(A, 1.6, 0.8),
      bb = mast(B, -1.7, 0);
    cyl(1.3, 2.2, M(0x2f9bff, { roughness: 0.35 }), B[0] + 1.1, hf(...B) + 1.1, B[1] - 0.6, b.s);
    cyl(1.35, 0.18, M(0xffffff), B[0] + 1.1, hf(...B) + 2.25, B[1] - 0.6, b.s);
    for (const [x, z, w] of [
      [15, 9, 1.5],
      [22, 9, 1.8],
      [25, 3.4, 1.5],
      [19, 11.5, 1.4],
      [24, -3, 1.6],
    ]) {
      const y = hf(x, z);
      box(w, 1.1, w * 0.8, M(0xffffff), x, y + 0.5, z, b.s);
      const rf = mesh(new THREE.ConeGeometry(w * 0.8, 0.8, 4), M(0xe31b23, { roughness: 0.8 }), x, y + 1.45, z, b.s);
      rf.rotation.y = Math.PI / 4;
    }
    const tree = [M(0x9cc7f2, { roughness: 0.9 })];
    for (let i = 0; i < 120; i++) {
      const x = -27 + Math.random() * 54,
        z = -16 + Math.random() * 32;
      if (Math.hypot(x - A[0], z - A[1]) < 4.5 || Math.hypot(x - B[0], z - B[1]) < 7 || hf(x, z) < 1.7) continue;
      const s = 0.5 + Math.random() * 0.5;
      mesh(new THREE.ConeGeometry(0.55 * s, 1.9 * s, 7), tree[0], x, hf(x, z) + 0.9 * s, z, b.s);
    }
    // jalan kaki 2 km (kuning)
    const pk = [
      [-17.6, -4.6],
      [-20, 0],
      [-15, 4],
      [-19, 9.5],
      [-11, 12],
      [-5, 8],
      [-8, 3],
      [-1, 1.5],
      [2, 7],
      [7, 8.5],
      [8, 3],
      [13, 0.5],
      [17, 4.6],
    ].map((p) => at(p, 0.32));
    const path = new THREE.CatmullRomCurve3(pk);
    const pp = path.getSpacedPoints(260).map((p) => V(p.x, hf(p.x, p.z) + 0.24, p.z));
    const pc = new THREE.CatmullRomCurve3(pp);
    mesh(new THREE.TubeGeometry(pc, 500, 0.2, 8), M(0xffc400, { roughness: 0.6 }), 0, 0, 0, b.s);
    const walker = mesh(new THREE.SphereGeometry(0.62, 24, 16), M(0xe8a400), 0, 0, 0, b.s);
    // tautan LoRa langsung
    const mid = a.clone().add(bb).multiplyScalar(0.5);
    mid.y += 2.6;
    const link = new THREE.QuadraticBezierCurve3(a, mid, bb);
    mesh(
      new THREE.TubeGeometry(link, 80, 0.07, 8),
      new THREE.MeshBasicMaterial({ color: 0xe31b23, transparent: true, opacity: 0.45 }),
      0,
      0,
      0,
      b.s,
    ).castShadow = false;
    const pul = [0, 1, 2, 3].map(() =>
      mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe31b23 }), 0, 0, 0, b.s),
    );
    const L = [...host.querySelectorAll("[data-at]")],
      pos = {
        a: a.clone().add(V(0, 1.1, 0)),
        b: bb.clone().add(V(0, 1.1, 0)),
        link: link.getPoint(0.5).add(V(0, 1.3, 0)),
        path: pc.getPoint(0.44).add(V(0, -0.2, 2.3)),
      };
    return (t) => {
      b.size();
      const k = RM() ? 0.42 : (t / 26) % 1;
      walker.position.copy(pc.getPoint(1 - k)).add(V(0, 0.55, 0));
      pul.forEach((o, i) => o.position.copy(link.getPoint(RM() ? i / 4 + 0.1 : (t * 0.42 + i / 4) % 1)));
      if (!RM()) wt.offset.y = (t * 0.9) % 1;
      b.c.update();
      L.forEach((e) => b.lab(pos[e.dataset.at], e));
      b.render();
    };
  }

  /* ---------- PCB dari koordinat KiCad ---------- */
  function pcb(host, D, tex, onHover) {
    const b = base(host, { fov: 28, pos: [0, 188, 152], target: [0, 0, 4], min: 90, max: 420 });
    b.sun.position.set(-90, 190, 70);
    shadowBox(b, 125, 150);
    const root = new THREE.Group();
    b.s.add(root);
    const S = {};
    let cur = null,
      ex = 0,
      exT = 0,
      pick = [];
    const ray = new THREE.Raycaster(),
      mp = new THREE.Vector2(9, 9);
    const silver = M(0xd7dbe0, { metalness: 0.9, roughness: 0.28 }),
      gold = M(0xd8a93a, { metalness: 0.8, roughness: 0.35 }),
      black = M(0x17191c, { roughness: 0.55 }),
      white = M(0xf4f3ee, { roughness: 0.6 });
    const ld = new THREE.TextureLoader(),
      T = (u) => {
        const t = ld.load(u);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
    const label = (txt, w, h, bg, fg = "#fff", sub) => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = Math.round((512 * h) / w);
      const x = c.getContext("2d");
      x.fillStyle = bg;
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = fg;
      x.textAlign = "center";
      x.textBaseline = "middle";
      const L = txt.split("\n");
      const f = Math.min((c.height / (L.length + 0.6)) * 0.8, 780 / Math.max(...L.map((s) => s.length)));
      x.font = `600 ${f}px Geist,sans-serif`;
      L.forEach((s, i) => x.fillText(s, c.width / 2, c.height / 2 + (i - (L.length - 1) / 2) * f * 1.15));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return M(0xffffff, { map: t, roughness: 0.6 });
    };
    function build(n) {
      const d = D[n],
        G = new THREE.Group(),
        ox = -d.w / 2,
        oz = -d.h / 2;
      root.add(G);
      const rs = new THREE.Shape(),
        w = d.w / 2,
        h = d.h / 2;
      rs.moveTo(-w, -h);
      rs.lineTo(w, -h);
      rs.lineTo(w, h);
      rs.lineTo(-w, h);
      rs.closePath();
      const core = new THREE.Group(),
        top = new THREE.Group(),
        bot = new THREE.Group(),
        fcu = new THREE.Group(),
        bcu = new THREE.Group(),
        parts = new THREE.Group();
      G.add(core, top, bot, fcu, bcu, parts);
      box(d.w, 1.6, d.h, M(0xd9c98f, { roughness: 0.8 }), 0, -0.8, 0, core);
      const pl = (u, g, o = {}, flip) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h), M(0xffffff, Object.assign({ map: T(u), roughness: 0.35 }, o)));
        m.rotation.x = flip ? Math.PI / 2 : -Math.PI / 2;
        m.receiveShadow = true;
        g.add(m);
        return m;
      };
      pl(tex[n].top, top, { side: THREE.DoubleSide }).position.y = 0.05;
      pl(tex[n].topcu, fcu, { transparent: true, side: THREE.DoubleSide, roughness: 0.5 }).position.y = 0;
      pl(tex[n].botcu, bcu, { transparent: true, side: THREE.DoubleSide, roughness: 0.5 });
      pl(tex[n].bot, bot, {}, true).position.y = -1.65;
      fcu.visible = bcu.visible = false;
      for (const c of d.comp) {
        const [x0, y0, x1, y1] = c.b,
          cx = (x0 + x1) / 2 + ox,
          cz = (y0 + y1) / 2 + oz,
          W = x1 - x0,
          H = y1 - y0,
          g = new THREE.Group();
        g.position.set(cx, 0, cz);
        const f = c.f,
          hor = W >= H;
        if (/MountingHole/.test(f) || /DNP/.test(c.v)) continue;
        if (/ESP32/.test(f)) {
          const vert = H > W,
            l = vert ? H : W;
          const q = new THREE.Group();
          g.add(q);
          if (!vert) q.rotation.y = -Math.PI / 2; // antena ke -z
          for (const s of [-1, 1]) box(2.5, 8.5, l - 1, black, s * 11.4, 4.25, 0, q);
          box(27.6, 1.6, l + 9, black, 0, 9.3, -1.5, q);
          const z0 = -(l + 9) / 2 - 1.5;
          const cn = box(18, 3.1, 18.5, silver, 0, 11.6, z0 + 15.5, q);
          cn.material = [silver, silver, label("ESP32-S3\nWROOM-1 N16R8", 18, 18.5, "#cfd4da", "#333"), silver, silver, silver];
          box(18, 1, 6, M(0x23272d), 0, 10.6, z0 + 3, q);
          for (const s of [-1, 1]) box(8.5, 3.2, 7.5, silver, s * 6, 11.6, (l + 9) / 2 - 4, q);
          box(4, 1.6, 4, black, 0, 10.9, 8, q);
          box(3.4, 1.6, 3.4, black, 6, 10.9, 2, q);
        } else if (/INA219/.test(c.v)) {
          const ya = y0 - 19 + oz - cz,
            yb = y1 + 0.7 + oz - cz;
          box(W, 8.5, 2.5, black, 0, 4.25, 0, g);
          box(25, 1.6, yb - ya, M(0x1f2f86, { roughness: 0.4 }), 0, 9.3, (ya + yb) / 2, g);
          box(6.3, 0.7, 3.2, black, -1, 10.4, -9, g);
          box(3, 1.2, 5, black, 6, 10.7, -9, g);
          const tb = box(10, 8.5, 7, M(0x1b8f5a), 0, 14.2, ya + 4, g);
          for (const s of [-1, 1]) cyl(1.6, 0.4, silver, s * 2.5, 18.6, ya + 4, g);
          const l = box(20, 0.1, 4, label(c.v.replace("INA219 ", ""), 20, 4, "#1f2f86"), 0, 10.2, -3.4, g);
          l.castShadow = false;
        } else if (/E22/.test(c.v)) {
          const ya = y0 - 32.4 + oz - cz,
            yb = y1 + 0.4 + oz - cz;
          box(W, 8.5, 2.5, black, 0, 4.25, 0, g);
          box(21, 1.6, yb - ya, M(0x1d7a3b, { roughness: 0.45 }), 0, 9.3, (ya + yb) / 2, g);
          const l = box(16, 2.8, 18, silver, 0, 11.5, (ya + yb) / 2 - 1, g);
          l.material = [silver, silver, label("EBYTE\nE22-900T22D", 16, 18, "#d5d9de", "#333"), silver, silver, silver];
          const sm = cyl(3.1, 11, gold, 0, 11.5, ya - 3, g);
          sm.rotation.x = Math.PI / 2;
          const an = cyl(4, 34, black, 0, 11.5, ya - 24, g);
          an.rotation.x = Math.PI / 2;
        } else if (/TerminalBlock/.test(f)) {
          const m = M(0x1f9d63, { roughness: 0.55 });
          box(W, 10, H, m, 0, 5, 0, g);
          const n2 = 2;
          for (let i = 0; i < n2; i++) {
            const o = (i - 0.5) * 5.08;
            cyl(1.9, 0.5, silver, hor ? o : 0, 10.1, hor ? 0 : o, g);
            box(hor ? 3.4 : 0.6, 4, hor ? 0.6 : 3.4, black, hor ? o : cx < 0 ? -W / 2 : W / 2, 3, hor ? (cz > 0 ? H / 2 : -H / 2) : o, g);
          }
        } else if (/JST/.test(f)) {
          box(W, 1.2, H, white, 0, 0.6, 0, g);
          const t = 0.9;
          box(W, 7, t, white, 0, 3.5, -H / 2 + t / 2, g);
          box(W, 7, t, white, 0, 3.5, H / 2 - t / 2, g);
          box(t, 7, H, white, -W / 2 + t / 2, 3.5, 0, g);
          box(t, 7, H, white, W / 2 - t / 2, 3.5, 0, g);
          const k = +f.match(/1x0(\d)/)[1];
          for (let i = 0; i < k; i++) {
            const o = (i - (k - 1) / 2) * 2.5;
            box(0.64, 6, 0.64, silver, hor ? o : 0, 3.6, hor ? 0 : o, g);
          }
        } else if (/PinHeader_1x03/.test(f)) {
          box(W, 2.5, H, black, 0, 1.25, 0, g);
          for (let i = 0; i < 3; i++) box(0.64, 8, 0.64, gold, 0, 4.4, (i - 1) * 2.54, g);
          box(2.4, 6, 5, M(0xe31b23), 0, 5.6, -1.27, g);
        } else if (/R_Axial|D_DO/.test(f)) {
          const r = /DO-201/.test(f) ? 2.6 : /DO-15/.test(f) ? 1.8 : /DO-41/.test(f) ? 1.35 : /DO-35/.test(f) ? 1 : 1.25,
            L = Math.max(W, H),
            bl = /R_/.test(f) ? 6.3 : /201/.test(f) ? 9.5 : /DO-15/.test(f) ? 7.6 : /DO-41/.test(f) ? 5.2 : 4;
          const q = new THREE.Group();
          g.add(q);
          if (!hor) q.rotation.y = Math.PI / 2;
          const lead = cyl(0.3, L, silver, 0, r + 0.5, 0, q);
          lead.rotation.z = Math.PI / 2;
          const bd = cyl(r, bl, M(/R_/.test(f) ? 0x6fb7d8 : /DO-35/.test(f) ? 0xd9662b : 0x202226, { roughness: 0.4 }), 0, r + 0.5, 0, q);
          bd.rotation.z = Math.PI / 2;
          const bands = /R_/.test(f)
            ? {
                220: ["#d32", "#d32", "#111"],
                330: ["#f80", "#f80", "#111"],
                "1k": ["#742", "#111", "#111"],
                "10k": ["#742", "#111", "#111"],
                "18k": ["#742", "#888", "#111"],
              }[c.v] || ["#111", "#111", "#111"]
            : ["#ddd"];
          bands.forEach((col, i) => {
            const o = cyl(r * 1.03, /R_/.test(f) ? 0.6 : 0.9, M(col), /R_/.test(f) ? -1.9 + i * 1.25 : -bl / 2 + 1.2, r + 0.5, 0, q);
            o.rotation.z = Math.PI / 2;
          });
        } else if (/C_Disc/.test(f)) {
          const o = mesh(new THREE.SphereGeometry(2.5, 24, 16), M(0xd98a2b, { roughness: 0.6 }), 0, 3.6, 0, g);
          o.scale.set(hor ? 1 : 0.42, 1, hor ? 0.42 : 1);
          for (const s of [-1, 1]) box(0.5, 2.4, 0.5, silver, hor ? s * 2.3 : 0, 1, hor ? 0 : s * 2.3, g);
        } else if (/CP_Radial/.test(f)) {
          const r = W / 2,
            hh = r > 4.5 ? 16 : r > 3.5 ? 12 : 11;
          cyl(r * 0.97, hh, M(0x1c2733, { roughness: 0.35 }), 0, hh / 2 + 0.3, 0, g);
          cyl(r * 0.86, 0.1, silver, 0, hh + 0.4, 0, g);
        } else if (/LED/.test(f)) {
          const r = W / 2,
            m = M(/HIJAU/.test(c.v) ? 0x2ecc55 : 0xff3b30, {
              transparent: true,
              opacity: 0.88,
              roughness: 0.15,
              emissive: /HIJAU/.test(c.v) ? 0x14a53a : 0xc01810,
              emissiveIntensity: 0.5,
            });
          cyl(r, 1, m, 0, 1, 0, g);
          cyl(r * 0.86, r * 2, m, 0, 1.5 + r, 0, g);
          mesh(new THREE.SphereGeometry(r * 0.86, 24, 12, 0, 7, 0, Math.PI / 2), m, 0, 1.5 + r * 2, 0, g);
        } else if (/Buzzer/.test(f)) {
          cyl(6, 9.5, black, 0, 4.9, 0, g);
          cyl(1.2, 0.1, M(0x555555), 0, 9.7, 0, g);
        } else if (/TO-92/.test(f)) {
          const o = mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 24, 1, false, 0, Math.PI), black, 0, 4.3, 0, g);
          o.rotation.y = -Math.PI / 2;
          box(4.6, 4.6, 0.2, black, 0, 4.3, 0, g);
        } else if (/Fuse/.test(f)) {
          const q = new THREE.Group();
          g.add(q);
          if (!hor) q.rotation.y = Math.PI / 2;
          const L = Math.max(W, H);
          const gl = cyl(2.6, L - 4, M(0xffffff, { transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 5, 0, q);
          gl.rotation.z = Math.PI / 2;
          for (const s of [-1, 1]) {
            const e = cyl(2.7, 5, silver, s * (L / 2 - 3), 5, 0, q);
            e.rotation.z = Math.PI / 2;
            box(4, 5, 7, black, s * (L / 2 - 2.5), 2.5, 0, q);
          }
        } else if (/TestPoint/.test(f)) {
          cyl(0.8, 3, silver, 0, 1.5, 0, g);
        } else continue;
        g.traverse((o) => {
          if (o.isMesh) o.userData.g = g;
        });
        g.userData.c = c;
        parts.add(g);
      }
      return { G, core, top, bot, fcu, bcu, parts };
    }
    const el = b.r.domElement;
    for (const t of ["pointermove", "pointerdown"])
      el.addEventListener(t, (e) => {
        const r = lbox(el);
        mp.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
        hv(e);
      });
    el.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      hi(null);
      onHover(null);
    });
    let hot = null;
    function hi(g) {
      if (hot === g) return;
      if (hot) hot.position.y = 0;
      hot = g;
      if (hot) hot.position.y = 2.2;
    }
    function hv(e) {
      if (!cur || (exT > 0.02 && 0)) return;
      ray.setFromCamera(mp, b.cam);
      const h = ray.intersectObjects(cur.parts.children, true)[0];
      const g = h && h.object.userData.g;
      hi(g || null);
      onHover(g ? g.userData.c : null, e);
    }
    const api = (t) => {
      b.size();
      ex += (exT - ex) * (RM() ? 1 : 0.09);
      if (cur) {
        const k = ex;
        cur.parts.position.y = k * 62;
        cur.top.position.y = k * 34;
        cur.fcu.position.y = k * 14 + 0.02;
        cur.core.position.y = -k * 8;
        cur.bcu.position.y = -1.7 - k * 26;
        cur.bot.position.y = -k * 46;
        cur.fcu.visible = cur.bcu.visible = k > 0.03;
        root.position.y = -k * 16;
      }
      if (!RM() && auto) {
        root.rotation.y = Math.sin(t * 0.25) * 0.16;
      }
      b.c.update();
      b.render();
      if (api.lab) api.lab(ex, b, cur);
    };
    let auto = true;
    b.c.addEventListener("start", () => {
      auto = false;
    });
    api.set = (n) => {
      if (!S[n]) S[n] = build(n);
      for (const k in S) S[k].G.visible = k === n;
      cur = S[n];
      hi(null);
    };
    api.explode = (v) => {
      exT = v ? 1 : 0;
      b.cam.position.set(0, v ? 112 : 188, v ? 318 : 152);
    };
    return api;
  }

  /* ---------- katup tiga arah + servo ---------- */
  function valve(host, st) {
    const b = base(host, { fov: 28, pos: [88, 20, 312], target: [58, -30, 0], min: 160, max: 480 });
    b.sun.position.set(-60, 140, 120);
    shadowBox(b, 120, 160);
    const pvc = M(0xe9eef4, { roughness: 0.35 }),
      clear = new THREE.MeshPhysicalMaterial({
        color: 0xbfe0ff,
        transparent: true,
        opacity: 0.26,
        roughness: 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      brass = M(0xffc400, { roughness: 0.35, metalness: 0.25 }),
      blue = M(0x1565c0, { roughness: 0.45 }),
      blk = M(0x1b1d20);
    const G = b.s;
    const pipe = (r, l, x, y, ax, m = clear) => {
      const o = cyl(r, l, m, x, y, 0, G);
      if (ax === "x") o.rotation.z = Math.PI / 2;
      o.castShadow = m !== clear;
      return o;
    };
    pipe(5, 56, -46, 0, "x");
    pipe(5, 72, 54, 0, "x");
    pipe(5, 30, 0, -33, "y");
    for (const [x, y, a] of [
      [-19, 0, "x"],
      [19, 0, "x"],
      [0, -19, "y"],
      [-73, 0, "x"],
    ])
      pipe(7, 6, x, y, a, pvc);
    const body = mesh(
      new THREE.CylinderGeometry(17, 17, 20, 60, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: 0xffd24d,
        transparent: true,
        opacity: 0.32,
        roughness: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0,
      0,
      0,
      G,
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = false;
    const rot = new THREE.Group();
    G.add(rot); // rotor saluran T
    {
      const s = new THREE.Shape();
      s.absarc(0, 0, 15.5, 0, Math.PI * 2);
      const w = 4.6,
        h = new THREE.Path();
      const R = 15.6;
      h.moveTo(-R, -w);
      h.lineTo(R, -w);
      h.lineTo(R, w);
      h.lineTo(w, w);
      h.lineTo(w, R);
      h.lineTo(-w, R);
      h.lineTo(-w, w);
      h.lineTo(-R, w);
      h.closePath();
      const seg = (a0, a1) => {
        const q = new THREE.Shape();
        const n = 24,
          e = Math.asin(w / 15.5);
        q.moveTo(Math.cos(a0 + e) * 15.5, Math.sin(a0 + e) * 15.5);
        for (let i = 1; i <= n; i++) {
          const a = a0 + e + ((a1 - a0 - 2 * e) * i) / n;
          q.lineTo(Math.cos(a) * 15.5, Math.sin(a) * 15.5);
        }
        return q;
      };
      const add = (q) => {
        const g = new THREE.ExtrudeGeometry(q, { depth: 15, bevelEnabled: false });
        g.translate(0, 0, -7.5);
        mesh(g, brass, 0, 0, 0, rot);
      };
      const q1 = seg(0, Math.PI / 2);
      q1.lineTo(w, w);
      add(q1);
      const q2 = seg(Math.PI / 2, Math.PI);
      q2.lineTo(-w, w);
      add(q2);
      const q3 = seg(Math.PI, Math.PI * 2);
      add(q3);
    }
    const shaft = cyl(2.4, 16, M(0xffffff), 0, 0, -16, rot);
    shaft.rotation.x = Math.PI / 2;
    const dot = cyl(2, 1, M(0xe31b23), 0, 12.6, 7.9, rot);
    dot.rotation.x = Math.PI / 2;
    box(26, 5, 3, M(0xffffff), 0, 0, -13, rot);
    const sv = new THREE.Group();
    G.add(sv);
    sv.position.set(0, 6, -38);
    box(20, 40, 26, blue, 0, -6, 0, sv);
    box(20, 54, 2.6, blk, 0, -6, 7, sv);
    cyl(6, 5, blk, 0, -6, 14.6, sv).rotation.x = Math.PI / 2;
    // filter
    cyl(13, 40, M(0xeaf2fb, { transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }), 0, -68, 0, G);
    [0xf4f4f4, 0xffd24d, 0x4a5058, 0xd9c7a0].forEach((c, i) => cyl(11.6, 8, M(c, { roughness: 0.95 }), 0, -55 - i * 8.6, 0, G));
    cyl(14, 4, pvc, 0, -47, 0, G);
    cyl(14, 4, pvc, 0, -89, 0, G);
    pipe(5, 80, 53, -80, "x");
    cyl(5, 0.1, clear, 0, 0, 0, G);
    // penampungan
    const tk = cyl(
      24,
      96,
      new THREE.MeshPhysicalMaterial({
        color: 0x7cc0ff,
        transparent: true,
        opacity: 0.22,
        roughness: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      114,
      -46,
      0,
      G,
    );
    tk.castShadow = false;
    const lv = cyl(23, 60, M(0x0a84ff, { transparent: true, opacity: 0.55, roughness: 0.1 }), 114, -64, 0, G);
    lv.castShadow = false;
    const N = 210,
      pg = new THREE.SphereGeometry(1.5, 10, 8),
      pm = new THREE.MeshStandardMaterial({ roughness: 0.15 }),
      I = new THREE.InstancedMesh(pg, pm, N);
    I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    G.add(I);
    const rnd = [...Array(N)].map(() => [Math.random(), (Math.random() - 0.5) * 6.4, (Math.random() - 0.5) * 6.4]);
    const line = (pts) => {
      const c = new THREE.CurvePath();
      for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
      return c;
    };
    const pB = line([V(-74, 0, 0), V(90, 0, 0), V(96, -30, 0)]),
      pF = line([V(-74, 0, 0), V(0, 0, 0), V(0, -86, 0), V(0, -80, 0), V(74, -80, 0), V(96, -80, 0)]);
    const clean = new THREE.Color(0x0a84ff),
      sand = new THREE.Color(0xc9b27a),
      dirt = new THREE.Color(0x8a5a17),
      C = new THREE.Color(),
      mt = new THREE.Matrix4();
    let ang = st.pos ? Math.PI / 2 : 0;
    let last = 0;
    const ph = rnd.map((r) => r[0]);
    const L = [...host.querySelectorAll("[data-at]")],
      pos = { in: V(-52, 15, 0), servo: V(44, 34, -30), by: V(54, 13, 0), fil: V(-30, -64, 0), tank: V(114, -52, 30), rot: V(26, -24, 10) };
    return (t) => {
      b.size();
      const dt = Math.min(0.05, t - last || 0);
      last = t;
      const tg = st.pos ? Math.PI / 2 : 0;
      ang += (tg - ang) * (RM() ? 1 : Math.min(1, dt * 7));
      rot.rotation.z = Math.PI / 2 - ang; // 0 der = FILTRASI (kiri-bawah), 90 der = BYPASS (kiri-kanan)
      const cv = st.pos ? pB : pF,
        k = Math.min(1, Math.max(0, (st.ntu - 0.5) / 6));
      for (let i = 0; i < N; i++) {
        if (!RM()) ph[i] = (ph[i] + dt * 0.16 * (0.85 + rnd[i][1] * 0.03)) % 1;
        const p = cv.getPoint(ph[i]);
        const y = p.y;
        const vert = !st.pos && Math.abs(p.x) < 0.01;
        mt.makeTranslation(p.x + (vert ? rnd[i][1] : 0), p.y + (vert ? 0 : rnd[i][1] * 0.9), p.z + rnd[i][2] * 0.8);
        I.setMatrixAt(i, mt);
        const done = !st.pos && (p.x > 0 || y < -60);
        {
          const q = done ? k * 0.1 : k;
          q < 0.35 ? C.copy(clean).lerp(sand, q / 0.35) : C.copy(sand).lerp(dirt, Math.min(1, (q - 0.35) / 0.4));
        }
        I.setColorAt(i, C);
      }
      I.instanceMatrix.needsUpdate = true;
      I.instanceColor.needsUpdate = true;
      b.c.update();
      L.forEach((e) => b.lab(pos[e.dataset.at], e));
      b.render();
    };
  }

  return { terrain, pcb, valve };
})();
