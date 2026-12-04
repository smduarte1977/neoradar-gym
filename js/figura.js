/* Atleta fictício "Rafa" — desenho vetorial próprio, gerado em SVG.
   Pose = ângulos absolutos (0 = para baixo, 90 = para frente/direita, 180 = para cima, -90 = para trás).
   view: 's' lado (de perfil, olhando para a direita), 'f' frente, 'b' costas. */
(function () {
  const RAD = Math.PI / 180;
  const L = { ua: 44, fa: 40, th: 58, sh: 56 };
  const C = {
    skin: '#c98d62', skinD: '#a8704a', skinFar: '#a26a45', line: '#3b2417',
    hair: '#24170f', beard: '#2e1d13', shirt: '#ff6a2c', shirtD: '#d9531c', shirtFar: '#c94a17',
    shorts: '#1e2636', shortsD: '#141a26', shoe: '#f4f6f8', sole: '#ff6a2c',
    iron: '#2b2f36', ironL: '#555c66', mach: '#8b95a3', machD: '#5f6875', pad: '#2f3a4c'
  };
  const dir = (t) => [Math.sin(t * RAD), Math.cos(t * RAD)];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const rot = (p, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
  const f1 = (n) => Math.round(n * 10) / 10;

  // Forma de um segmento (local: começa em 0,0 e desce ao longo de +y; frente = +x)
  function limbPath(len, t, fm, bm, b) {
    return `M${-t},0 C${-bm},${f1(len * 0.3)} ${-bm},${f1(len * 0.62)} ${-b},${len} A${b},${b} 0 0 0 ${b},${len} C${fm},${f1(len * 0.62)} ${fm},${f1(len * 0.3)} ${t},0 A${t},${t} 0 0 0 ${-t},0Z`;
  }
  // len = comprimento visível (encurta quando o membro aponta para fora do plano do desenho)
  const SH = {
    ua: (len = L.ua) => limbPath(len, 10.8, 9.6, 10, 6.2),
    fa: (len = L.fa) => limbPath(len, 7, 7.8, 6.6, 4.6),
    th: (len = L.th) => limbPath(len, 13.5, 13, 12, 8),
    sh: (len = L.sh) => limbPath(len, 8.2, 7.2, 9.4, 5),
  };

  let uid = 0;
  function defs(id) {
    return `<defs>
<linearGradient id="sk${id}" x1="0" x2="1"><stop offset="0" stop-color="${C.skinD}"/><stop offset=".55" stop-color="${C.skin}"/><stop offset="1" stop-color="#d9a079"/></linearGradient>
<linearGradient id="skf${id}" x1="0" x2="1"><stop offset="0" stop-color="#8e5b3a"/><stop offset="1" stop-color="${C.skinFar}"/></linearGradient>
<linearGradient id="sh${id}" x1="0" x2="1"><stop offset="0" stop-color="${C.shirtD}"/><stop offset=".6" stop-color="${C.shirt}"/><stop offset="1" stop-color="#ff8a55"/></linearGradient>
<linearGradient id="so${id}" x1="0" x2="1"><stop offset="0" stop-color="${C.shortsD}"/><stop offset="1" stop-color="${C.shorts}"/></linearGradient>
<radialGradient id="hd${id}" cx=".62" cy=".38" r=".75"><stop offset="0" stop-color="#dba27a"/><stop offset=".7" stop-color="${C.skin}"/><stop offset="1" stop-color="${C.skinD}"/></radialGradient>
</defs>`;
  }

  // ---------- Cabeças ----------
  function headSide(id) {
    return `<path d="M-2,-19C10,-19 17,-11 16.5,-3L17.5,3.5L14.5,5.5C14.5,12 10,17 3,17C-5,17 -10,12 -11,5C-16,1 -17,-8 -12,-14C-9,-17 -6,-19 -2,-19Z" fill="url(#hd${id})" stroke="${C.line}" stroke-width="1.2"/>
<ellipse cx="-3" cy="1" rx="3.6" ry="5" fill="${C.skinD}" stroke="${C.line}" stroke-width="1"/>
<path d="M14.5,7C14,13 9,17.5 2.5,17.5C-4,17.5 -8.5,13 -9.5,6L-6.5,5.5C-5,10 -1,12.5 4,12.5C8,12.5 12,10 14.5,7Z" fill="${C.beard}"/>
<path d="M10,8.5Q13,7.5 15.2,8.6" stroke="${C.beard}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<path d="M-15,1C-18,-13 -8,-21.5 3,-20.5C11,-19.8 16.5,-14 16.5,-7.5C12,-11 6,-12.5 -1,-12C-5,-9 -8,-5 -10.5,1.5Z" fill="${C.hair}"/>
<path d="M-10.5,1.5C-8,-5 -5,-9 -1,-12" stroke="#4a3426" stroke-width="1" fill="none"/>
<path d="M7,-6.8L12.8,-7.4" stroke="${C.hair}" stroke-width="2.2" stroke-linecap="round"/>
<ellipse cx="10.6" cy="-2.6" rx="1.7" ry="1.9" fill="#1b120c"/><circle cx="11.1" cy="-3.2" r=".55" fill="#fff"/>
<path d="M16.4,-1L17.6,3.6L14.8,4.6" fill="none" stroke="${C.line}" stroke-width="1" stroke-linejoin="round"/>`;
  }
  function headFront(id) {
    return `<ellipse cx="-14.5" cy="1" rx="3.4" ry="5" fill="${C.skinD}" stroke="${C.line}" stroke-width="1"/>
<ellipse cx="14.5" cy="1" rx="3.4" ry="5" fill="${C.skinD}" stroke="${C.line}" stroke-width="1"/>
<path d="M-14,-4C-14,-17 14,-17 14,-4L13.4,6C12,14 6.5,18.5 0,18.5C-6.5,18.5 -12,14 -13.4,6Z" fill="url(#hd${id})" stroke="${C.line}" stroke-width="1.2"/>
<path d="M-13.4,4C-12.5,13.5 -6.5,19.2 0,19.2C6.5,19.2 12.5,13.5 13.4,4L10.3,5C9.5,10 5.5,12.6 0,12.6C-5.5,12.6 -9.5,10 -10.3,5Z" fill="${C.beard}"/>
<path d="M-5.6,8.3Q0,5.6 5.6,8.3Q0,9.6 -5.6,8.3Z" fill="${C.beard}"/>
<path d="M-3,11.2Q0,12.6 3,11.2" stroke="#6b3a2a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<path d="M-15,-1C-17,-17 -7,-22 0,-22C8,-22 17.5,-17 15,-1C13.5,-8.5 8.5,-12.5 0,-12.5C-7.5,-12.5 -13.5,-8.5 -15,-1Z" fill="${C.hair}"/>
<ellipse cx="-5.8" cy="-2.2" rx="2.7" ry="1.9" fill="#fff"/><ellipse cx="5.8" cy="-2.2" rx="2.7" ry="1.9" fill="#fff"/>
<circle cx="-5.5" cy="-2.1" r="1.35" fill="#1b120c"/><circle cx="5.5" cy="-2.1" r="1.35" fill="#1b120c"/>
<path d="M-9,-6.2L-3,-6.8M9,-6.2L3,-6.8" stroke="${C.hair}" stroke-width="2" stroke-linecap="round"/>
<path d="M0,-1L-2,4.6L1.8,4.8" fill="none" stroke="${C.skinD}" stroke-width="1.3" stroke-linejoin="round"/>`;
  }
  function headBack() {
    return `<ellipse cx="-14.5" cy="1" rx="3.4" ry="5" fill="${C.skinD}" stroke="${C.line}" stroke-width="1"/>
<ellipse cx="14.5" cy="1" rx="3.4" ry="5" fill="${C.skinD}" stroke="${C.line}" stroke-width="1"/>
<path d="M-14,-4C-14,-17 14,-17 14,-4L13,7C11,14 6,17 0,17C-6,17 -11,14 -13,7Z" fill="${C.skin}" stroke="${C.line}" stroke-width="1.2"/>
<path d="M-14.6,4C-17,-16 -7,-22 0,-22C7,-22 17,-16 14.6,4C12,9 6,10.5 0,10.5C-6,10.5 -12,9 -14.6,4Z" fill="${C.hair}"/>
<path d="M-11,6C-6,9 6,9 11,6" stroke="#4a3426" stroke-width="1" fill="none"/>`;
  }

  // ---------- Tronco ----------
  const TORSO_S = 'M13,-2C15,-20 14,-36 15,-47C20,-55 20,-67 11,-74L6,-80L-6,-80C-12,-77 -16,-71 -15.5,-61C-15,-49 -10.5,-37 -11.5,-25C-12.5,-15 -17,-9 -15,2C-10,10 8,10 13,-2Z';
  const SHORTS_S = 'M14.6,-17L-11.8,-19.5C-13,-13 -17,-8 -15,2C-10,10 8,10 13,-2C14,-8 14.5,-12 14.6,-17Z';
  const TORSO_F = 'M10,2C13,-12 14,-26 13,-38C18,-50 26,-59 27.5,-67C27,-74 19,-77 8,-80L-8,-80C-19,-77 -27,-74 -27.5,-67C-26,-59 -18,-50 -13,-38C-14,-26 -13,-12 -10,2C-6,8 6,8 10,2Z';
  const SHORTS_F = 'M-13.6,-17L13.6,-17C16,-9 20.5,-3 23.5,3L23,9L-23,9L-23.5,3C-20.5,-3 -16,-9 -13.6,-17Z';

  function torsoSide(id) {
    return `<path d="${TORSO_S}" fill="url(#sh${id})" stroke="${C.line}" stroke-width="1.3"/>
<path d="M7,-79C4,-74 -2,-73 -6,-79" fill="${C.skin}" stroke="${C.line}" stroke-width="1"/>
<path d="M13,-45C9,-47 5,-50 3,-55" stroke="${C.shirtD}" stroke-width="1.4" fill="none"/>
<path d="${SHORTS_S}" fill="url(#so${id})" stroke="${C.line}" stroke-width="1.3"/>
<path d="M14.6,-17L-11.8,-19.5" stroke="#38445c" stroke-width="2.4"/>`;
  }
  function torsoFront(id, back) {
    const det = back
      ? `<path d="M0,-78L0,-22" stroke="${C.shirtD}" stroke-width="1.4"/><path d="M-20,-60C-12,-50 -9,-42 -9,-34M20,-60C12,-50 9,-42 9,-34" stroke="${C.shirtD}" stroke-width="1.3" fill="none"/>`
      : `<path d="M-9,-79C-6,-70 6,-70 9,-79" fill="${C.skin}" stroke="${C.line}" stroke-width="1"/>
<path d="M-17,-55C-11,-50 -4,-50 0,-53C4,-50 11,-50 17,-55" stroke="${C.shirtD}" stroke-width="1.4" fill="none"/>
<path d="M0,-50L0,-24M-6,-42L6,-42M-6,-33L6,-33" stroke="${C.shirtD}" stroke-width="1.1" opacity=".7"/>`;
    return `<path d="${TORSO_F}" fill="url(#sh${id})" stroke="${C.line}" stroke-width="1.3"/>${det}
<path d="${SHORTS_F}" fill="url(#so${id})" stroke="${C.line}" stroke-width="1.3"/>
<path d="M-13.6,-17L13.6,-17" stroke="#38445c" stroke-width="2.4"/><path d="M0,-12L0,6" stroke="#38445c" stroke-width="1.2"/>`;
  }

  // ---------- Peças ----------
  const seg = (p, ang, d, fill, extra = '') =>
    `<g transform="translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(-ang)})"><path d="${d}" fill="${fill}" stroke="${C.line}" stroke-width="1.2"/>${extra}</g>`;
  // mão fechada (punho), orientada pelo antebraço
  const hand = (p, ang, fill) => `<g transform="translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(-ang)})"><path d="M-5.6,-1C-6.4,4 -5.4,9.5 0,10C5.4,9.5 6.6,4 5.6,-1C3.5,-3.4 -3.5,-3.4 -5.6,-1Z" fill="${fill}" stroke="${C.line}" stroke-width="1.2"/><path d="M5,1.5C7.2,3.5 6.6,6.6 4.4,7.4" fill="none" stroke="${C.line}" stroke-width="1"/><path d="M-4,6.5L3,6.5" stroke="${C.skinD}" stroke-width=".9"/></g>`;
  const thighShorts = (id) => `<path d="M-14,-2L14,-2L13.6,24C6,27 -6,27 -13,24Z" fill="url(#so${id})" stroke="${C.line}" stroke-width="1.2"/>`;
  function shoeSide(K) {
    return `<g transform="rotate(${K || 0},0,${L.sh})"><path d="M-7.5,${L.sh - 5}L-8,${L.sh + 7}L23,${L.sh + 7}C25.5,${L.sh + 7} 25.5,${L.sh + 1} 20,${L.sh}L7,${L.sh - 6}Z" fill="${C.shoe}" stroke="${C.line}" stroke-width="1.2"/>
<path d="M-8,${L.sh + 4.6}L24.6,${L.sh + 4.6}" stroke="${C.sole}" stroke-width="2.6"/><path d="M2,${L.sh - 3.5}L6,${L.sh + 1}M6,${L.sh - 5}L10,${L.sh}" stroke="#b9c0c9" stroke-width="1.2"/></g>`;
  }
  function shoeFront() {
    return `<path d="M-7.5,${L.sh - 3}L7.5,${L.sh - 3}L9,${L.sh + 9}L-9,${L.sh + 9}Z" fill="${C.shoe}" stroke="${C.line}" stroke-width="1.2"/><path d="M-9,${L.sh + 7}L9,${L.sh + 7}" stroke="${C.sole}" stroke-width="2.6"/>`;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(a0, b0, t) {
    const a = Object.assign({}, BASE, a0), b = Object.assign({}, a, b0);
    if (a0.ao || b0.ao) { a.ao = a0.ao || a.Ao; b.ao = b0.ao || a.ao; }
    const o = {};
    for (const k of Object.keys(a)) {
      const va = a[k], vb = b[k] === undefined ? va : b[k];
      if (typeof va === 'number') o[k] = lerp(va, vb, t);
      else if (Array.isArray(va) && typeof va[0] === 'number') o[k] = va.map((x, i) => lerp(x, vb[i] === undefined ? x : vb[i], t));
      else o[k] = va;
    }
    for (const k of Object.keys(b)) if (!(k in o)) o[k] = b[k];
    if (a.ik) { ikArm(o, a, b, t, 'A', 'Ao'); ikArm(o, a, b, t, 'a', 'ao'); }
    return o;
  }
  // Cinemática inversa: a mão (ou barra) anda em linha reta entre o início e o fim,
  // como na execução real de supinos, remadas e puxadas. O cotovelo se ajusta sozinho.
  const ang = (v) => Math.atan2(v[0], v[1]) / RAD;
  function ikArm(o, a, b, t, K, KO) {
    const oa = a[KO] || a.Ao || [0, 0], ob = b[KO] || b.Ao || oa;
    const vec = (P, O) => { const lu = L.ua * Math.cos(O[0] * RAD), lf = L.fa * Math.cos(O[1] * RAD); return add(add([0, 0], dir(P[0]), lu), dir(P[1]), lf); };
    const va = vec(a[K], oa), vb = vec(b[K], ob);
    const v = [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)];
    const O = [lerp(oa[0], ob[0], t), lerp(oa[1], ob[1], t)];
    const lu = L.ua * Math.cos(O[0] * RAD), lf = L.fa * Math.cos(O[1] * RAD);
    let d = Math.hypot(v[0], v[1]);
    d = Math.max(Math.abs(lu - lf) + 0.5, Math.min(lu + lf - 0.05, d));
    const tv = ang(v);
    let side = ((a[K][0] - ang(va)) % 360 + 540) % 360 - 180;
    if (Math.abs(side) < 1) side = ((b[K][0] - ang(vb)) % 360 + 540) % 360 - 180;
    const al = Math.acos(Math.max(-1, Math.min(1, (lu * lu + d * d - lf * lf) / (2 * lu * d)))) / RAD;
    const tu = tv + (side >= 0 ? al : -al);
    const el = add([0, 0], dir(tu), lu), hd = add([0, 0], dir(tv), d);
    o[K] = [tu, ang([hd[0] - el[0], hd[1] - el[1]])];
    o[KO] = O;
  }

  const BASE = { x: 150, y: 190, T: 180, H: 0, E: 0, K: 0, k: 0, salto: 0, A: [4, 8], a: [-4, 4], L: [2, 0], l: [-3, -2], Ao: [0, 0] };

  // Cinemática: devolve todas as articulações em coordenadas do desenho
  function solve(p0, view) {
    const p = Object.assign({}, BASE, p0);
    const rT = 180 - p.T, d = p.rel ? p.T - 180 : 0;
    const hip = [p.x, p.y];
    const tl = (q) => add(hip, rot(q, rT));
    const J = { p, rT, hip, view };
    J.neck = tl([0, -80]);
    J.head = add(J.neck, dir(p.T + p.H), 24);
    const fr = view !== 's';
    const sgnA = fr ? -1 : 1; // braço/perna "longe" espelhados na vista frontal
    J.sN = tl(fr ? [23, -70 + p.E] : [-3, -70 + p.E]);
    J.sF = tl(fr ? [-23, -70 + p.E] : [-3, -70 + p.E]);
    J.hN = tl(fr ? [10.5, -2] : [0, -2]);
    J.hF = tl(fr ? [-10.5, -2] : [0, -2]);
    const aN = [p.A[0] + d, p.A[1] + d], aF = fr ? [sgnA * (p.a[0]) + d, sgnA * (p.a[1]) + d] : [p.a[0] + d, p.a[1] + d];
    const lN = [p.L[0], p.L[1]], lF = fr ? [-p.l[0], -p.l[1]] : [p.l[0], p.l[1]];
    J.ang = { aN, aF, lN, lF };
    const cs = (g) => Math.cos(g * RAD), AoN = p.Ao || [0, 0], AoF = p.ao || AoN;
    J.len = { uaN: L.ua * cs(AoN[0]), faN: L.fa * cs(AoN[1]), uaF: L.ua * cs(AoF[0]), faF: L.fa * cs(AoF[1]) };
    J.eN = add(J.sN, dir(aN[0]), J.len.uaN); J.wN = add(J.eN, dir(aN[1]), J.len.faN);
    J.eF = add(J.sF, dir(aF[0]), J.len.uaF); J.wF = add(J.eF, dir(aF[1]), J.len.faF);
    J.gN = add(J.wN, dir(aN[1]), 4.5); J.gF = add(J.wF, dir(aF[1]), 4.5); // ponto da pegada
    J.kN = add(J.hN, dir(lN[0]), L.th); J.anN = add(J.kN, dir(lN[1]), L.sh - 0);
    J.kF = add(J.hF, dir(lF[0]), L.th); J.anF = add(J.kF, dir(lF[1]), L.sh);
    // pés (pontos mais baixos para apoiar no chão)
    const footPts = (knee, ang, K) => {
      const pts = fr ? [[-9, L.sh + 9], [9, L.sh + 9]] : [[-8, L.sh + 7], [24, L.sh + 7]];
      return pts.map((q) => { const r = fr ? q : add([0, L.sh], rot([q[0], q[1] - L.sh], K)); return add(knee, rot(r, -ang)); });
    };
    J.fN = footPts(J.kN, lN[1], p.K); J.fF = footPts(J.kF, lF[1], p.k || p.K);
    return J;
  }
  function shift(J, dx, dy) {
    for (const k of Object.keys(J)) {
      const v = J[k];
      if (Array.isArray(v) && typeof v[0] === 'number' && v.length === 2) J[k] = [v[0] + dx, v[1] + dy];
    }
    J.fN = J.fN.map((q) => [q[0] + dx, q[1] + dy]); J.fF = J.fF.map((q) => [q[0] + dx, q[1] + dy]);
  }
  const FLOOR = 300;
  function anchor(J, an) {
    if (!an) return;
    const [kind, x, y] = an;
    if (kind === 'chao') {
      const ys = [...J.fN, ...J.fF].map((q) => q[1]);
      shift(J, 0, FLOOR - Math.max(...ys));
    } else {
      const map = { mao: J.gN, pescoco: J.neck, ombro: J.sN, quadril: J.hip, pe: J.fN[1], joelho: J.kN };
      const pt = map[kind];
      shift(J, x === null ? 0 : x - pt[0], y === null ? 0 : y - pt[1]);
    }
  }

  // ---------- Acessórios ----------
  function dumbbellSide(p) { return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="11" fill="${C.iron}" stroke="#111" stroke-width="1.2"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="6.5" fill="${C.ironL}"/>` ; }
  function dumbbellAlong(p, ang) { return `<g transform="translate(${f1(p[0])},${f1(p[1])}) rotate(${f1(-ang)})"><rect x="-2.5" y="-18" width="5" height="36" rx="2" fill="${C.ironL}"/><rect x="-8" y="-22" width="16" height="10" rx="3" fill="${C.iron}"/><rect x="-8" y="12" width="16" height="10" rx="3" fill="${C.iron}"/></g>`; }
  function plateSide(p, r = 24) { return `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${C.iron}" stroke="#111" stroke-width="1.4"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r * 0.62}" fill="none" stroke="${C.ironL}" stroke-width="2"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="4" fill="#9aa3ad"/>`; }
  function dumbbellFront(p) { return `<g transform="translate(${f1(p[0])},${f1(p[1])})"><rect x="-15" y="-2.5" width="30" height="5" rx="2" fill="${C.ironL}"/><rect x="-21" y="-8" width="9" height="16" rx="3" fill="${C.iron}"/><rect x="12" y="-8" width="9" height="16" rx="3" fill="${C.iron}"/></g>`; }
  function barFront(a, b, plates = true) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
    return `<g transform="translate(${f1(mx)},${f1(my)}) rotate(${f1(ang)})"><rect x="-75" y="-2.6" width="150" height="5.2" rx="2" fill="${C.ironL}"/>${plates ? `<rect x="-88" y="-24" width="12" height="48" rx="3" fill="${C.iron}"/><rect x="76" y="-24" width="12" height="48" rx="3" fill="${C.iron}"/><rect x="-98" y="-17" width="8" height="34" rx="2" fill="${C.iron}"/><rect x="90" y="-17" width="8" height="34" rx="2" fill="${C.iron}"/>` : ''}</g>`;
  }
  function cable(p, q) { return `<path d="M${f1(q[0])},${f1(q[1])}L${f1(p[0])},${f1(p[1])}" stroke="#1d1f24" stroke-width="2"/><circle cx="${q[0]}" cy="${q[1]}" r="6" fill="${C.machD}" stroke="#333" stroke-width="1.2"/>`; }

  const ST = {
    m: `fill="none" stroke="${C.mach}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`,
    mL: `fill="none" stroke="${C.machD}" stroke-width="11" stroke-linecap="round"`,
    pad: `fill="${C.pad}" stroke="#111" stroke-width="1.2"`,
    padL: `fill="none" stroke="${C.pad}" stroke-width="13" stroke-linecap="round"`,
    ferro: `fill="${C.iron}" stroke="#111" stroke-width="1.2"`,
    mat: `fill="none" stroke="#3aa17e" stroke-width="5" stroke-linecap="round"`,
    deck: `fill="#3b4250" stroke="#222" stroke-width="1.2"`
  };
  function props(list, J, layer) {
    let s = '';
    for (const pr of list || []) {
      const [t, a, b, c] = pr;
      const H = a === 'a' ? J.gF : J.gN;
      const front = a === 'a' ? 'far' : 'near';
      if (layer === 'bg') {
        if (t === 'path') s += `<path d="${a}" ${ST[b || 'm']}/>`;
        if (t === 'cabo') s += cable(H, [b, c]);
        if (t === 'cabo2') s += cable(J.gN, [pr[2], pr[3]]) + cable(J.gF, [pr[4], pr[5]]);
        if (t === 'barraCostas') s += plateSide(add(J.neck, rot([-16, 10], J.rT)), 20);
        if (t === 'caboPe') s += cable(J.anN, [a, b]);
        if (t === 'elastico') s += `<path d="M${f1(J.anN[0])},${f1(J.anN[1] + 8)}L${f1(J.anF[0])},${f1(J.anF[1] + 8)}" stroke="#2ea36b" stroke-width="5" stroke-linecap="round"/>`;
        if (t === 'plataforma') { const f = J.fN; const m = [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2]; const ang = Math.atan2(f[1][1] - f[0][1], f[1][0] - f[0][0]) / RAD; s += `<g transform="translate(${f1(m[0])},${f1(m[1])}) rotate(${f1(ang)})"><rect x="-34" y="0" width="68" height="9" rx="3" fill="${C.machD}"/><rect x="-6" y="9" width="12" height="40" fill="${C.mach}"/></g>`; }
      }
      const disco = t === 'halter' || t === 'anilha';
      if (disco && front === 'near' ? layer === 'nearTop' : layer === front) {
        if (t === 'halter') s += dumbbellSide(H);
        if (t === 'halterV') s += dumbbellAlong(H, (a === 'a' ? J.ang.aF : J.ang.aN)[1] + 90);
        if (t === 'anilha') s += plateSide(H, b || 24);
        if (t === 'pegador') s += `<rect x="${f1(H[0] - 9)}" y="${f1(H[1] - 3)}" width="18" height="6" rx="3" fill="#222"/>`;
        if (t === 'rolo') { const an = a === 'a' ? J.anF : J.anN; s += `<circle cx="${f1(an[0] + (b || 0))}" cy="${f1(an[1] + (c || 0))}" r="8" fill="${C.pad}" stroke="#111"/>`; }
      }
      if (layer === 'top') {
        if (t === 'barraF') s += barFront(J.gN, J.gF, b !== false);
        if (t === 'halterF') { s += dumbbellFront(J.gN) + dumbbellFront(J.gF); }
        if (t === 'halterC') { const m = [(J.gN[0] + J.gF[0]) / 2, (J.gN[1] + J.gF[1]) / 2 + 12]; s += `<g transform="translate(${f1(m[0])},${f1(m[1])})"><rect x="-3" y="-16" width="6" height="32" fill="${C.ironL}"/><rect x="-15" y="10" width="30" height="10" rx="3" fill="${C.iron}"/><rect x="-15" y="-20" width="30" height="8" rx="3" fill="${C.iron}"/></g>`; }
        if (t === 'path2') s += `<path d="${a}" ${ST[b || 'm']}/>`;
        if (t === 'anilhaQuadril') s += plateSide(add(J.hip, rot([20, -6], J.rT)), 22);
      }
    }
    return s;
  }

  function render(pose, ex, id) {
    const view = ex.view || 's';
    const J = solve(pose, view);
    anchor(J, ex.anchor || (ex.chao !== false ? ['chao'] : null));
    if (J.p.salto) shift(J, 0, -J.p.salto);
    const p = J.p, a = J.ang;
    const shortsN = view === 's' ? thighShorts(id) : thighShorts(id);
    const far = view === 's';
    const skinFar = far ? `url(#skf${id})` : `url(#sk${id})`;
    let s = '';
    s += props(ex.props, J, 'bg');
    const legF = seg(J.hF, a.lF[0], SH.th(), skinFar, thighShorts(id)) + seg(J.kF, a.lF[1], SH.sh(), skinFar, view === 's' ? shoeSide(p.k || p.K) : shoeFront());
    const legN = seg(J.hN, a.lN[0], SH.th(), `url(#sk${id})`, shortsN) + seg(J.kN, a.lN[1], SH.sh(), `url(#sk${id})`, view === 's' ? shoeSide(p.K) : shoeFront());
    const ln = J.len;
    const armF = seg(J.sF, a.aF[0], SH.ua(ln.uaF), skinFar) + seg(J.eF, a.aF[1], SH.fa(ln.faF), skinFar);
    const armN = seg(J.sN, a.aN[0], SH.ua(ln.uaN), `url(#sk${id})`, ln.uaN > 30 ? `<path d="M3,${f1(ln.uaN * 0.28)}C6,${f1(ln.uaN * 0.42)} 6,${f1(ln.uaN * 0.6)} 3,${f1(ln.uaN * 0.74)}" stroke="${C.skinD}" stroke-width="1.2" fill="none"/>` : '') + seg(J.eN, a.aN[1], SH.fa(ln.faN), `url(#sk${id})`);
    const handF = hand(J.wF, a.aF[1], far ? C.skinFar : C.skin), handN = hand(J.wN, a.aN[1], C.skin);
    const neck = `<path d="M${f1(J.neck[0])},${f1(J.neck[1])}L${f1(add(J.neck, dir(p.T + p.H), 10)[0])},${f1(add(J.neck, dir(p.T + p.H), 10)[1])}" stroke="${C.line}" stroke-width="15.5" stroke-linecap="round"/><path d="M${f1(J.neck[0])},${f1(J.neck[1])}L${f1(add(J.neck, dir(p.T + p.H), 10)[0])},${f1(add(J.neck, dir(p.T + p.H), 10)[1])}" stroke="${C.skin}" stroke-width="13" stroke-linecap="round"/>`;
    const hrot = 180 - (p.T + p.H);
    const head = `<g transform="translate(${f1(J.head[0])},${f1(J.head[1])}) rotate(${f1(hrot)})">${view === 's' ? headSide(id) : view === 'f' ? headFront(id) : headBack()}</g>`;
    const torso = `<g transform="translate(${f1(J.hip[0])},${f1(J.hip[1])}) rotate(${f1(J.rT)})">${view === 's' ? torsoSide(id) : torsoFront(id, view === 'b')}</g>`;
    if (view === 's') {
      s += armF + props(ex.props, J, 'far') + handF + legF + neck + torso + legN + head + armN + props(ex.props, J, 'near') + handN + props(ex.props, J, 'nearTop');
    } else {
      s += legF + legN + neck + torso + head + armF + armN + props(ex.props, J, 'far') + props(ex.props, J, 'near') + handF + handN + props(ex.props, J, 'nearTop');
    }
    s += props(ex.props, J, 'top');
    return s;
  }

  // Trajetória: linha tracejada mostrando o caminho da mão/barra (ou do pé/quadril)
  function trilha(ex) {
    if (!ex.b || ex.cardio || ex.trilha === false) return '';
    const A = Object.assign({}, BASE, ex.a), B = Object.assign({}, A, ex.b);
    const dif = (k) => JSON.stringify(A[k]) !== JSON.stringify(B[k]);
    const key = ex.trilha || (dif('A') || dif('Ao') ? 'gN' : dif('L') ? 'anN' : 'neck');
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const J = solve(mix(ex.a, ex.b, i / 16), ex.view || 's');
      anchor(J, ex.anchor || (ex.chao !== false ? ['chao'] : null));
      pts.push(J[key]);
    }
    const d = 'M' + pts.map((q) => f1(q[0]) + ',' + f1(q[1])).join('L');
    const e = pts[pts.length - 1], s = pts[0];
    if (Math.hypot(e[0] - s[0], e[1] - s[1]) < 8) return '';
    return `<path d="${d}" fill="none" stroke="#18a87a" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round" opacity=".85"/><circle cx="${f1(s[0])}" cy="${f1(s[1])}" r="4" fill="#18a87a"/><circle cx="${f1(e[0])}" cy="${f1(e[1])}" r="4" fill="none" stroke="#18a87a" stroke-width="2.5"/>`;
  }

  function svgFor(ex, opts = {}) {
    const id = ++uid;
    const pose = mix(ex.a, ex.b || ex.a, opts.t === undefined ? (ex.thumb === 'a' ? 0 : ex.suave ? 0.5 : 1) : opts.t);
    const floor = ex.chao !== false || ex.piso ? `<ellipse cx="150" cy="${FLOOR + 2}" rx="110" ry="7" fill="currentColor" opacity=".08"/>` : '';
    return `<svg viewBox="0 0 300 320" class="fig${opts.fit ? ' fit' : ''}" role="img" aria-label="${ex.nome || ''}" data-id="${id}">${defs(id)}${floor}${opts.trilha ? `<g class="tr">${trilha(ex)}</g>` : ''}<g class="fg">${render(pose, ex, id)}</g></svg>`;
  }

  // ---------- Animação ----------
  const live = new Set();
  function animate(el, ex) {
    const svg = el.querySelector('svg.fig');
    if (!svg) return;
    const id = svg.dataset.id;
    const g = svg.querySelector('g.fg');
    const it = { el, g, ex, id, t0: performance.now(), vel: 1, pausado: false, ms: 0, last: performance.now() };
    live.add(it);
    if (live.size === 1) requestAnimationFrame(tick);
    return {
      velocidade(v) { it.vel = v; },
      pausar(t) { it.pausado = true; it.g.innerHTML = render(mix(ex.a, ex.b || ex.a, t), ex, id); },
      tocar() { it.pausado = false; },
      get pausado() { return it.pausado; }
    };
  }
  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  function phase(ms, ex) {
    const dur = ex.dur || 2800;
    const x = (ms % dur) / dur;
    if (ex.suave) return 0.5 - 0.5 * Math.cos(2 * Math.PI * x);
    if (x < 0.12) return 0; if (x < 0.5) return ease((x - 0.12) / 0.38);
    if (x < 0.62) return 1; return 1 - ease((x - 0.62) / 0.38);
  }
  function tick(now) {
    for (const it of live) {
      if (!document.body.contains(it.el)) { live.delete(it); continue; }
      const dt = now - it.last; it.last = now;
      if (it.pausado) continue;
      it.ms += dt * it.vel;
      const t = phase(it.ms, it.ex);
      it.g.innerHTML = render(mix(it.ex.a, it.ex.b || it.ex.a, t), it.ex, it.id);
    }
    if (live.size) requestAnimationFrame(tick);
  }
  function stopAll() { live.clear(); }
  // Enquadra o desenho grande considerando o início e o fim do movimento
  function enquadrar(el, ex) {
    const svg = el.querySelector('svg.fig'); if (!svg) return;
    const g = svg.querySelector('g.fg'), id = svg.dataset.id, keep = g.innerHTML;
    const boxes = [];
    for (const t of [0, 0.5, 1]) { g.innerHTML = render(mix(ex.a, ex.b || ex.a, t), ex, id); boxes.push(g.getBBox()); }
    const tr = svg.querySelector('g.tr'); if (tr && tr.firstChild) boxes.push(tr.getBBox());
    g.innerHTML = keep;
    const x0 = Math.min(...boxes.map((b) => b.x)), y0 = Math.min(...boxes.map((b) => b.y));
    const x1 = Math.max(...boxes.map((b) => b.x + b.width)), y1 = Math.max(...boxes.map((b) => b.y + b.height));
    const p = 14;
    svg.setAttribute('viewBox', `${f1(x0 - p)} ${f1(y0 - p)} ${f1(x1 - x0 + 2 * p)} ${f1(y1 - y0 + 2 * p)}`);
  }

  // Enquadra o desenho (para miniaturas): recorta em volta do atleta e aparelhos
  function fit(root) {
    (root || document).querySelectorAll('svg.fig.fit:not([data-fit])').forEach((svg) => {
      try {
        const b = svg.querySelector('g.fg').getBBox();
        if (!b.width) return;
        const s = Math.max(b.width, b.height) * 1.08, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
        svg.setAttribute('viewBox', `${f1(cx - s / 2)} ${f1(cy - s / 2)} ${f1(s)} ${f1(s)}`);
        svg.dataset.fit = 1;
      } catch (e) {}
    });
  }
  window.Figura = { svgFor, animate, stopAll, fit, enquadrar, C, _solve: (p, v) => solve(p, v), _mix: (a, b, t) => mix(a, b, t) };
})();
