/* ============================================================
   DEFRIS.SYS — system flow background, terminal, nav, filters
   ============================================================ */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Motion-graphic background: 6 scenes ----------
     Network · Data rain · Terrain · Circuit · Globe · Metrics
     Scenes crossfade automatically; the buttons in the hero pick one. */
  const canvas = document.getElementById("flow");
  const ctx = canvas.getContext("2d");
  const TAU = Math.PI * 2;
  const HEX = "0123456789ABCDEF";
  const MONO = '"IBM Plex Mono", monospace';
  let W = 0, H = 0, T = 0;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const hexByte = () => HEX[(Math.random() * 16) | 0] + HEX[(Math.random() * 16) | 0];
  const COLORS = ["72,240,197", "57,207,255", "91,157,255", "161,139,255", "255,193,92", "240,122,203"];

  function measure(e) {
    e.segs = []; e.len = 0;
    for (let i = 1; i < e.pts.length; i++) {
      const l = Math.hypot(e.pts[i].x - e.pts[i - 1].x, e.pts[i].y - e.pts[i - 1].y);
      e.segs.push(l); e.len += l;
    }
  }
  function pointAt(e, d) {
    d = Math.max(0, Math.min(e.len, d));
    let i = 0;
    while (i < e.segs.length - 1 && d > e.segs[i]) { d -= e.segs[i]; i++; }
    const a = e.pts[i], b = e.pts[i + 1];
    const t = e.segs[i] ? d / e.segs[i] : 0;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  // a glowing packet with a fading tail travelling along a path
  function drawPacket(e, d, rev, rgb, head) {
    for (let k = 9; k >= 0; k--) {
      const dd = Math.max(0, d - k * 5);
      const p = pointAt(e, rev ? e.len - dd : dd);
      ctx.fillStyle = `rgba(${rgb},${(1 - k / 10) * 0.9})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, k === 0 ? (head || 2.8) : 2.3 * (1 - k / 13), 0, TAU); ctx.fill();
    }
    const h = pointAt(e, rev ? e.len - d : d);
    ctx.fillStyle = `rgba(${rgb},.18)`;
    ctx.beginPath(); ctx.arc(h.x, h.y, 9, 0, TAU); ctx.fill();
  }

  /* ---- Scene 1: network topology ---- */
  const NAMES = ["git", "ci", "build", "docker", "nginx", "api", "db", "k8s", "vpn", "dns", "ssh",
    "grafana", "prom", "vm", "lb", "fw", "cache", "repo", "pod", "nova", "deploy", "test", "log", "queue"];
  const net = {
    name: "Network", nodes: [], edges: [], packets: [],
    init() {
      const STEP = 130;
      this.nodes = []; this.edges = []; this.packets = [];
      const cols = Math.ceil(W / STEP) + 1, rows = Math.ceil(H / STEP) + 1;
      const target = Math.max(8, Math.round(cols * rows * 0.32));
      const taken = new Set();
      let tries = 0;
      while (this.nodes.length < target && tries++ < target * 10) {
        const c = Math.floor(rnd(0, cols)), r = Math.floor(rnd(0, rows)), key = c + "," + r;
        if (taken.has(key)) continue;
        taken.add(key);
        this.nodes.push({ x: c * STEP + STEP / 2, y: r * STEP + STEP / 2, name: Math.random() < 0.6 ? pick(NAMES) : "", pulse: 0, edges: [] });
      }
      const seen = new Set();
      this.nodes.forEach((a, i) => {
        const near = this.nodes.map((b, j) => ({ j, d: Math.abs(a.x - b.x) + Math.abs(a.y - b.y) }))
          .filter(o => o.j !== i && o.d < STEP * 3.6).sort((p, q) => p.d - q.d).slice(0, 2);
        near.forEach(o => {
          const key = Math.min(i, o.j) + "-" + Math.max(i, o.j);
          if (seen.has(key)) return;
          seen.add(key);
          const b = this.nodes[o.j];
          const mid = Math.random() < 0.5 ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
          const pts = (a.x === b.x || a.y === b.y) ? [a, b] : [a, mid, b];
          const e = { a: i, b: o.j, pts };
          measure(e);
          const idx = this.edges.push(e) - 1;
          a.edges.push(idx); b.edges.push(idx);
        });
      });
      const live = this.edges.length ? Math.min(48, Math.round(this.nodes.length * 1.35)) : 0;
      for (let k = 0; k < live; k++) {
        const e = pick(this.edges);
        this.packets.push({ e, rev: Math.random() < 0.5, d: rnd(0, e.len), v: rnd(70, 160), rgb: pick(COLORS) });
      }
    },
    step(dt) {
      for (const p of this.packets) {
        p.d += p.v * dt;
        if (p.d >= p.e.len) {
          const endIdx = p.rev ? p.e.a : p.e.b, end = this.nodes[endIdx];
          end.pulse = 1;
          let next = pick(end.edges);
          if (end.edges.length > 1) { let g = 0; while (this.edges[next] === p.e && g++ < 6) next = pick(end.edges); }
          p.e = this.edges[next]; p.rev = p.e.b === endIdx; p.d = 0;
        }
      }
      for (const n of this.nodes) n.pulse = Math.max(0, n.pulse - dt * 1.5);
    },
    draw() {
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(90,169,255,.2)";
      for (const e of this.edges) {
        ctx.beginPath();
        e.pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
        ctx.stroke();
      }
      ctx.font = "10px " + MONO;
      for (const n of this.nodes) {
        const s = 10;
        if (n.pulse > 0) {
          ctx.strokeStyle = `rgba(76,240,178,${n.pulse * 0.6})`;
          const g = s + (1 - n.pulse) * 16;
          ctx.strokeRect(n.x - g / 2, n.y - g / 2, g, g);
        }
        ctx.fillStyle = "#07101c"; ctx.fillRect(n.x - s / 2, n.y - s / 2, s, s);
        ctx.strokeStyle = `rgba(${n.pulse > 0.05 ? "76,240,178" : "90,169,255"},${0.5 + n.pulse * 0.5})`;
        ctx.lineWidth = 1.2; ctx.strokeRect(n.x - s / 2, n.y - s / 2, s, s);
        if (n.name) { ctx.fillStyle = "rgba(143,162,189,.6)"; ctx.fillText(n.name, n.x + 12, n.y + 3.5); }
      }
      for (const p of this.packets) drawPacket(p.e, p.d, p.rev, p.rgb);
    }
  };

  /* ---- Scene 2: data rain + streaming logs ---- */
  const LOGS = ["git push origin main", "build #482 passed", "docker compose up -d", "GET /api/health 200",
    "SYN → SYN/ACK → ACK", "kubectl rollout status", "prometheus: scrape ok", "wg0: handshake complete",
    "nginx: configuration reloaded", "pipeline: deploy ✓", "sast: 0 issues found", "systemctl status ssh"];
  const rain = {
    name: "Data rain", k: 0.85, cols: [], logs: [],
    init() {
      const cw = 24, n = Math.ceil(W / cw);
      this.cols = []; this.logs = [];
      for (let i = 0; i < n; i++) {
        if (Math.random() < 0.18) continue;
        const len = Math.floor(rnd(10, 26));
        this.cols.push({ x: i * cw + 4, y: rnd(-H, H), v: rnd(70, 230), len, ch: Array.from({ length: len }, hexByte), rgb: pick(["63,215,255", "63,215,255", "76,240,178", "155,140,255"]) });
      }
      for (let i = 0; i < 7; i++) this.logs.push(this.makeLog(rnd(0, W)));
    },
    makeLog(x) { return { x, y: rnd(60, H - 40), v: rnd(90, 220), txt: pick(LOGS), rgb: pick(["255,181,71", "76,240,178", "63,215,255"]) }; },
    step(dt) {
      for (const r of this.cols) {
        r.y += r.v * dt;
        if (r.y - r.len * 15 > H) { r.y = rnd(-260, 0); r.v = rnd(70, 230); }
        if (Math.random() < dt * 8) r.ch[(Math.random() * r.len) | 0] = hexByte();
      }
      for (let i = 0; i < this.logs.length; i++) {
        const l = this.logs[i]; l.x += l.v * dt;
        if (l.x > W + 20) this.logs[i] = this.makeLog(-260);
      }
    },
    draw() {
      ctx.font = "12px " + MONO;
      for (const r of this.cols) {
        for (let j = 0; j < r.len; j++) {
          const y = r.y - j * 16;
          if (y < -10 || y > H + 10) continue;
          const a = j === 0 ? 0.9 : (1 - j / r.len) * 0.5;
          ctx.fillStyle = j === 0 ? `rgba(215,255,245,${a})` : `rgba(${r.rgb},${a})`;
          ctx.fillText(r.ch[j], r.x, y);
        }
      }
      ctx.font = "12.5px " + MONO;
      for (const l of this.logs) {
        const w = ctx.measureText("› " + l.txt).width;
        const g = ctx.createLinearGradient(l.x - w, 0, l.x, 0);
        g.addColorStop(0, `rgba(${l.rgb},0)`); g.addColorStop(1, `rgba(${l.rgb},.85)`);
        ctx.fillStyle = g; ctx.fillText("› " + l.txt, l.x - w, l.y);
        ctx.fillStyle = `rgba(${l.rgb},.25)`; ctx.fillRect(l.x - w - 60, l.y - 4, 60 + w, 1);
      }
    }
  };

  /* ---- Scene 3: synthwave terrain (3D wireframe) ---- */
  const terrain = {
    name: "Terrain", k: 0.7, stars: [],
    init() { this.stars = Array.from({ length: 80 }, () => ({ x: rnd(0, W), y: rnd(0, H * 0.46), r: rnd(0.5, 1.5), p: rnd(0, TAU) })); },
    step() {},
    draw() {
      const hz = H * 0.5, cx = W / 2, COLS = 36, ROWS = 24, flow = T * 1.1;
      const base = Math.floor(flow), f = flow - base, K = (H - hz) * 0.95;
      for (const s of this.stars) { ctx.fillStyle = `rgba(210,225,255,${0.3 + 0.3 * Math.sin(T * 2 + s.p)})`; ctx.fillRect(s.x, s.y, s.r, s.r); }
      const sr = Math.min(H * 0.16, W * 0.11), sy = hz - sr * 0.35;
      let g = ctx.createRadialGradient(cx, sy, sr * 0.2, cx, sy, sr * 1.7);
      g.addColorStop(0, "rgba(255,111,208,.45)"); g.addColorStop(0.5, "rgba(255,181,71,.14)"); g.addColorStop(1, "rgba(255,111,208,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, sy, sr * 1.7, 0, TAU); ctx.fill();
      g = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
      g.addColorStop(0, "rgba(255,181,71,.55)"); g.addColorStop(1, "rgba(255,111,208,.5)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, sy, sr, 0, TAU); ctx.fill();
      const hgt = (x, wz) => {
        const edge = Math.max(0, Math.abs(x) - 3.5) * 0.16;
        return edge * (0.75 + 0.25 * Math.sin(wz * 0.7 + x * 0.9)) + 0.07 * Math.sin(wz * 0.9 + x * 1.3);
      };
      const grid = [];
      for (let r = 0; r <= ROWS; r++) {
        const zz = r - f, row = [];
        if (zz < 0) { grid.push(null); continue; }
        const s = 1 / (1 + zz * 0.22), wz = r + base;
        for (let c = 0; c <= COLS; c++) {
          const x = c - COLS / 2, h = hgt(x, wz);
          row.push({ x: cx + x * s * W * 0.064, y: hz + (1 - h * 0.26) * K * s, s });
        }
        grid.push(row);
      }
      ctx.lineWidth = 1.2;
      for (let r = 0; r <= ROWS; r++) {
        const row = grid[r]; if (!row) continue;
        const s = row[0].s;
        ctx.strokeStyle = `rgba(255,111,208,${0.08 + s * 0.55})`;
        ctx.beginPath(); row.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
        const nx = grid[r + 1];
        if (nx) {
          ctx.strokeStyle = `rgba(63,215,255,${0.06 + s * 0.4})`;
          ctx.beginPath();
          for (let c = 0; c <= COLS; c++) { ctx.moveTo(row[c].x, row[c].y); ctx.lineTo(nx[c].x, nx[c].y); }
          ctx.stroke();
        }
      }
    }
  };

  /* ---- Scene 4: circuit board with travelling pulses ---- */
  const circuit = {
    name: "Circuit", k: 0.8, traces: [], chips: [], pulses: [],
    init() {
      const g = 44, cols = Math.ceil(W / g), rows = Math.ceil(H / g);
      const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
      this.traces = []; this.pulses = []; this.chips = [];
      const n = Math.round(cols * rows / 12);
      for (let i = 0; i < n; i++) {
        let cx = (Math.random() * cols) | 0, cy = (Math.random() * rows) | 0, d = ((Math.random() * 4) | 0) * 2;
        const pts = [{ x: cx * g, y: cy * g }];
        let steps = (rnd(10, 28)) | 0, run = 0;
        for (let s = 0; s < steps; s++) {
          if (run <= 0) { d = (d + 8 + pick([-1, 1])) % 8; run = (rnd(2, 7)) | 0; }
          cx += dirs[d][0]; cy += dirs[d][1]; run--;
          if (cx < -1 || cy < -1 || cx > cols + 1 || cy > rows + 1) break;
          pts.push({ x: cx * g, y: cy * g });
        }
        if (pts.length < 4) continue;
        const e = { pts }; measure(e); this.traces.push(e);
        this.pulses.push({ e, d: rnd(0, e.len), v: rnd(90, 230), rgb: pick(COLORS) });
      }
      const labels = ["MCU", "SoC", "PHY", "RAM", "I/O", "FPGA"];
      for (let i = 0; i < 6; i++) {
        const w = (3 + Math.random() * 2) | 0, h = (2 + Math.random() * 2) | 0;
        this.chips.push({ x: ((Math.random() * (cols - w - 2)) | 0) * g + g, y: ((Math.random() * (rows - h - 2)) | 0) * g + g, w: w * g, h: h * g, t: labels[i] });
      }
    },
    step(dt) { for (const p of this.pulses) { p.d += p.v * dt; if (p.d > p.e.len) { p.d = 0; p.v = rnd(90, 230); p.rgb = pick(COLORS); } } },
    draw() {
      ctx.lineJoin = "round"; ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(63,215,255,.2)";
      for (const e of this.traces) {
        ctx.beginPath(); e.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
        for (const p of [e.pts[0], e.pts[e.pts.length - 1]]) {
          ctx.fillStyle = "#07101c"; ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, TAU); ctx.fill();
          ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(63,215,255,.55)"; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(63,215,255,.2)";
        }
      }
      ctx.font = "600 12px " + MONO; ctx.textAlign = "center";
      for (const c of this.chips) {
        ctx.fillStyle = "rgba(7,16,28,.92)"; ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeStyle = "rgba(155,140,255,.65)"; ctx.lineWidth = 1.4; ctx.strokeRect(c.x, c.y, c.w, c.h);
        ctx.strokeStyle = "rgba(155,140,255,.4)"; ctx.beginPath();
        for (let x = c.x + 12; x < c.x + c.w - 6; x += 14) { ctx.moveTo(x, c.y); ctx.lineTo(x, c.y - 6); ctx.moveTo(x, c.y + c.h); ctx.lineTo(x, c.y + c.h + 6); }
        ctx.stroke();
        ctx.fillStyle = "rgba(155,140,255,.8)"; ctx.fillText(c.t, c.x + c.w / 2, c.y + c.h / 2 + 4);
      }
      ctx.textAlign = "left";
      for (const p of this.pulses) drawPacket(p.e, p.d, false, p.rgb, 3.2);
    }
  };

  /* ---- Scene 5: rotating data globe + radar ---- */
  const globe = {
    name: "Globe", k: 1, pts: [], arcs: [],
    init() {
      const N = 950; this.pts = []; this.arcs = [];
      for (let i = 0; i < N; i++) {
        const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), th = i * 2.399963;
        this.pts.push({ x: Math.cos(th) * r, y, z: Math.sin(th) * r });
      }
      for (let i = 0; i < 11; i++) this.arcs.push({ a: (Math.random() * N) | 0, b: (Math.random() * N) | 0, ph: Math.random(), rgb: pick(COLORS) });
    },
    step() {},
    draw() {
      const narrow = W < 900;
      const cx = narrow ? W * 0.5 : W * 0.72, cy = H * 0.52, R = Math.min(H * 0.46, W * (narrow ? 0.42 : 0.3));
      const ry = T * 0.28, tilt = 0.4, cr = Math.cos(ry), sr = Math.sin(ry), ct = Math.cos(tilt), st = Math.sin(tilt);
      const rot = p => { const x1 = p.x * cr + p.z * sr, z1 = -p.x * sr + p.z * cr; return { x: x1, y: p.y * ct - z1 * st, z: p.y * st + z1 * ct }; };
      // radar rings + sweep
      ctx.lineWidth = 1;
      [1.25, 1.55, 1.9].forEach((k, i) => { ctx.strokeStyle = `rgba(63,215,255,${0.16 - i * 0.03})`; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, TAU); ctx.stroke(); });
      ctx.setLineDash([]);
      const ang = T * 0.9;
      for (let i = 0; i < 26; i++) {
        const a = ang - i * 0.025;
        ctx.strokeStyle = `rgba(76,240,178,${0.22 * (1 - i / 26)})`;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 1.9, cy + Math.sin(a) * R * 1.9); ctx.stroke();
      }
      // orbit ellipses
      ctx.strokeStyle = "rgba(155,140,255,.28)";
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.3, R * 0.42, -0.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.45, R * 0.3, 0.4, 0, TAU); ctx.stroke();
      // sphere glow
      const gl = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.15);
      gl.addColorStop(0, "rgba(63,215,255,.06)"); gl.addColorStop(1, "rgba(63,215,255,0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, TAU); ctx.fill();
      // dots
      for (const p of this.pts) {
        const q = rot(p), front = (q.z + 1) / 2;
        ctx.fillStyle = `rgba(${q.z > 0 ? "76,240,178" : "90,169,255"},${0.12 + front * 0.85})`;
        const s = 1.1 + front * 2;
        ctx.fillRect(cx + q.x * R - s / 2, cy + q.y * R - s / 2, s, s);
      }
      // arcs with moving packets
      for (const ar of this.arcs) {
        const A = rot(this.pts[ar.a]), B = rot(this.pts[ar.b]);
        if (A.z < -0.1 || B.z < -0.1) continue;
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2, ml = Math.hypot(mx, my, mz) || 1;
        const lift = 1 + Math.min(0.7, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 0.5);
        const qx = cx + (mx / ml) * lift * R, qy = cy + (my / ml) * lift * R;
        const ax = cx + A.x * R, ay = cy + A.y * R, bx = cx + B.x * R, by = cy + B.y * R;
        ctx.strokeStyle = `rgba(${ar.rgb},.4)`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(qx, qy, bx, by); ctx.stroke();
        const u = (T * 0.35 + ar.ph) % 1, v = 1 - u;
        const px = v * v * ax + 2 * v * u * qx + u * u * bx, py = v * v * ay + 2 * v * u * qy + u * u * by;
        ctx.fillStyle = `rgba(${ar.rgb},.25)`; ctx.beginPath(); ctx.arc(px, py, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(${ar.rgb},1)`; ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(ax, ay, 2.6, 0, TAU); ctx.arc(bx, by, 2.6, 0, TAU); ctx.fill();
      }
    }
  };

  /* ---- Scene 6: Grafana-style metrics panels ---- */
  const metrics = {
    name: "Metrics", k: 0.3, panels: [],
    init() {
      const cols = W > 900 ? 3 : 2, rows = W > 900 ? 2 : 3, pad = Math.max(20, W * 0.05), gap = 22;
      const x0 = pad, y0 = H * 0.13, aw = W - pad * 2, ah = H * 0.76;
      const pw = (aw - gap * (cols - 1)) / cols, ph = (ah - gap * (rows - 1)) / rows;
      const kinds = [["line", "cpu_usage"], ["bars", "requests_per_sec"], ["gauge", "memory_used"], ["area", "network_io"], ["stat", "latency_p95"], ["heat", "pod_health"]];
      this.panels = kinds.map((k, i) => ({ x: x0 + (i % cols) * (pw + gap), y: y0 + Math.floor(i / cols) * (ph + gap), w: pw, h: ph, kind: k[0], title: k[1], seed: i * 1.7 + 0.4 }));
    },
    step() {},
    draw() {
      ctx.font = "11px " + MONO;
      for (const p of this.panels) {
        ctx.fillStyle = "rgba(8,15,26,.55)"; ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = "rgba(90,169,255,.3)"; ctx.lineWidth = 1; ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "rgba(143,162,189,.8)"; ctx.fillText(p.title, p.x + 14, p.y + 22);
        const ix = p.x + 14, iy = p.y + 38, iw = p.w - 28, ih = p.h - 56;
        const s = p.seed;
        if (p.kind === "line" || p.kind === "area") {
          const n = 70;
          for (let layer = 0; layer < (p.kind === "area" ? 2 : 1); layer++) {
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
              const v = 0.5 + 0.28 * Math.sin(i * 0.17 + T * 1.3 + s + layer * 2) + 0.12 * Math.sin(i * 0.55 - T * 2.2 + s * 2);
              const x = ix + (i / (n - 1)) * iw, y = iy + ih * (1 - v);
              i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            }
            ctx.strokeStyle = layer ? "rgba(155,140,255,.85)" : "rgba(76,240,178,.9)"; ctx.lineWidth = 1.8; ctx.stroke();
            if (p.kind === "area") {
              ctx.lineTo(ix + iw, iy + ih); ctx.lineTo(ix, iy + ih); ctx.closePath();
              ctx.fillStyle = layer ? "rgba(155,140,255,.12)" : "rgba(76,240,178,.12)"; ctx.fill();
            }
          }
        } else if (p.kind === "bars") {
          const n = 28, bw = iw / n;
          for (let i = 0; i < n; i++) {
            const v = 0.5 + 0.35 * Math.sin(i * 0.4 + T * 1.6 + s) * Math.sin(i * 0.13 - T * 0.8);
            ctx.fillStyle = `rgba(63,215,255,${0.4 + v * 0.5})`;
            ctx.fillRect(ix + i * bw + 1.5, iy + ih * (1 - v), bw - 3, ih * v);
          }
        } else if (p.kind === "gauge") {
          const v = 0.55 + 0.35 * Math.sin(T * 0.7 + s), r = Math.min(iw, ih) * 0.5, gx = ix + iw / 2, gy = iy + ih * 0.62;
          ctx.lineWidth = 12; ctx.lineCap = "round";
          ctx.strokeStyle = "rgba(90,169,255,.18)"; ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
          ctx.strokeStyle = v > 0.82 ? "rgba(255,111,208,.95)" : "rgba(255,181,71,.95)";
          ctx.beginPath(); ctx.arc(gx, gy, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * v)); ctx.stroke();
          ctx.lineCap = "butt"; ctx.fillStyle = "rgba(232,238,247,.9)"; ctx.font = "700 30px " + MONO; ctx.textAlign = "center";
          ctx.fillText(Math.round(v * 100) + "%", gx, gy + 10); ctx.textAlign = "left"; ctx.font = "11px " + MONO;
        } else if (p.kind === "stat") {
          ctx.fillStyle = "rgba(76,240,178,.95)"; ctx.font = "700 44px " + MONO;
          ctx.fillText(Math.round(38 + 7 * Math.sin(T * 1.3 + s) + 3 * Math.sin(T * 4)) + "ms", ix, iy + ih * 0.6);
          ctx.font = "11px " + MONO; ctx.fillStyle = "rgba(143,162,189,.8)"; ctx.fillText("99.98% uptime", ix, iy + ih * 0.6 + 26);
        } else {
          const cols = 18, rows = 6, cw = iw / cols, rh = ih / rows;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const v = 0.5 + 0.5 * Math.sin(c * 0.7 + r * 1.3 + T * 1.2 + s);
            ctx.fillStyle = v > 0.93 ? "rgba(255,111,208,.8)" : `rgba(76,240,178,${0.12 + v * 0.55})`;
            ctx.fillRect(ix + c * cw + 1.5, iy + r * rh + 1.5, cw - 3, rh - 3);
          }
        }
      }
    }
  };

  /* ---- Scene 0: datacenter fly-through (pseudo-3D, procedural) ---- */
  const dcHash = (a, b) => {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const dc = {
    name: "Datacenter", k: 1,
    init() {}, step() {},
    draw() {
      const lanes = W < 700 ? 7 : 13, spacing = 1.25, NEAR = 2.4, FAR = 36;
      const cx = W * 0.6 + Math.sin(T * 0.25) * 30, hy = H * 0.42 + Math.sin(T * 0.4) * 8;
      const U = Math.min(W, H * 1.6) * 0.4, CH = 1.9, cam = T * 1.9;
      const X = (x, z) => cx + x * U / z, Y = (h, z) => hy + (CH - h) * U / z;
      // horizon haze
      let g = ctx.createLinearGradient(0, hy - H * 0.22, 0, hy + H * 0.12);
      g.addColorStop(0, "rgba(63,215,255,0)"); g.addColorStop(0.6, "rgba(63,215,255,.16)"); g.addColorStop(1, "rgba(63,215,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0, hy - H * 0.22, W, H * 0.34);
      // lane lines on the floor
      ctx.lineWidth = 1;
      for (let L = -lanes; L <= lanes; L++) {
        const x = (L + 0.5) * 1.25;
        ctx.strokeStyle = "rgba(63,215,255,.10)";
        ctx.beginPath(); ctx.moveTo(X(x, NEAR), Y(0, NEAR)); ctx.lineTo(X(x, FAR), Y(0, FAR)); ctx.stroke();
      }
      const r0 = Math.floor(cam / spacing);
      for (let r = r0 + Math.ceil(FAR / spacing); r >= r0; r--) {
        const z = r * spacing - cam;
        if (z < NEAR) continue;
        const fog = Math.max(0, 1 - z / FAR), near = Math.min(1, (z - NEAR) / 1.6), a = Math.min(1, fog * 1.5) * near;
        if (a <= 0.02) continue;
        const z1 = z + 0.9;
        for (let n = lanes; n >= 0; n--) for (const sg of (n === 0 ? [1] : [-1, 1])) {
          const lane = n * sg;
          if (Math.abs(lane) <= 1) continue;                      // keep the aisle clear
          const h0 = dcHash(r, lane), h1 = dcHash(r + 91, lane * 7);
          if (h0 < 0.1) continue;
          const x = lane * 1.25, w = 0.9, xl = x - w / 2, xr = x + w / 2;
          const h = 0.4 + h1 * 2.2, glow = dcHash(r + 5, lane + 33) < 0.13, glass = !glow && dcHash(r + 17, lane + 3) < 0.07;
          if (glass) {
            const gh = 3.0;
            ctx.fillStyle = `rgba(160,220,255,${0.07 * a})`; ctx.strokeStyle = `rgba(200,240,255,${0.55 * a})`; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.rect(X(xl, z), Y(gh, z), X(xr, z) - X(xl, z), Y(0, z) - Y(gh, z)); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = `rgba(200,240,255,${0.25 * a})`; ctx.beginPath();
            for (let k = 1; k < 7; k++) { const yy = Y(gh * k / 7, z); ctx.moveTo(X(xl + 0.1, z), yy); ctx.lineTo(X(xr - 0.1 - (k % 3) * 0.12, z), yy); }
            ctx.stroke();
            continue;
          }
          // front face
          const fx0 = X(xl, z), fx1 = X(xr, z), fy0 = Y(h, z), fy1 = Y(0, z);
          // side face (the one facing the aisle)
          const sx = x < 0 ? xr : xl;
          ctx.fillStyle = `rgba(16,48,72,${0.95 * a})`;
          ctx.beginPath(); ctx.moveTo(X(sx, z), Y(0, z)); ctx.lineTo(X(sx, z1), Y(0, z1)); ctx.lineTo(X(sx, z1), Y(h, z1)); ctx.lineTo(X(sx, z), Y(h, z)); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = `rgba(90,225,255,${0.6 * a})`; ctx.lineWidth = 1.1; ctx.stroke();
          // top face
          ctx.fillStyle = glow ? `rgba(215,248,255,${0.95 * a})` : `rgba(60,135,170,${0.75 * a})`;
          ctx.beginPath(); ctx.moveTo(X(xl, z), Y(h, z)); ctx.lineTo(X(xr, z), Y(h, z)); ctx.lineTo(X(xr, z1), Y(h, z1)); ctx.lineTo(X(xl, z1), Y(h, z1)); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = `rgba(120,225,255,${0.5 * a})`; ctx.stroke();
          // front
          ctx.fillStyle = glow ? `rgba(170,240,255,${0.9 * a})` : `rgba(8,24,38,${0.95 * a})`;
          ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
          ctx.strokeStyle = `rgba(90,230,255,${0.8 * a})`; ctx.strokeRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
          if (glow) {
            ctx.fillStyle = `rgba(120,225,255,${0.14 * a})`;
            const pad = (fx1 - fx0) * 0.35; ctx.fillRect(fx0 - pad, fy0 - pad, fx1 - fx0 + pad * 2, fy1 - fy0 + pad * 2);
          } else {
            // server slots + blinking lights
            const slots = Math.min(7, 2 + Math.floor(h * 2.4));
            ctx.strokeStyle = `rgba(63,215,255,${0.28 * a})`; ctx.beginPath();
            for (let k = 1; k < slots; k++) { const yy = fy0 + (fy1 - fy0) * k / slots; ctx.moveTo(fx0 + 2, yy); ctx.lineTo(fx1 - 2, yy); }
            ctx.stroke();
            for (let k = 0; k < slots; k++) {
              if (Math.sin(T * (1 + dcHash(r, lane + k) * 3) + k + lane) > 0.2) {
                ctx.fillStyle = dcHash(r + k, lane) < 0.2 ? `rgba(255,181,71,${0.9 * a})` : `rgba(76,240,178,${0.9 * a})`;
                const yy = fy0 + (fy1 - fy0) * (k + 0.5) / slots;
                ctx.fillRect(fx1 - (fx1 - fx0) * 0.18, yy - 1, Math.max(2, (fx1 - fx0) * 0.08), 2);
              }
            }
          }
        }
      }
      // light pulses racing along the aisle floor
      const span = FAR - NEAR;
      for (let k = 0; k < 14; k++) {
        const z = NEAR + (((k * 2.9 - cam * 2.4) % span) + span) % span;
        const x = (k % 2 ? 1 : -1) * (0.45 + (k % 3) * 0.22), a = Math.max(0, 1 - z / FAR);
        const px = X(x, z), py = Y(0, z), rr = Math.min(4.5, Math.max(1.1, 40 / z));
        ctx.fillStyle = `rgba(${k % 4 === 0 ? "255,181,71" : "120,235,255"},${0.28 * a})`;
        ctx.beginPath(); ctx.arc(px, py, rr * 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(235,252,255,${0.95 * a})`;
        ctx.beginPath(); ctx.arc(px, py, rr * 0.7, 0, TAU); ctx.fill();
      }
    }
  };

  /* ---- scene manager ---- */
  const scenes = [dc, net, rain, terrain, circuit, globe, metrics];
  const CYCLE = 11;                       // seconds per scene
  let cur = 0, prevScene = null, fade = 1, elapsed = 0, auto = !reduce;
  const sceneBox = document.getElementById("scene-switch");
  const sceneBtns = scenes.map((s, i) => {
    const b = document.createElement("button");
    b.className = "scene-btn"; b.type = "button"; b.textContent = s.name;
    b.style.setProperty("--dur", CYCLE + "s");
    b.innerHTML = s.name + '<span class="fill"></span>';
    b.addEventListener("click", () => { auto = false; setScene(i); });
    sceneBox && sceneBox.appendChild(b);
    return b;
  });
  function markActive() {
    sceneBtns.forEach((b, i) => {
      b.classList.remove("is-active", "auto");
      if (i === cur) {
        void b.offsetWidth;
        b.classList.add("is-active");
        if (auto) b.classList.add("auto");
      }
    });
  }
  function setScene(i) {
    if (i === cur) return;
    prevScene = scenes[cur]; cur = i; fade = reduce ? 1 : 0; elapsed = 0;
    markActive();
    if (reduce) draw();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = innerWidth, nh = innerHeight;
    const changed = Math.abs(nw - W) > 30 || nh > H + 150 || !W;
    W = nw; H = nh;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (changed) scenes.forEach(s => s.init());
    if (reduce) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.save();
    ctx.translate(Math.sin(T * 0.23) * 9, Math.cos(T * 0.19) * 6);   // slow camera sway
    if (prevScene && fade < 1) { ctx.globalAlpha = (1 - fade) * (prevScene.k || 1); prevScene.draw(); }
    ctx.globalAlpha = (fade < 1 ? fade : 1) * (scenes[cur].k || 1);
    scenes[cur].draw();
    ctx.restore();
    ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.textAlign = "left";
  }

  let last = performance.now(), spd = 1, lastY = scrollY;
  addEventListener("scroll", () => {
    const v = Math.abs(scrollY - lastY); lastY = scrollY;
    spd = Math.min(5, spd + v * 0.02);       // scrolling makes the scene move faster
  }, { passive: true });
  function frame(now) {
    const rdt = Math.min(0.05, (now - last) / 1000);
    last = now;
    spd += (1 - spd) * Math.min(1, rdt * 2.5);
    const dt = rdt * spd;
    T += dt;
    scenes[cur].step(dt);
    if (fade < 1) { prevScene.step(dt); fade = Math.min(1, fade + rdt / 1.3); if (fade >= 1) prevScene = null; }
    if (auto && !document.hidden) { elapsed += rdt; if (elapsed >= CYCLE) setScene((cur + 1) % scenes.length); }
    draw();
    requestAnimationFrame(frame);
  }

  resize();
  markActive();
  addEventListener("resize", resize);
  if (!reduce) requestAnimationFrame(frame);

  /* ---------- 1b. Optional background video ----------
     Drop a (licensed / royalty-free) clip at assets/bg.mp4 and it fades in behind the scenes. */
  const bgv = document.getElementById("bg-video");
  if (bgv && !reduce) {
    bgv.addEventListener("loadeddata", () => { bgv.hidden = false; bgv.play().catch(() => {}); });
    bgv.src = "assets/bg.mp4";
  }

  /* ---------- 2. SVG (SMIL) packets respect reduced motion ---------- */
  if (reduce) {
    document.querySelectorAll("svg").forEach(s => s.pauseAnimations && s.pauseAnimations());
  }

  /* ---------- 3. Terminal intro ---------- */
  const term = document.getElementById("term-body");
  const script = [
    { cmd: "whoami", out: "defris doloksaribu — D3 Computer Technology, Institut Teknologi Del" },
    { cmd: "ls focus/", out: "devops/  networking/  linux/  monitoring/" },
    { cmd: "status --internship", out: '<span class="ok">●</span> open to internship opportunities' }
  ];
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function runTerminal() {
    for (const step of script) {
      const line = document.createElement("span");
      line.className = "ln";
      line.innerHTML = '<span class="ps">$</span> <span class="typed"></span>';
      term.appendChild(line);
      const typed = line.querySelector(".typed");
      const cursor = document.createElement("i");
      cursor.className = "cursor";
      line.appendChild(cursor);
      if (reduce) {
        typed.textContent = step.cmd;
      } else {
        await sleep(450);
        for (const ch of step.cmd) { typed.textContent += ch; await sleep(55); }
        await sleep(280);
      }
      cursor.remove();
      const out = document.createElement("span");
      out.className = "ln out";
      out.innerHTML = step.out;
      term.appendChild(out);
    }
    const end = document.createElement("span");
    end.className = "ln";
    end.innerHTML = '<span class="ps">$</span> <i class="cursor"></i>';
    term.appendChild(end);
  }
  runTerminal();

  /* ---------- 3a. Hero: split headline, role typer, counters, pipeline, monitor, parallax ---------- */
  const hero = document.getElementById("home");
  const title = document.getElementById("hero-title");
  if (title) {
    const text = title.textContent;
    title.setAttribute("aria-label", text);
    title.textContent = "";
    [...text].forEach((ch, i) => {
      const s = document.createElement("span");
      s.setAttribute("aria-hidden", "true");
      if (ch === " ") s.className = "sp";
      else s.className = "ch" + (i === text.length - 1 ? " dot" : "");
      s.textContent = ch === " " ? "\u00a0" : ch;
      s.style.setProperty("--i", i);
      title.appendChild(s);
    });
  }

  // rotating role line
  const roleEl = document.getElementById("role-text");
  const ROLES = ["DevOps Engineering", "Network Engineering", "Linux Administration", "Infrastructure Automation", "Monitoring & Reliability"];
  (async function roleLoop() {
    if (!roleEl) return;
    if (reduce) { roleEl.textContent = ROLES[0]; return; }
    await sleep(1600);
    let i = 0;
    for (;;) {
      const word = ROLES[i % ROLES.length];
      for (let k = 1; k <= word.length; k++) { roleEl.textContent = word.slice(0, k); await sleep(55); }
      await sleep(1700);
      for (let k = word.length; k >= 0; k--) { roleEl.textContent = word.slice(0, k); await sleep(28); }
      await sleep(250); i++;
    }
  })();

  // count-up numbers
  document.querySelectorAll("[data-count]").forEach(el => {
    const target = +el.dataset.count;
    if (reduce) { el.textContent = target; return; }
    const t0 = performance.now() + 900, dur = 1400;
    (function tick(now) {
      const p = Math.max(0, Math.min(1, (now - t0) / dur));
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(performance.now());
  });

  // live pipeline strip
  const plSteps = [...document.querySelectorAll("#hero-pipeline li")];
  const plFill = document.getElementById("pl-fill");
  (async function pipelineLoop() {
    if (!plSteps.length) return;
    if (reduce) { plSteps.forEach(s => s.classList.add("done")); plFill.style.width = "100%"; return; }
    await sleep(1800);
    for (;;) {
      plSteps.forEach(s => s.classList.remove("done", "active")); plFill.style.width = "0";
      for (let i = 0; i < plSteps.length; i++) {
        plSteps[i].classList.add("active");
        plFill.style.width = ((i + 0.5) / plSteps.length * 100) + "%";
        await sleep(1100);
        plSteps[i].classList.remove("active"); plSteps[i].classList.add("done");
      }
      plFill.style.width = "100%";
      await sleep(2600);
    }
  })();

  // fake system monitor (decorative demo)
  const mBars = document.getElementById("monitor-bars");
  if (mBars) {
    const N = 18, vals = Array.from({ length: N }, () => rnd(25, 80));
    for (let i = 0; i < N; i++) mBars.appendChild(document.createElement("span"));
    const paint = () => {
      [...mBars.children].forEach((b, i) => { b.style.height = vals[i] + "%"; });
      document.getElementById("m-cpu").textContent = Math.round(vals[N - 1]) + "%";
      document.getElementById("m-mem").textContent = Math.round(55 + vals[N - 2] * 0.15) + "%";
      document.getElementById("m-net").textContent = Math.round(8 + vals[N - 3] * 0.4) + " MB/s";
    };
    paint();
    if (!reduce) setInterval(() => {
      const prev = vals[N - 1];
      vals.shift(); vals.push(Math.max(12, Math.min(96, prev + rnd(-22, 22)))); paint();
    }, 900);
  }

  // marquee loops by duplicating its content
  const track = document.getElementById("marquee-track");
  if (track) track.innerHTML += track.innerHTML;

  // cursor glow + parallax tilt
  const glow = document.getElementById("hero-glow");
  if (hero && !reduce) {
    hero.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5) * 2);
      hero.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5) * 2);
      glow.style.setProperty("--gx", (e.clientX - r.left) + "px");
      glow.style.setProperty("--gy", (e.clientY - r.top) + "px");
    });
    hero.addEventListener("pointerleave", () => { hero.style.setProperty("--px", 0); hero.style.setProperty("--py", 0); });
  }

  /* ---------- 4. Navigation ---------- */
  const nav = document.getElementById("navigation");
  const menu = document.getElementById("menu-button");
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }));

  const sections = [...document.querySelectorAll("main section[id]")];
  const activeObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        nav.querySelectorAll("a").forEach(a =>
          a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }
    });
  }, { rootMargin: "-40% 0px -50% 0px" });
  sections.forEach(s => activeObserver.observe(s));

  /* ---------- 5. Project filters (counts are computed) ---------- */
  const cards = [...document.querySelectorAll(".project-card")];
  const buttons = [...document.querySelectorAll(".filter-button")];
  buttons.forEach(b => {
    const f = b.dataset.filter;
    const n = f === "all" ? cards.length : cards.filter(c => c.dataset.category === f).length;
    b.querySelector(".count").textContent = String(n).padStart(2, "0");
    b.addEventListener("click", () => {
      buttons.forEach(x => x.classList.toggle("active", x === b));
      cards.forEach(c => c.classList.toggle("is-hidden", !(f === "all" || c.dataset.category === f)));
    });
  });

  /* ---------- 6. Card spotlight follows the cursor (zoom is pure CSS) ---------- */
  cards.forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });
  });


  /* ---------- 6b. Certificate images: tolerant loader ----------
     Tries assets/certs/01.jpg first, then other common places/names,
     so the cards still work if the folder was uploaded slightly differently. */
  document.querySelectorAll(".cert-art img[data-n]").forEach(img => {
    const n = img.dataset.n, list = [];
    for (const base of ["assets/certs/", "certs/", "assets/", ""])
      for (const name of [n, "cert-" + n])
        for (const ext of [".jpg", ".jpeg", ".png", ".JPG"]) list.push(base + name + ext);
    let i = 0;
    const next = () => {
      if (i >= list.length) { console.warn("Certificate image " + n + " not found. Expected: assets/certs/" + n + ".jpg"); img.remove(); return; }
      img.src = list[i++];
    };
    img.addEventListener("error", next);
    img.addEventListener("load", () => img.classList.add("ok"));
    next();
  });

  /* ---------- 7. 3D certificate ring ---------- */
  const ring = document.getElementById("cert-ring");
  if (ring) {
    const items = [...ring.children];
    const N = items.length;
    const stepDeg = 360 / N;
    const detail = document.getElementById("cert-detail");
    const stage = document.getElementById("cert-stage");
    let pos = 0, radius = 0, timer = null, hovering = false;

    function layout() {
      const w = items[0].offsetWidth;
      radius = Math.round((w + 26) / 2 / Math.tan(Math.PI / N));
      items.forEach((it, i) => { it.style.transform = `rotateY(${i * stepDeg}deg) translateZ(${radius}px)`; });
      render();
    }
    function render() {
      ring.style.transform = `translateZ(${-radius}px) rotateY(${-pos * stepDeg}deg)`;
      const idx = ((pos % N) + N) % N;
      items.forEach((it, i) => it.classList.toggle("is-front", i === idx));
      const it = items[idx];
      detail.style.setProperty("--acc", getComputedStyle(it).getPropertyValue("--acc"));
      detail.querySelector(".cert-count").textContent = String(idx + 1).padStart(2, "0") + " / " + String(N).padStart(2, "0");
      detail.querySelector("h3").textContent = it.querySelector("strong").textContent;
      detail.querySelector(".cert-meta").textContent = it.dataset.issuer + " · " + it.dataset.date;
      detail.querySelector(".cert-text").textContent = it.querySelector(".cert-desc").textContent;
      const art = it.querySelector(".cert-art img");
      const prev = document.getElementById("cert-preview");
      if (art && art.naturalWidth) {
        prev.querySelector("img").src = art.currentSrc || art.src;
        prev.hidden = false;
      } else {
        prev.hidden = true;
      }
    }
    function go(delta) { pos += delta; render(); restart(); }
    function restart() {
      clearInterval(timer);
      if (reduce) return;
      timer = setInterval(() => { if (!hovering && !document.hidden) { pos += 1; render(); } }, 5200);
    }
    items.forEach((it, i) => it.addEventListener("click", () => {
      let diff = ((i - pos) % N + N) % N;
      if (diff > N / 2) diff -= N;
      go(diff);
    }));
    document.getElementById("cert-prev").addEventListener("click", () => go(-1));
    document.getElementById("cert-next").addEventListener("click", () => go(1));
    stage.addEventListener("pointerenter", () => { hovering = true; });
    stage.addEventListener("pointerleave", () => { hovering = false; });
    detail.addEventListener("pointerenter", () => { hovering = true; });
    detail.addEventListener("pointerleave", () => { hovering = false; });
    document.getElementById("certificates").addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    });
    // re-render once images finish loading so the preview appears
    items.forEach(it => { const im = it.querySelector(".cert-art img"); if (im) im.addEventListener("load", render); });

    const box = document.getElementById("lightbox");
    const closeBox = () => { box.hidden = true; };
    document.getElementById("cert-preview").addEventListener("click", () => {
      box.querySelector("img").src = document.getElementById("cert-preview").querySelector("img").src;
      box.hidden = false;
    });
    document.getElementById("lightbox-close").addEventListener("click", closeBox);
    box.addEventListener("click", e => { if (e.target === box) closeBox(); });
    addEventListener("keydown", e => { if (e.key === "Escape") closeBox(); });

    addEventListener("resize", layout);
    layout();
    restart();
  }

  document.getElementById("year").textContent = new Date().getFullYear();
})();
