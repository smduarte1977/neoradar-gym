/* "Personal": monta divisões de treino a partir do catálogo, sem internet e sem servidor. */
(function () {
  const DIVISOES = {
    2: [
      { nome: 'A', grupos: ['peito', 'costas', 'perna', 'abdomen'] },
      { nome: 'B', grupos: ['ombro', 'gluteo', 'biceps', 'triceps', 'panturrilha'] }
    ],
    3: [
      { nome: 'A', grupos: ['peito', 'ombro', 'triceps'] },
      { nome: 'B', grupos: ['costas', 'biceps', 'abdomen'] },
      { nome: 'C', grupos: ['perna', 'gluteo', 'panturrilha'] }
    ],
    4: [
      { nome: 'A', grupos: ['peito', 'triceps'] },
      { nome: 'B', grupos: ['costas', 'biceps'] },
      { nome: 'C', grupos: ['perna', 'gluteo', 'panturrilha'] },
      { nome: 'D', grupos: ['ombro', 'abdomen'] }
    ],
    5: [
      { nome: 'A', grupos: ['peito', 'abdomen'] },
      { nome: 'B', grupos: ['costas'] },
      { nome: 'C', grupos: ['perna', 'panturrilha'] },
      { nome: 'D', grupos: ['ombro', 'abdomen'] },
      { nome: 'E', grupos: ['biceps', 'triceps', 'gluteo'] }
    ]
  };
  DIVISOES[6] = [...DIVISOES[3], ...DIVISOES[3]].map((d, i) => ({ ...d, nome: 'ABCDEF'[i] }));
  const GRANDES = ['peito', 'costas', 'perna'];
  const OBJ = {
    hipertrofia: { s: 3, r: '8-12', cardio: 0 },
    forca: { s: 4, r: '5-6', cardio: 0 },
    emagrecer: { s: 3, r: '12-15', cardio: 2 },
    condicionamento: { s: 3, r: '15-20', cardio: 1 }
  };
  const DIFICEIS = ['terra', 'barra-fixa', 'mergulho-paralelas', 'agachamento'];
  // Distribuição dos dias na semana (0 = domingo)
  const DIAS = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };

  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function sessao(grupos, cfg, r, nome) {
    const o = OBJ[cfg.objetivo] || OBJ.hipertrofia;
    const total = { 30: 5, 45: 7, 60: 9, 75: 11 }[cfg.tempo] || 7;
    const pool = EXERCICIOS.filter((e) => !e.cardio && !(cfg.nivel === 'iniciante' && DIFICEIS.includes(e.id)));
    // quantos exercícios por grupo
    const peso = grupos.map((g) => (GRANDES.includes(g) ? 3 : g === 'abdomen' || g === 'panturrilha' ? 1 : 2) + ((cfg.foco || []).includes(g) ? 1 : 0));
    const soma = peso.reduce((a, b) => a + b, 0);
    const itens = [];
    const qtd = peso.map((p) => Math.max(1, Math.floor((p / soma) * total)));
    for (let k = 0; qtd.reduce((a, b) => a + b, 0) < total && k < 20; k++) {
      const i = peso.indexOf(Math.max(...peso.filter((_, j) => qtd[j] < peso[j] + 2)));
      if (i < 0) break; qtd[i]++;
    }
    grupos.forEach((g, i) => {
      const n = qtd[i];
      const op = shuffle(pool.filter((e) => e.grupo === g), r).slice(0, n);
      op.forEach((e) => {
        let s = o.s, rep = o.r;
        if (g === 'abdomen') rep = '15-20';
        if (g === 'panturrilha') rep = '15-20';
        if (e.id === 'prancha') rep = '30-45 s';
        if (cfg.nivel === 'avancado' && s < 4) s += 1;
        if (cfg.nivel === 'iniciante') s = Math.min(s, 3);
        itens.push({ ex: e.id, s, r: rep });
      });
    });
    if (o.cardio) {
      const c = shuffle(['esteira', 'eliptico', 'bicicleta'], r);
      itens.unshift({ ex: c[0], s: 1, r: '5-10 min', obs: 'aquecimento' });
      if (o.cardio > 1) itens.push({ ex: c[1], s: 1, r: '15-20 min', obs: 'final do treino' });
    } else {
      itens.unshift({ ex: 'eliptico', s: 1, r: '5 min', obs: 'aquecimento' });
    }
    const nomes = grupos.map((g) => (GRUPOS.find((x) => x.id === g) || {}).nome).join(', ');
    return { id: 'p-' + Date.now().toString(36) + '-' + nome, nome: 'Treino ' + nome, desc: nomes, itens };
  }

  function plano(cfg, seed) {
    const r = rng(seed || Date.now());
    const div = DIVISOES[cfg.dias] || DIVISOES[3];
    const treinos = div.map((d) => sessao(d.grupos, cfg, r, d.nome));
    return { treinos, dias: DIAS[cfg.dias] || DIAS[3] };
  }

  // Sugestão para hoje: grupos treinados há mais tempo
  function hoje(hist, cfg, seed) {
    const r = rng(seed || Date.now());
    const ultimo = {};
    GRUPOS.forEach((g) => (ultimo[g.id] = 0));
    for (const h of hist) {
      const t = new Date(h.data).getTime();
      for (const it of h.itens || []) {
        const e = EXERCICIOS.find((x) => x.id === it.ex);
        if (e && (it.feitos || 0) > 0) ultimo[e.grupo] = Math.max(ultimo[e.grupo], t);
      }
    }
    const pares = [['peito', 'triceps'], ['costas', 'biceps'], ['perna', 'gluteo', 'panturrilha'], ['ombro', 'abdomen']];
    pares.sort((a, b) => Math.max(...a.map((g) => ultimo[g])) - Math.max(...b.map((g) => ultimo[g])) || r() - 0.5);
    const t = sessao(pares[0], cfg, r, 'do dia');
    t.nome = 'Sugestão do Personal';
    return t;
  }

  window.Personal = { plano, hoje, DIAS };
})();
