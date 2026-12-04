/* IA de antes/depois: roda no próprio navegador (MediaPipe Pose). A foto não sai do aparelho.
   Mede a silhueta (ombros, cintura, quadril) em proporção ao tamanho do tronco, então funciona mesmo com fotos em distâncias diferentes. */
(function () {
  // Tudo vem do próprio app (pasta vendor), então funciona offline depois da primeira abertura
  const BASE = new URL('vendor/mediapipe/', document.baseURI).href;
  let lmP = null;

  async function carregar() {
    if (lmP) return lmP;
    lmP = (async () => {
      const v = await import(BASE + 'vision_bundle.mjs');
      const fs = { wasmLoaderPath: BASE + 'wasm/vision_wasm_internal.js', wasmBinaryPath: BASE + 'wasm/vision_wasm_internal.wasm' };
      return v.PoseLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: BASE + 'pose_landmarker_lite.task', delegate: 'CPU' },
        runningMode: 'IMAGE', numPoses: 1, outputSegmentationMasks: true
      });
    })();
    lmP.catch(() => (lmP = null));
    return lmP;
  }

  function largura(mask, w, h, y, cx) {
    const row = Math.max(0, Math.min(h - 1, Math.round(y)));
    let x0 = Math.round(cx), x1 = Math.round(cx);
    if (mask[row * w + x0] < 0.5) return 0;
    while (x0 > 0 && mask[row * w + x0 - 1] >= 0.5) x0--;
    while (x1 < w - 1 && mask[row * w + x1 + 1] >= 0.5) x1++;
    return x1 - x0;
  }

  async function medir(img) {
    const lm = await carregar();
    const r = lm.detect(img);
    if (!r.landmarks || !r.landmarks.length) throw new Error('sem-pessoa');
    const p = r.landmarks[0];
    const m = r.segmentationMasks && r.segmentationMasks[0];
    if (!m) throw new Error('sem-mascara');
    const w = m.width, h = m.height, mask = m.getAsFloat32Array();
    const P = (i) => ({ x: p[i].x * w, y: p[i].y * h, v: p[i].visibility ?? 1 });
    const oE = P(11), oD = P(12), qE = P(23), qD = P(24);
    if (Math.min(oE.v, oD.v, qE.v, qD.v) < 0.4) { m.close(); throw new Error('corpo-cortado'); }
    const ombro = { x: (oE.x + oD.x) / 2, y: (oE.y + oD.y) / 2 }, quad = { x: (qE.x + qD.x) / 2, y: (qE.y + qD.y) / 2 };
    const tronco = Math.hypot(ombro.x - quad.x, ombro.y - quad.y);
    const at = (k) => ({ x: ombro.x + (quad.x - ombro.x) * k, y: ombro.y + (quad.y - ombro.y) * k });
    const linha = (k) => { const c = at(k); return largura(mask, w, h, c.y, c.x); };
    // ombro um pouco abaixo da articulação (deltoide), cintura no ponto mais fino entre 55% e 85% do tronco, quadril logo abaixo da articulação
    const wOmbro = Math.max(linha(0.08), linha(0.12));
    let wCint = Infinity; for (let k = 0.55; k <= 0.86; k += 0.03) { const l = linha(k); if (l > 0) wCint = Math.min(wCint, l); }
    const wQuad = Math.max(linha(1.05), linha(1.12));
    // área da silhueta na faixa do tronco
    let area = 0; const y0 = Math.round(ombro.y), y1 = Math.round(quad.y);
    for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = 0; x < w; x++) if (mask[y * w + x] >= 0.5) area++;
    m.close();
    if (!isFinite(wCint) || !wOmbro) throw new Error('silhueta');
    return { ombro: wOmbro / tronco, cintura: wCint / tronco, quadril: wQuad / tronco, vShape: wOmbro / wCint, area: area / (tronco * tronco), visib: Math.min(oE.v, oD.v, qE.v, qD.v) };
  }

  const pct = (a, b) => ((b - a) / a) * 100;
  function comparar(A, B) {
    const d = { cintura: pct(A.cintura, B.cintura), ombro: pct(A.ombro, B.ombro), quadril: pct(A.quadril, B.quadril), vShape: pct(A.vShape, B.vShape), area: pct(A.area, B.area) };
    const f = (x) => (x > 0 ? '+' : '') + x.toFixed(1).replace('.', I18N.lang === 'en' ? '.' : ',') + '%';
    const frases = [];
    const LIM = 2.5; // abaixo disso é variação de foto, não de corpo
    if (d.cintura <= -LIM) frases.push(L(`Cintura mais fina em relação ao tronco (${f(d.cintura)}).`, `Waist slimmer relative to the torso (${f(d.cintura)}).`));
    else if (d.cintura >= LIM) frases.push(L(`Cintura mais larga em relação ao tronco (${f(d.cintura)}).`, `Waist wider relative to the torso (${f(d.cintura)}).`));
    if (d.ombro >= LIM) frases.push(L(`Ombros mais largos (${f(d.ombro)}): sinal de ganho muscular em ombros e costas.`, `Broader shoulders (${f(d.ombro)}): a sign of muscle gain in shoulders and back.`));
    else if (d.ombro <= -LIM) frases.push(L(`Ombros um pouco mais estreitos na foto (${f(d.ombro)}).`, `Shoulders slightly narrower in the photo (${f(d.ombro)}).`));
    if (d.vShape >= LIM) frases.push(L(`Formato em V melhorou (${f(d.vShape)} na relação ombro/cintura).`, `V-shape improved (${f(d.vShape)} shoulder-to-waist ratio).`));
    if (d.area <= -LIM) frases.push(L(`Silhueta do tronco menor (${f(d.area)}), compatível com perda de gordura.`, `Smaller torso silhouette (${f(d.area)}), consistent with fat loss.`));
    else if (d.area >= LIM) frases.push(L(`Silhueta do tronco maior (${f(d.area)}).`, `Larger torso silhouette (${f(d.area)}).`));
    if (!frases.length) frases.push(L('Sem diferença clara entre as fotos (menos de 2,5% nas medidas). Continue e compare de novo em 4 a 6 semanas.', 'No clear difference between the photos (under 2.5% on every measure). Keep going and compare again in 4 to 6 weeks.'));
    return { d, frases };
  }

  window.IAFotos = { carregar, medir, comparar };
})();
