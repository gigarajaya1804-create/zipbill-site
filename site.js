/* ZipBill's home page (sizes 15% under the first ones, Giga 20 Dec 2026: lengths here agree with the stylesheets). One loop reads the scroll and moves every scene (Giga, 19 Dec 2026: "very advanced
   website ... full of smooth animation"). It only moves what the page already says; nothing is loaded or sent. */
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const out3 = t => 1 - (1 - t) ** 3;
  const io3 = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const smooth = t => t * t * (3 - 2 * t);
  const rp = n => 'Rp' + Math.round(n).toLocaleString('en-US');
  const op = (el, v) => { const s = v.toFixed(3); if (el._o !== s) { el._o = s; el.style.opacity = s; } };

  /* A figure whose digits roll like the app's: each digit is a wheel that turns to its new digit,
     a little past it and back, while commas and letters stand still. Wheels are keyed by place from the right. */
  function Roll(el) {
    let cur = null, shape = null, wheels = [];
    const said = document.createElement('span'); said.className = 'vh';
    const box = document.createElement('span'); box.setAttribute('aria-hidden', 'true');
    function build(text) {
      box.textContent = ''; wheels = [];
      for (const c of text) {
        if (c >= '0' && c <= '9') {
          const w = document.createElement('span'); w.className = 'wh';
          const col = document.createElement('span'); col.className = 'col';
          col.innerHTML = '<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>';
          w.appendChild(col); box.appendChild(w); wheels.push(col);
        } else {
          const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; box.appendChild(s); wheels.push(null);
        }
      }
    }
    function set(text, instant) {
      if (text === cur) return;
      const prev = cur; cur = text; said.textContent = text;
      const sh = text.replace(/\d/g, '0');
      if (sh !== shape) {
        shape = sh; build(text);
        const n = text.length;
        for (let i = 0; i < n; i++) {
          const col = wheels[i]; if (!col) continue;
          const j = prev ? prev.length - (n - i) : -1;
          const d = j >= 0 && prev[j] >= '0' && prev[j] <= '9' ? +prev[j] : 0;
          col.style.transition = 'none'; col.style.transform = `translateY(${-d * 1.15}em)`;
        }
        void box.offsetWidth;
        for (const col of wheels) if (col) col.style.transition = '';
      }
      for (let i = 0; i < text.length; i++) {
        const col = wheels[i]; if (!col) continue;
        if (instant) col.style.transition = 'none';
        col.style.transform = `translateY(${-(text.charCodeAt(i) - 48) * 1.15}em)`;
      }
      if (instant) { void box.offsetWidth; for (const col of wheels) if (col) col.style.transition = ''; }
    }
    const first = el.textContent.trim();
    el.textContent = ''; el.append(said, box);
    set(first, true);
    return { set };
  }

  /* ---------- The loop: each scene gets its progress through the scroll, eased so a wheel's steps glide ---------- */
  const scenes = [], onMeasure = [];
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let vh = innerHeight, docH = 1, running = false, last = 0;
  const seam = $('.seam');
  function scene(el, fn, o = {}) {
    if (el) scenes.push({ el, fn, kind: o.kind || 'pin', still: o.still ?? 1, pointer: !!o.pointer, live: !!o.live, tau: o.tau ?? .08, p: -1, t: 0, top: 0, h: 0, ph: 0 });
  }
  function measure() {
    vh = document.documentElement.clientHeight || innerHeight;
    docH = document.documentElement.scrollHeight;
    const y = scrollY;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.h = r.height;
      s.ph = s.kind === 'pin' ? s.el.firstElementChild.offsetHeight : 0;
    }
    for (const f of onMeasure) f();
  }
  // A pinned scene runs from 0 to 1 while its picture stays put; any other from coming on screen to leaving it
  function aim(s, y) {
    if (s.kind === 'pin') return clamp((y - s.top) / Math.max(1, s.h - s.ph));
    return clamp((y + vh - s.top) / (s.h + vh));
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const y = scrollY;
    let busy = false;
    const kp = 1 - Math.exp(-dt / .22);
    const px = ptr.x, py = ptr.y;
    ptr.x += (ptr.tx - ptr.x) * kp; ptr.y += (ptr.ty - ptr.y) * kp;
    const moved = Math.abs(ptr.x - px) + Math.abs(ptr.y - py) > .0004;
    if (Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > .001) busy = true;
    for (const s of scenes) {
      s.t = aim(s, y);
      const near = y + vh > s.top - vh * .6 && y < s.top + s.h + vh * .6;
      let p = s.t;
      if (near && s.p >= 0) {
        p = s.p + (s.t - s.p) * (1 - Math.exp(-dt / s.tau));
        if (Math.abs(s.t - p) < .0003) p = s.t; else busy = true;
      }
      if (p !== s.p || (moved && s.pointer && near)) { s.p = p; s.fn(p, s); }
    }
    if (seam) seam.style.setProperty('--sp', clamp(y / Math.max(1, docH - vh)).toFixed(4));
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /* ---------- 1. Hero: the copy lifts away, the clouds part, the phones rise and turn to face you ---------- */
  {
    const hero = $('.hero');
    const copy = $('.copy', hero), stage = $('.stage', hero), far = $('.far', hero), bank = $('.bank', hero);
    const pc = $('.phone.c', hero), pl = $('.wing.l .phone', hero), pr = $('.wing.r .phone', hero), head = $('.top');
    let g = { pw: 300, ph: 650, dy: 0, end: 1, narrow: false };
    // The phones rise out of the clouds only once their screens are ready, so none comes up black
    const ready = () => document.documentElement.classList.remove('wait');
    Promise.all($$('.phone img', hero).map(im => im.decode ? im.decode().catch(() => {}) : null)).then(ready);
    setTimeout(ready, 1600);
    onMeasure.push(() => {
      // The bar floats over the top of the page: everything is laid out under its bottom edge
      const bar = head ? Math.round(head.getBoundingClientRect().bottom) : 53;
      const pw = pc.offsetWidth, ph = pw * 2622 / 1206, narrow = innerWidth < 595;
      const end = Math.min(narrow ? 1.25 : 1.05, (vh - bar - 34) / ph);
      // The phone grows from its bottom edge, so its middle ends at bottom - end * ph / 2: bring that to the middle of the screen
      const want = bar + (vh - bar) / 2;
      g = { pw, ph, end, narrow, dy: want - (stage.offsetTop + ph - end * ph / 2) };
    });
    scene(hero, p => {
      const a = io3(seg(p, 0, .6)), c = seg(p, 0, .34), late = seg(p, .6, 1);
      const mx = ptr.x, my = ptr.y;
      copy.style.opacity = (1 - out3(c)).toFixed(3);
      copy.style.transform = `translate3d(${(-mx * 5.1).toFixed(2)}px, ${(-c * vh * .17 - my * 3.4).toFixed(2)}px, 0) scale(${(1 - c * .06).toFixed(4)})`;
      stage.style.transform = `translate3d(${(mx * 8.5).toFixed(2)}px, ${(g.dy * a + my * 5.1 - late * 15.3).toFixed(2)}px, 0)`;
      const tilt = 16 * (1 - a);
      pc.style.transform = `perspective(1275px) rotateX(${tilt.toFixed(3)}deg) scale(${lerp(1, g.end, a).toFixed(4)})`;
      const spread = (g.narrow ? lerp(.9, 1.02, a) : lerp(1.0, 1.15, a)) + late * .05;
      const sx = g.pw * spread, sy = g.ph * lerp(.08, .03, a);
      const ry = lerp(9, 17, a) + late * 4, sc = lerp(.86, .9, a);
      pl.style.transform = `perspective(1275px) translate3d(${(-sx).toFixed(2)}px, ${sy.toFixed(2)}px, -34px) rotateX(${tilt.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
      pr.style.transform = `perspective(1275px) translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, -34px) rotateX(${tilt.toFixed(3)}deg) rotateY(${(-ry).toFixed(3)}deg) scale(${sc.toFixed(4)})`;
      bank.style.setProperty('--part', io3(seg(p, .03, .5)).toFixed(4));
      bank.style.transform = `translate3d(${(mx * 18.7).toFixed(2)}px, ${(my * 5.1).toFixed(2)}px, 0)`;
      far.style.transform = `translate3d(${(-mx * 13.6).toFixed(2)}px, ${(-p * 59.5 - my * 8.5).toFixed(2)}px, 0)`;
    }, { still: 0, pointer: true });
  }

  /* ---------- 2. The sentence: a zip runs along the words and stitches them shut ---------- */
  {
    const sec = $('.words'), para = $('#zipped'), pull = $('.wpull'), box = $('.words .wrap');
    const items = [];
    for (const node of Array.from(para.childNodes)) {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment(), before = node.previousSibling;
        let first = true;
        // Words only: a space inside a word's box can wrap to the next line and stretch the box across both
        for (const part of node.textContent.match(/\S+|\s+/g) || []) {
          if (!part.trim()) { frag.appendChild(document.createTextNode(part)); first = false; continue; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = part;
          items.push({ el: w, k: -1 });
          // A comma or full stop right after a chip stays on the chip's line, never starts the next one
          if (first && before && before.classList && before.classList.contains('chip')) {
            const tie = document.createElement('span'); tie.className = 'tie';
            before.replaceWith(tie); tie.append(before, w);
          } else frag.appendChild(w);
          first = false;
        }
        node.replaceWith(frag);
      } else if (node.classList && node.classList.contains('chip')) items.push({ el: node, chip: true, k: -1 });
    }
    let geo = null;
    onMeasure.push(() => {
      const fs = parseFloat(getComputedStyle(para).fontSize);
      const lines = []; let total = 0;
      for (const it of items) {
        const x0 = it.el.offsetLeft, w = Math.max(1, it.el.offsetWidth), top = it.el.offsetTop, h = it.el.offsetHeight;
        const mid = top + h / 2;
        let line = lines.find(l => Math.abs(l.mid - mid) < fs * .55);
        if (!line) { line = { mid, x0, x1: x0 + w, bottom: -1 }; lines.push(line); }
        line.x0 = Math.min(line.x0, x0); line.x1 = Math.max(line.x1, x0 + w);
        if (!it.chip) line.bottom = Math.max(line.bottom, top + h);
        Object.assign(it, { x0, w, line, c0: total }); total += w;
      }
      for (const l of lines) l.y = (l.bottom > 0 ? l.bottom : l.mid + fs * .6) - fs * .085;
      geo = { total, fs };
    });
    scene(sec, p => {
      if (!geo) return;
      const q = seg(p, .1, .88), s = q * geo.total;
      let cur = null, k = 0;
      for (const it of items) {
        const kk = clamp((s - it.c0) / it.w);
        if (kk !== it.k) {
          it.k = kk;
          if (it.chip) it.el.classList.toggle('on', kk > .12);
          else if (kk >= 1) { it.el.classList.add('on'); it.el.style.removeProperty('--k'); }
          else { it.el.classList.remove('on'); if (kk > 0) it.el.style.setProperty('--k', kk.toFixed(4)); else it.el.style.removeProperty('--k'); }
        }
        if (!cur && kk < 1) { cur = it; k = kk; }
      }
      if (!cur) { cur = items[items.length - 1]; k = 1; }
      const x = cur.x0 + k * cur.w, l = cur.line;
      const edge = Math.min(x - l.x0, l.x1 - x);
      const o = clamp(edge / (geo.fs * .6)) * clamp(q * 30) * clamp((1 - q) * 30);
      pull.style.transform = `translate3d(${x.toFixed(2)}px, ${l.y.toFixed(2)}px, 0) rotate(${(-12 + 24 * k).toFixed(2)}deg)`;
      op(pull, o);
    }, { still: 1 });
  }

  /* ---------- 3. The zipper: its teeth meet behind the pull; saved, the record joins today's list ---------- */
  {
    const sec = $('.zipper'), zbox = $('.zbox', sec), zp = $('#zp'), teeth = $('.teeth', zp), slider = $('.slider', zp);
    const thead = $('.thead', zbox), rows = $('.rows', zbox), hint = $('.zhint', sec);
    const total = Roll($('#todayTotal'));
    let T = [], W = 0, rowsH = 0, saved = null;
    onMeasure.push(() => {
      W = teeth.clientWidth;
      let P = W < 357 ? 11.05 : 12.75;
      const n = Math.max(8, Math.floor(W / P)); P = W / n;
      teeth.style.setProperty('--pitch', P.toFixed(2) + 'px');
      if (T.length !== n * 2) {
        teeth.textContent = ''; T = [];
        for (let i = 0; i < n; i++) for (const up of [true, false]) {
          const el = document.createElement('i'); el.className = up ? 'u' : 'd';
          teeth.appendChild(el); T.push({ el, i, up, c: null });
        }
      }
      for (const t of T) {
        const x = t.i * P + (t.up ? 0 : P / 2);
        t.el.style.left = x.toFixed(2) + 'px'; t.el.style.top = (t.up ? 21.25 : 35.7) + 'px'; t.cx = x + P / 2;
      }
      rowsH = rows.scrollHeight;
    });
    scene(sec, p => {
      const zq = io3(seg(p, .1, .62));
      const X = lerp(-11.9, W + 11.9, zq);
      const R = W < 357 ? 89.25 : 127.5, maxO = W < 357 ? 10.2 : 13.6;
      for (const t of T) {
        const d = t.cx - X;
        let o = 0, ang = 0;
        if (d > 0) { const u = clamp(d / R); o = maxO * smooth(u); ang = Math.atan(maxO * 6 * u * (1 - u) / R) * 57.2958; }
        const closed = d < -1;
        if (closed !== t.c) { t.c = closed; t.el.classList.toggle('c', closed); }
        const tr = o ? `translate3d(0, ${(t.up ? -o : o).toFixed(2)}px, 0) rotate(${(t.up ? -ang : ang).toFixed(2)}deg)` : '';
        if (tr !== t.tr) { t.tr = tr; t.el.style.transform = tr; }
      }
      slider.style.transform = `translate3d(${X.toFixed(2)}px, 0, 0) rotate(${((zq - .5) * 24).toFixed(2)}deg)`;
      const isSaved = p >= .64;
      if (isSaved !== saved) {
        saved = isSaved; zbox.classList.toggle('saved', isSaved);
        hint.textContent = isSaved ? 'Saved. That’s all there is to it.' : 'Scroll to pull the zip';
      }
      const c = io3(seg(p, .7, .88));
      zp.style.height = (78.2 * (1 - c)).toFixed(1) + 'px';
      op(zp, clamp(1 - c * 1.7));
      thead.style.height = (28.9 * c).toFixed(1) + 'px';
      thead.style.marginBottom = (8.5 * c).toFixed(1) + 'px';
      op(thead, c);
      rows.style.height = (rowsH * c).toFixed(1) + 'px';
      op(rows, c);
      total.set(c > .6 ? 'Rp1,300,000' : 'Rp50,000');
    }, { still: 1 });
  }

  /* ---------- 4. Split Bill: the zip runs down the receipt, each line flies to who had it, the bill goes out ---------- */
  {
    const sec = $('.split'), table = $('.table', sec), canvas = $('.canvas', sec);
    const steps = $$('.step', sec), dots = $$('.dots i', sec);
    const facesBox = $('.faces', sec), faces = $$('.face', sec).map(el => ({ el, span: $('span', el), roll: Roll($('b', el)), part: 0 }));
    const paper = $('.paper', sec), lines = $$('.paper .ln', sec), items = $$('.paper .it', sec), extraLine = $('.paper .ex', sec);
    const adds = $('.adds', sec), scan = $('.scan', sec), fly = $('.fly', sec);
    const zipbar = $('.zipbar', sec), card = $('.billcard', sec), sends = $$('.sends > span', sec), go = $('.sends .go', sec);
    // You, Dea, Riyan and Viola: each line's share, then each one's part of service and tax (15% of their lines)
    const shares = [[68000, 0, 0, 0], [0, 96000, 0, 0], [0, 0, 145000, 0], [0, 0, 0, 62000], [25000, 25000, 25000, 25000]];
    const extras = [13950, 18150, 25500, 13050];
    const all = [0, 1, 2, 3];
    ['Y', 'D', 'R', 'V', 'All'].forEach((m, i) => items[i].setAttribute('data-mark', m));
    const chip = (text, ex) => { const el = document.createElement('span'); el.className = ex ? 'fc ex' : 'fc'; el.textContent = text; fly.appendChild(el); return el; };
    const W = [[.35, .405], [.405, .46], [.46, .515], [.515, .57], [.57, .63], [.64, .7]];
    const flights = [
      { win: W[0], from: items[0], item: 0, chips: [{ to: 0, el: chip('Nasi goreng · 68,000') }] },
      { win: W[1], from: items[1], item: 1, chips: [{ to: 1, el: chip('Sate lilit · 96,000') }] },
      { win: W[2], from: items[2], item: 2, chips: [{ to: 2, el: chip('Bebek betutu · 145,000') }] },
      { win: W[3], from: items[3], item: 3, chips: [{ to: 3, el: chip('Nasi campur · 62,000') }] },
      { win: W[4], from: items[4], item: 4, chips: all.map(f => ({ to: f, dx: (f - 1.5) * 40, el: chip('Es kelapa · 25,000') })) },
      { win: W[5], from: extraLine, extra: true, chips: all.map(f => ({ to: f, dx: (f - 1.5) * 44, el: chip('+' + rp(extras[f]), true) })) },
    ];
    let y0 = 230, y1 = 470, lineY = [], step = -1, addsOn = null, sent = null;
    const glow = el => { el.classList.remove('glow'); void el.offsetWidth; el.classList.add('glow'); };
    faces.forEach(f => f.el.addEventListener('animationend', () => f.el.classList.remove('glow')));
    onMeasure.push(() => {
      const fit = Math.min(table.clientWidth / 440, table.clientHeight / 700, 1.2);
      canvas.style.setProperty('--fit', fit.toFixed(4));
      const at = el => paper.offsetTop + el.offsetTop + el.offsetHeight / 2;
      lineY = lines.map(at);
      y0 = at(items[0]) - 6; y1 = at($('.paper .tot', sec)) + 4;
      const fx = paper.offsetLeft + paper.offsetWidth * .42;
      for (const f of flights) {
        const fy = at(f.from);
        for (const c of f.chips) {
          const face = faces[c.to].el;
          c.fx = fx + (c.dx || 0); c.fy = fy;
          c.tx = facesBox.offsetLeft + face.offsetLeft + face.offsetWidth / 2; c.ty = facesBox.offsetTop + face.offsetTop + 31;
          c.w = c.el.offsetWidth; c.h = c.el.offsetHeight;
        }
      }
    });
    scene(sec, p => {
      const now = p < .3 ? 0 : p < .72 ? 1 : 2;
      if (now !== step) { step = now; steps.forEach((el, i) => el.classList.toggle('on', i === now)); dots.forEach((el, i) => el.classList.toggle('on', i === now)); }
      // The scan: the app's zip runs down the paper's edge and each printed line lights as it passes
      const sp = seg(p, .05, .27), sy = lerp(y0, y1, sp);
      scan.style.setProperty('--y', sy.toFixed(1) + 'px');
      scan.style.setProperty('--y0', y0.toFixed(1) + 'px');
      scan.style.setProperty('--so', (seg(p, .03, .06) * (1 - seg(p, .27, .31))).toFixed(3));
      const flying = new Set();
      for (const f of flights) { const t = seg(p, f.win[0], f.win[1]); if (t > 0 && t < .95) flying.add(f.from); }
      lines.forEach((l, i) => { const lit = (sp > 0 && lineY[i] <= sy + 4 && p < .31) || flying.has(l); if (lit !== l._lit) { l._lit = lit; l.classList.toggle('lit', lit); } });
      const a = p >= .27 && p < .82;
      if (a !== addsOn) { addsOn = a; adds.classList.toggle('on', a); }
      // The faces stand up, and each line flies to whoever had it
      const fv = out3(seg(p, .27, .34));
      op(facesBox, fv); facesBox.style.transform = `translateY(${((1 - fv) * 18).toFixed(2)}px)`;
      const parts = [0, 0, 0, 0];
      for (const f of flights) {
        const ft = seg(p, f.win[0], f.win[1]), worth = f.extra ? extras : shares[f.item];
        let landed = true;
        for (const c of f.chips) {
          // A line shared by everyone sends one chip to each face, one after another, so they do not pile up
          const lag = f.chips.length > 1 ? c.to * .06 : 0, t = seg(ft, lag, lag + 1 - .06 * (f.chips.length - 1));
          if (t >= .9) parts[c.to] += worth[c.to]; else landed = false;
          if (t <= 0 || t >= .985) { if (c.vis) { c.vis = false; op(c.el, 0); } continue; }
          c.vis = true;
          const u = io3(seg(t, .12, .9));
          const cx = (c.fx + c.tx) / 2 + (c.dx || 0) * .4, cy = Math.min(c.fy, c.ty) - 70;
          const x = (1 - u) * (1 - u) * c.fx + 2 * (1 - u) * u * cx + u * u * c.tx;
          const y = (1 - u) * (1 - u) * c.fy + 2 * (1 - u) * u * cy + u * u * c.ty;
          const sc = lerp(.6, 1, out3(seg(t, 0, .14))) * lerp(1, .4, seg(t, .62, .95));
          op(c.el, seg(t, 0, .1) * (1 - seg(t, .86, .98)));
          c.el.style.transform = `translate3d(${(x - c.w / 2).toFixed(2)}px, ${(y - c.h / 2).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
        }
        if (!f.extra && landed !== f.got) { f.got = landed; f.from.classList.toggle('got', landed); }
      }
      faces.forEach((f, j) => {
        if (parts[j] === f.part) return;
        if (parts[j] > f.part && p < .99) glow(f.el);
        f.part = parts[j]; f.roll.set(rp(parts[j]));
      });
      // Zipped shut: the receipt gives way to the bill as it is sent
      const zq = io3(seg(p, .75, .82)), leave = io3(seg(p, .82, .88));
      op(zipbar, seg(p, .72, .75) * (1 - leave));
      zipbar.style.setProperty('--zq', zq.toFixed(4));
      op(paper, 1 - leave);
      paper.style.transform = `translateY(${(leave * 70).toFixed(2)}px) rotate(-1.6deg)`;
      const cc = out3(seg(p, .84, .9));
      op(card, cc); card.style.transform = `translateY(${((1 - cc) * 50).toFixed(2)}px) scale(${(.95 + .05 * cc).toFixed(4)})`;
      sends.forEach((s, i) => { const v = out3(seg(p, .89 + i * .02, .93 + i * .02)); op(s, v); s.style.transform = `translateY(${((1 - v) * 18).toFixed(2)}px)`; });
      const isSent = p >= .955;
      if (isSent !== sent) { sent = isSent; go.classList.toggle('done', isSent); }
    }, { still: 1 });
  }

  /* ---------- 5. The tour: one phone stays while the words beside it change ---------- */
  {
    const tour = $('.tour'), stepEls = $$('.tstep', tour), shots = $$('.dock .phone img', tour), phone = $('.dock .phone', tour);
    let spots = [], active = -1;
    onMeasure.push(() => { spots = stepEls.map(el => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }); });
    scene(tour, () => {
      const mid = scrollY + vh / 2;
      let best = 0, bd = Infinity, frac = .5;
      spots.forEach((s, i) => { const d = Math.abs(s.top + s.h / 2 - mid); if (d < bd) { bd = d; best = i; frac = clamp((mid - s.top) / s.h); } });
      if (best !== active) { active = best; stepEls.forEach((el, i) => el.classList.toggle('on', i === best)); shots.forEach((im, i) => im.classList.toggle('on', i === best)); }
      phone.style.transform = `perspective(1190px) rotateY(${((frac - .5) * -10).toFixed(3)}deg) rotateX(${((frac - .5) * 4).toFixed(3)}deg) translateY(${((frac - .5) * -22.1).toFixed(2)}px)`;
    }, { kind: 'view', still: .5, live: true });
  }

  /* ---------- 6. The sky keeps time: dawn, day, sunset, dusk, while the clock runs ---------- */
  {
    const sec = $('.time'), win = $('.window', sec);
    const skies = $$('.skies i', sec), far = $$('.clouds.far i', sec), near = $$('.clouds.near i', sec), shots = $$('.phone img', sec);
    const clock = Roll($('.clock .roll', sec)), ampm = $('.clock > span', sec), phone = $('.phone', sec);
    const P = [0, .08, .3, .42, .62, .72, .9, 1], M = [350, 362, 588, 612, 1080, 1100, 1190, 1202];
    let ww = 1000, half = null;
    onMeasure.push(() => { ww = win.clientWidth; });
    scene(sec, p => {
      let a, m;
      if (p < .36) { a = 0; m = seg(p, .08, .3); } else if (p < .67) { a = 1; m = seg(p, .42, .62); } else { a = 2; m = seg(p, .72, .9); }
      m = smooth(m);
      for (let i = 0; i < 4; i++) {
        const sky = i === a ? 1 : i === a + 1 ? m : 0;
        const cl = i === a ? 1 - m : i === a + 1 ? m : 0;
        op(skies[i], sky); op(shots[i], sky); op(far[i], cl); op(near[i], cl);
      }
      // The words turn white only as dusk comes: the sunset sky is pale, dark words read better on it
      win.style.setProperty('--lit', (a === 2 ? m : 0).toFixed(3));
      let k = 0; while (k < P.length - 2 && p > P[k + 1]) k++;
      const mins = Math.round(lerp(M[k], M[k + 1], seg(p, P[k], P[k + 1])));
      const h24 = Math.floor(mins / 60);
      clock.set(`${((h24 + 11) % 12) + 1}:${String(mins % 60).padStart(2, '0')}`);
      const pm = h24 >= 12;
      if (pm !== half) { half = pm; ampm.textContent = pm ? 'PM' : 'AM'; }
      const fx = `translate3d(${(-p * ww * .06).toFixed(1)}px, 0, 0)`, nx = `translate3d(${(-p * ww * .16).toFixed(1)}px, 0, 0)`;
      for (let i = 0; i < 4; i++) { far[i].style.transform = fx; near[i].style.transform = nx; }
      phone.style.transform = `translate3d(0, ${((.5 - p) * 37.4).toFixed(2)}px, 0) rotate(${((p - .5) * 3).toFixed(3)}deg)`;
    }, { still: .36 });
  }

  /* ---------- 7. Tiles: each comes in, then its own small motion plays ---------- */
  $$('.bento .tile').forEach((t, i) => t.style.setProperty('--d', ((i % 3) * .08).toFixed(2) + 's'));
  $$('.money span').forEach((s, i) => s.style.setProperty('--i', i));
  const arts = {
    siri(tile) {
      const box = $('.said', tile), out = $('.typed', tile), text = out.textContent;
      if (still) { box.classList.add('done'); return; }
      out.textContent = '';
      let i = 0;
      const step = () => { out.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, 34 + Math.random() * 46); else setTimeout(() => box.classList.add('done'), 260); };
      setTimeout(step, 600);
    },
    hide(tile) {
      if (still) return;
      const box = $('.hide', tile), roll = Roll($('.roll', box));
      let shown = true, seen = true;
      new IntersectionObserver(es => { seen = es[0].isIntersecting; }).observe(tile);
      setInterval(() => {
        if (!seen || document.hidden) return;
        shown = !shown; box.classList.toggle('off', !shown);
        if (shown) { roll.set('0,000,000', true); requestAnimationFrame(() => roll.set('4,899,265')); }
      }, 2600);
    },
    loan(tile) {
      const roll = Roll($('.rows .roll', tile));
      const meter = $$('.meter i', tile);
      if (still) { meter.slice(0, 6).forEach(t => t.classList.add('on')); return; }
      roll.set('+Rp0', true);
      setTimeout(() => roll.set('+Rp200,000'), 500);
      meter.slice(0, 6).forEach((t, i) => setTimeout(() => t.classList.add('on'), 650 + i * 90));
    },
  };
  const seen = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in'); seen.unobserve(e.target);
      const art = arts[e.target.dataset.art]; if (art) art(e.target);
    }
  }, { threshold: .16, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => seen.observe(el));
  $$('.tile[data-art=peek]').forEach(tile => {
    const ph = $('.peek .phone', tile);
    scene(tile, p => { ph.style.setProperty('--lift', lerp(39.1, -22.1, p).toFixed(2) + 'px'); }, { kind: 'view', still: .5 });
  });
  if (finePointer && !still) $$('.bento .tile').forEach(t => {
    t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      t.style.transition = 'transform .18s ease-out, opacity .9s';
      t.style.transform = `perspective(935px) rotateX(${((.5 - y) * 4).toFixed(2)}deg) rotateY(${((x - .5) * 5).toFixed(2)}deg) translateY(-2.55px)`;
      t.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); t.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      t.classList.add('hover');
    });
    t.addEventListener('pointerleave', () => { t.style.transition = 'transform .7s cubic-bezier(.16, 1, .3, 1)'; t.style.transform = ''; t.classList.remove('hover'); });
  });

  /* ---------- Questions open and close smoothly ---------- */
  $$('.faq details').forEach(d => {
    const ans = $('.ans', d);
    $('summary', d).addEventListener('click', e => {
      if (still || !ans.animate) return;
      e.preventDefault();
      if (d.classList.contains('closing')) return;
      if (d.open) {
        d.classList.add('closing');
        const a = ans.animate([{ height: ans.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4, 0, .2, 1)' });
        a.onfinish = () => { d.open = false; d.classList.remove('closing'); };
      } else {
        d.open = true;
        ans.animate([{ height: '0px', opacity: 0 }, { height: ans.offsetHeight + 'px', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      }
    });
  });

  /* ---------- The end: the clouds close in under the phone ---------- */
  const end = $('.end');
  scene(end, p => { end.style.setProperty('--q', out3(seg(p, .02, .46)).toFixed(4)); }, { kind: 'view', still: 1 });

  /* Once the page has loaded, the screens further down load too, and the skies (hidden until their hour comes) are decoded,
     so no phone shows an empty screen when it comes into view and the first sunset doesn't stutter */
  addEventListener('load', () => {
    const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 600);
    idle(() => {
      $$('img[loading="lazy"]').forEach(im => { im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); });
      $$('.time i[style]').forEach(i => {
        const im = new Image(); im.src = i.style.backgroundImage.slice(5, -2);
        if (im.decode) im.decode().catch(() => {});
      });
    });
  });

  /* ---------- Start ---------- */
  function settle() { measure(); for (const s of scenes) { s.p = s.still; s.fn(s.still, s); } }
  if (finePointer && !still) addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; kick(); }, { passive: true });
  let pending = false;
  const again = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; if (still) settle(); else { measure(); for (const s of scenes) s.p = -1; kick(); } }); };
  if (still) {
    // Reduce Motion: every scene stands in its finished state; the tour still changes its screen and the seam still shows how far you are
    settle();
    const live = scenes.filter(s => s.live);
    addEventListener('scroll', () => {
      for (const s of live) s.fn(aim(s, scrollY), s);
      if (seam) seam.style.setProperty('--sp', clamp(scrollY / Math.max(1, docH - vh)).toFixed(4));
    }, { passive: true });
  } else { measure(); kick(); addEventListener('scroll', kick, { passive: true }); }
  addEventListener('resize', again);
  addEventListener('load', again);
  if ('ResizeObserver' in window) new ResizeObserver(again).observe(document.body);
})();
