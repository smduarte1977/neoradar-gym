/* Meu Treino — app 100% estático. Dados ficam no aparelho (localStorage) e podem ser exportados em JSON. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EX = Object.fromEntries(EXERCICIOS.map((e) => [e.id, e]));
  const GR = Object.fromEntries(GRUPOS.map((g) => [g.id, g]));
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const DIAS_C = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const KEY = 'meutreino.v1';
  const app = $('#app');

  // ---------- Estado ----------
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function novoEstado() {
    return {
      treinos: clone(TREINOS_PADRAO),
      semana: { 0: null, 1: 'treino-1', 2: 'treino-2', 3: 'treino-1', 4: 'treino-2', 5: 'treino-1', 6: null },
      hist: [], cargas: {}, sessao: null,
      personal: { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, tempo: 60, foco: [] }
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || novoEstado(); } catch (e) { S = novoEstado(); }
  S = Object.assign(novoEstado(), S);
  const salvar = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não consegui salvar no aparelho'); } };
  const treino = (id) => S.treinos.find((t) => t.id === id);
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }
  function confirmar(msg, sim = 'Sim') {
    return new Promise((ok) => {
      $('#modalBody').innerHTML = `<h2 style="margin:4px 0 16px">${esc(msg)}</h2><div class="row"><button class="btn pri grow" id="cSim">${esc(sim)}</button><button class="btn grow" id="cNao">Cancelar</button></div>`;
      const dlg = $('#modal'); if (!dlg.open) dlg.showModal();
      $('#cSim').onclick = () => { dlg.close(); ok(true); };
      $('#cNao').onclick = () => { dlg.close(); ok(false); };
    });
  }
  const thumb = (id, cls = '') => { const e = EX[id]; return e ? `<div class="paper ${cls}">${Figura.svgFor(e, { fit: 1 })}</div>` : '<div class="paper"></div>'; };
  new MutationObserver(() => requestAnimationFrame(() => Figura.fit(app))).observe(app, { childList: true, subtree: true });
  const gruposDe = (t) => [...new Set(t.itens.map((i) => EX[i.ex] && EX[i.ex].grupo).filter((g) => g && g !== 'cardio'))];
  const tags = (gs) => gs.map((g) => `<span class="tag" style="--c:${GR[g].cor}">${GR[g].nome}</span>`).join(' ');

  // ---------- Rotas ----------
  const rotas = { hoje: telaHoje, treinos: telaTreinos, catalogo: telaCatalogo, personal: telaPersonal, mais: telaMais, editor: telaEditor, ver: telaVer };
  function render() {
    Figura.stopAll();
    if ($('#modal').open) $('#modal').close();
    const [r, arg] = (location.hash.slice(1) || 'hoje').split('/');
    const fn = rotas[r] || telaHoje;
    const aba = { editor: 'treinos', ver: 'treinos' }[r] || r;
    document.querySelectorAll('.abas a').forEach((a) => (a.dataset.aba === aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    app.innerHTML = '';
    fn(arg ? decodeURIComponent(arg) : undefined);
    $('#topoInfo').textContent = DIAS[new Date().getDay()] + ', ' + new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
  }
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

  // ---------- HOJE ----------
  function telaHoje() {
    const dow = new Date().getDay();
    let ses = S.sessao && S.sessao.data === hojeISO() ? S.sessao : null;
    const planejado = S.semana[dow];
    const tId = ses ? ses.treinoId : planejado;
    const t = tId && treino(tId);
    const opts = S.treinos.map((x) => `<option value="${esc(x.id)}" ${x.id === tId ? 'selected' : ''}>${esc(x.nome)}</option>`).join('');
    let h = `<section class="card hero stack">
      <div class="mut small">${DIAS[dow]}${planejado && treino(planejado) ? ' · planejado: ' + esc(treino(planejado).nome) : ' · dia livre na sua semana'}</div>
      <h1>${t ? esc(t.nome) : 'Descanso ou treino livre'}</h1>
      ${t ? `<div>${tags(gruposDe(t))}</div>` : '<p class="mut" style="margin:0">Escolha um treino abaixo, ou peça uma sugestão ao Personal.</p>'}
      <div class="row"><select id="trocar" class="grow" aria-label="Escolher treino de hoje"><option value="">Escolher treino…</option>${opts}</select>
      <a class="btn sm" href="#personal">Sugestão</a></div>`;
    if (t) {
      const tot = t.itens.reduce((a, i) => a + i.s, 0);
      const feitos = ses ? Object.values(ses.feito).reduce((a, arr) => a + arr.filter(Boolean).length, 0) : 0;
      h += `<div class="row small mut"><span>${t.itens.length} exercícios · ${tot} séries</span><span class="grow"></span><span>${feitos}/${tot}</span></div>
        <div class="prog"><i style="width:${tot ? (100 * feitos) / tot : 0}%"></i></div>`;
    }
    h += `</section>`;
    if (t) {
      h += `<div class="sec"><h2>Exercícios</h2><span class="mut small">toque no desenho para ver o movimento</span></div><div class="stack" id="lista">`;
      t.itens.forEach((it, i) => {
        const e = EX[it.ex]; if (!e) return;
        const arr = (ses && ses.feito[i]) || [];
        const ok = arr.filter(Boolean).length >= it.s;
        const carga = (ses && ses.cargas[i]) ?? S.cargas[it.ex] ?? '';
        h += `<article class="item ${ok ? 'feito' : ''}">
          <button class="paper" data-ver="${e.id}" aria-label="Ver ${esc(e.nome)}">${Figura.svgFor(e, { fit: 1 })}</button>
          <div><div class="row" style="gap:6px"><span class="num">${i + 1}</span><h3 class="grow">${esc(e.nome)}</h3></div>
            <div class="meta">${it.s > 1 ? it.s + ' × ' : ''}${esc(it.r)}</div>${it.obs ? `<div class="obs">${esc(it.obs)}</div>` : ''}
            <div class="sets">${Array.from({ length: it.s }, (_, k) => `<button class="set ${arr[k] ? 'on' : ''}" data-i="${i}" data-k="${k}" aria-label="Série ${k + 1}">${arr[k] ? '✓' : k + 1}</button>`).join('')}
              ${e.cardio ? '' : `<label class="carga"><input type="number" inputmode="decimal" step="0.5" min="0" placeholder="kg" value="${esc(carga)}" data-carga="${i}" aria-label="Carga em kg"></label>`}
            </div></div></article>`;
      });
      h += `</div><div style="margin-top:16px" class="row"><button class="btn ok grow" id="fim">Finalizar treino</button>${ses ? '<button class="btn ghost" id="zerar">Recomeçar</button>' : ''}</div>`;
    } else {
      h += `<div class="vazio card" style="margin-top:14px">Hoje está como descanso na sua semana.<br>Escolha um treino acima se quiser treinar mesmo assim.</div>`;
    }
    app.innerHTML = h;
    $('#trocar').onchange = (ev) => {
      if (!ev.target.value) return;
      S.sessao = { treinoId: ev.target.value, data: hojeISO(), feito: {}, cargas: {}, inicio: Date.now() };
      salvar(); render();
    };
    if (!t) return;
    const garantirSessao = () => {
      if (!S.sessao || S.sessao.data !== hojeISO() || S.sessao.treinoId !== t.id) S.sessao = { treinoId: t.id, data: hojeISO(), feito: {}, cargas: {}, inicio: Date.now() };
      return S.sessao;
    };
    app.onclick = (ev) => {
      const v = ev.target.closest('[data-ver]'); if (v) return abrirExercicio(v.dataset.ver);
      const b = ev.target.closest('.set'); if (!b) return;
      const s = garantirSessao(); const i = +b.dataset.i, k = +b.dataset.k;
      s.feito[i] = s.feito[i] || [];
      s.feito[i][k] = !s.feito[i][k];
      salvar();
      if (s.feito[i][k] && !EX[t.itens[i].ex].cardio) iniciarTimer(t.itens[i].ex.includes('abdominal') ? 45 : 60);
      if (navigator.vibrate) navigator.vibrate(15);
      render();
    };
    app.onchange = (ev) => {
      const c = ev.target.closest('[data-carga]'); if (!c) return;
      const s = garantirSessao(); const i = +c.dataset.carga;
      s.cargas[i] = c.value; if (c.value !== '') S.cargas[t.itens[i].ex] = c.value; salvar();
    };
    $('#fim').onclick = async () => {
      const s = garantirSessao();
      const itens = t.itens.map((it, i) => ({ ex: it.ex, s: it.s, feitos: (s.feito[i] || []).filter(Boolean).length, carga: s.cargas[i] || '' }));
      const feitos = itens.reduce((a, x) => a + x.feitos, 0);
      if (!feitos && !(await confirmar('Nenhuma série marcada. Salvar mesmo assim?', 'Salvar'))) return;
      S.hist.unshift({ data: new Date().toISOString(), treinoId: t.id, nome: t.nome, itens, min: Math.max(1, Math.round((Date.now() - (s.inicio || Date.now())) / 60000)) });
      S.sessao = null; salvar(); pararTimer();
      toast('Treino salvo! 💪'); location.hash = '#mais';
    };
    const z = $('#zerar'); if (z) z.onclick = () => { S.sessao = null; salvar(); render(); };
  }

  // ---------- Timer de descanso ----------
  let tmFim = 0, tmTot = 60, tmInt = null;
  function iniciarTimer(seg) { tmTot = seg; tmFim = Date.now() + seg * 1000; $('#timer').hidden = false; tickTimer(); clearInterval(tmInt); tmInt = setInterval(tickTimer, 250); }
  function pararTimer() { clearInterval(tmInt); $('#timer').hidden = true; }
  function tickTimer() {
    const r = Math.max(0, Math.ceil((tmFim - Date.now()) / 1000));
    $('#timerTxt').textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
    $('#timerFill').style.width = (100 * r) / tmTot + '%';
    if (r <= 0) { pararTimer(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); toast('Bora para a próxima série!'); }
  }
  $('#timer').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.tm === 'stop') pararTimer(); else { tmFim += 15000; tmTot += 15; } };

  // ---------- Modal de exercício ----------
  function trilhaNome(e) {
    const t = e.trilha;
    if (t === 'neck') return e.grupo === 'perna' || e.grupo === 'panturrilha' ? 'barra/tronco' : 'cabeça e tronco';
    if (t === 'hip') return 'quadril';
    if (t === 'anN') return 'perna';
    return (e.props || []).some((p) => ['anilha', 'barraF'].includes(p[0])) ? 'barra' : (e.props || []).some((p) => /halter/.test(p[0])) ? 'mão/halter' : 'mão';
  }
  function abrirExercicio(id) {
    const e = EX[id]; if (!e) return;
    const g = GR[e.grupo];
    const opts = S.treinos.map((t) => `<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('');
    $('#modalBody').innerHTML = `<button class="icon-btn fechar" data-fechar aria-label="Fechar">✕</button>
      <span class="tag" style="--c:${g.cor}">${g.nome}</span>
      <h2 style="margin:6px 0 2px">${esc(e.nome)}</h2>
      <div class="mut small">${esc(e.musculos)} · ${esc(e.equip)}</div>
      <div class="paper modal-fig" id="mfig" style="margin-top:12px">${Figura.svgFor(e, { t: 0, trilha: 1 })}</div>
      <div class="ctrl" id="ctrl">
        <button class="icon-btn" data-c="play" aria-label="Pausar">❚❚</button>
        <input type="range" min="0" max="100" value="0" id="pos" aria-label="Posição do movimento">
        <button class="btn sm" data-c="lento" aria-pressed="false">Câmera lenta</button>
      </div>
      <div class="legenda mut small">${e.cardio ? '' : '<span class="pt"></span> início <span class="pt vazio2"></span> fim · tracejado verde = caminho correto da '}${e.cardio ? '' : esc(trilhaNome(e))}</div>
      <div class="row" style="margin-top:12px"><b>Sugestão:</b><span>${e.series > 1 ? e.series + ' × ' : ''}${esc(e.reps)}</span></div>
      <h3 style="margin-top:12px">Como fazer</h3>
      <ul class="dicas">${e.dicas.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${e.erros && e.erros.length ? `<div class="erros"><h3>⚠ Evite (risco de lesão)</h3><ul class="dicas">${e.erros.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
      <div class="card" style="margin-top:14px;padding:12px"><label class="f" for="addT">Adicionar a um treino</label>
        <div class="row"><select id="addT" class="grow">${opts}<option value="__novo">+ Novo treino</option></select><button class="btn pri sm" id="addBtn">Adicionar</button></div></div>`;
    const dlg = $('#modal');
    if (!dlg.open) dlg.showModal();
    Figura.enquadrar($('#mfig'), e);
    const anim = Figura.animate($('#mfig'), e);
    $('#ctrl').onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b || !anim) return;
      if (b.dataset.c === 'play') { if (anim.pausado) { anim.tocar(); b.textContent = '❚❚'; } else { anim.pausar(+$('#pos').value / 100); b.textContent = '▶'; } }
      if (b.dataset.c === 'lento') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); anim.velocidade(on ? 0.35 : 1); }
    };
    $('#pos').oninput = (ev) => { anim.pausar(+ev.target.value / 100); $('[data-c=play]').textContent = '▶'; };
    $('#addBtn').onclick = () => {
      const v = $('#addT').value;
      if (v === '__novo') { dlg.close(); location.hash = '#editor/novo?' + id; return; }
      const t = treino(v); t.itens.push({ ex: id, s: e.series, r: e.reps }); salvar();
      toast('Adicionado ao ' + t.nome); dlg.close();
    };
  }
  $('#modal').addEventListener('click', (ev) => { if (ev.target.closest('[data-fechar]') || ev.target.id === 'modal') $('#modal').close(); });

  // ---------- CATÁLOGO ----------
  let filtroG = 'todos', busca = '';
  function telaCatalogo() {
    app.innerHTML = `<h1>Exercícios</h1><p class="mut" style="margin:4px 0 12px">${EXERCICIOS.length} exercícios ilustrados. Toque para ver o movimento.</p>
      <input type="search" id="busca" placeholder="Buscar exercício ou aparelho…" value="${esc(busca)}" aria-label="Buscar">
      <div class="chips" style="margin-top:10px" id="chips">${['todos', ...GRUPOS.map((g) => g.id)].map((g) => `<button class="chip" data-g="${g}" style="--c:${g === 'todos' ? 'var(--acc)' : GR[g].cor}" aria-pressed="${filtroG === g}">${g === 'todos' ? 'Todos' : GR[g].nome}</button>`).join('')}</div>
      <div class="grid" id="grade" style="margin-top:10px"></div>`;
    const desenhar = () => {
      const q = busca.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const lista = EXERCICIOS.filter((e) => (filtroG === 'todos' || e.grupo === filtroG) && (!q || (e.nome + ' ' + e.equip + ' ' + e.musculos).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)));
      $('#grade').innerHTML = lista.map((e) => `<button class="ex-card" data-ver="${e.id}">${thumb(e.id)}<b>${esc(e.nome)}</b><span class="mut">${GR[e.grupo].nome} · ${esc(e.equip)}</span></button>`).join('') || '<div class="vazio">Nada encontrado.</div>';
    };
    desenhar();
    $('#busca').oninput = (ev) => { busca = ev.target.value; desenhar(); };
    $('#chips').onclick = (ev) => { const c = ev.target.closest('.chip'); if (!c) return; filtroG = c.dataset.g; document.querySelectorAll('#chips .chip').forEach((x) => x.setAttribute('aria-pressed', x === c)); desenhar(); };
    $('#grade').onclick = (ev) => { const c = ev.target.closest('[data-ver]'); if (c) abrirExercicio(c.dataset.ver); };
  }

  // ---------- TREINOS + SEMANA ----------
  function telaTreinos() {
    const dow = new Date().getDay();
    const opts = (sel) => `<option value="">Descanso</option>` + S.treinos.map((t) => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.nome)}</option>`).join('');
    let h = `<h1>Minha semana</h1><p class="mut" style="margin:4px 0 12px">Escolha o treino de cada dia. O "Hoje" abre o treino do dia sozinho.</p>
      <div class="semana" id="semana">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<div class="dia ${d === dow ? 'hoje' : ''}"><b>${DIAS_C[d]}</b><select data-dia="${d}" aria-label="${DIAS[d]}">${opts(S.semana[d])}</select></div>`).join('')}</div>
      <div class="sec"><h2>Meus treinos</h2><a class="btn pri sm" href="#editor/novo">+ Novo treino</a></div><div class="stack">`;
    for (const t of S.treinos) {
      h += `<article class="card treino"><div class="row"><div class="grow"><h3>${esc(t.nome)}</h3><div class="mut small">${esc(t.desc || '')} · ${t.itens.length} exercícios</div></div></div>
        <div>${tags(gruposDe(t))}</div>
        <div class="mini-figs">${t.itens.slice(0, 8).map((i) => thumb(i.ex)).join('')}</div>
        <div class="row"><a class="btn sm" href="#ver/${encodeURIComponent(t.id)}">Ver</a><a class="btn sm" href="#editor/${encodeURIComponent(t.id)}">Editar</a>
        <button class="btn sm" data-dup="${esc(t.id)}">Duplicar</button><button class="btn sm ghost" data-del="${esc(t.id)}">Excluir</button></div></article>`;
    }
    h += `</div>`;
    app.innerHTML = h;
    $('#semana').onchange = (ev) => { const s = ev.target.closest('[data-dia]'); S.semana[s.dataset.dia] = s.value || null; salvar(); toast(DIAS[s.dataset.dia] + ': ' + (s.value ? treino(s.value).nome : 'descanso')); };
    app.onclick = async (ev) => {
      const d = ev.target.closest('[data-dup]'), x = ev.target.closest('[data-del]');
      if (d) { const t = clone(treino(d.dataset.dup)); t.id = 't-' + Date.now().toString(36); t.nome += ' (cópia)'; delete t.fixo; S.treinos.push(t); salvar(); render(); }
      if (x) {
        const t = treino(x.dataset.del);
        if (!(await confirmar('Excluir "' + t.nome + '"?', 'Excluir'))) return;
        S.treinos = S.treinos.filter((y) => y !== t);
        for (const k in S.semana) if (S.semana[k] === t.id) S.semana[k] = null;
        salvar(); render();
      }
    };
  }

  function telaVer(id) {
    const t = treino(id); if (!t) { location.hash = '#treinos'; return; }
    app.innerHTML = `<a href="#treinos" class="mut small">← Treinos</a><h1 style="margin-top:6px">${esc(t.nome)}</h1><p class="mut" style="margin:4px 0 8px">${esc(t.desc || '')}</p>
      <div class="row" style="margin-bottom:12px"><button class="btn pri" id="fazer">Fazer hoje</button><a class="btn" href="#editor/${encodeURIComponent(t.id)}">Editar</a></div>
      <div class="stack">${t.itens.map((it, i) => { const e = EX[it.ex]; if (!e) return ''; return `<article class="item"><button class="paper" data-ver="${e.id}" aria-label="Ver ${esc(e.nome)}">${Figura.svgFor(e, { fit: 1 })}</button>
        <div><div class="row" style="gap:6px"><span class="num">${i + 1}</span><h3 class="grow">${esc(e.nome)}</h3></div><div class="meta">${it.s > 1 ? it.s + ' × ' : ''}${esc(it.r)}</div>${it.obs ? `<div class="obs">${esc(it.obs)}</div>` : ''}
        <ul class="dicas small mut">${e.dicas.slice(0, 2).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></article>`; }).join('')}</div>`;
    app.onclick = (ev) => { const v = ev.target.closest('[data-ver]'); if (v) abrirExercicio(v.dataset.ver); };
    $('#fazer').onclick = () => { S.sessao = { treinoId: t.id, data: hojeISO(), feito: {}, cargas: {}, inicio: Date.now() }; salvar(); location.hash = '#hoje'; };
  }

  // ---------- EDITOR ----------
  let edGrupos = [];
  function telaEditor(arg) {
    const [id, pre] = (arg || 'novo').split('?');
    let t = id !== 'novo' && treino(id);
    const rascunho = t ? clone(t) : { id: 't-' + Date.now().toString(36), nome: 'Treino ' + 'ABCDEFGHIJ'[Math.min(9, S.treinos.length)], desc: '', itens: [] };
    if (pre && EX[pre]) { rascunho.itens.push({ ex: pre, s: EX[pre].series, r: EX[pre].reps }); edGrupos = [EX[pre].grupo]; }
    if (t && !edGrupos.length) edGrupos = gruposDe(t);
    const draw = () => {
      app.innerHTML = `<a href="#treinos" class="mut small">← Treinos</a><h1 style="margin:6px 0 12px">${t ? 'Editar treino' : 'Montar treino'}</h1>
        <div class="card stack"><div><label class="f" for="nome">Nome</label><input type="text" id="nome" value="${esc(rascunho.nome)}"></div>
        <div><label class="f" for="desc">Descrição (opcional)</label><input type="text" id="desc" value="${esc(rascunho.desc || '')}" placeholder="Ex.: perna e glúteo"></div></div>
        <div class="sec"><h2>1. Escolha os grupos</h2></div>
        <div class="chips wrap" id="edChips">${GRUPOS.map((g) => `<button class="chip" data-g="${g.id}" style="--c:${g.cor}" aria-pressed="${edGrupos.includes(g.id)}">${g.nome}</button>`).join('')}</div>
        <div class="card" style="margin-top:8px" id="picker">${edGrupos.length ? '' : '<div class="mut">Toque nos grupos acima (perna, costas, abdômen…) para ver os exercícios.</div>'}
          ${EXERCICIOS.filter((e) => edGrupos.includes(e.grupo)).map((e) => { const n = rascunho.itens.filter((i) => i.ex === e.id).length; return `<div class="pick">${thumb(e.id)}<div><b>${esc(e.nome)}</b><div class="mut small">${GR[e.grupo].nome} · ${esc(e.equip)}</div></div>
            <div class="row" style="gap:6px"><button class="icon-btn" data-ver="${e.id}" aria-label="Ver">👁</button><button class="btn sm ${n ? '' : 'pri'}" data-add="${e.id}">${n ? '✓ +1' : '+ Add'}</button></div></div>`; }).join('')}</div>
        <div class="sec"><h2>2. Seu treino (${rascunho.itens.length})</h2></div>
        <div class="stack" id="edLista">${rascunho.itens.map((it, i) => { const e = EX[it.ex]; return `<div class="ed-item">${thumb(it.ex)}
          <div><b>${esc(e ? e.nome : it.ex)}</b><div class="ed-inputs"><input type="number" min="1" max="10" value="${it.s}" data-s="${i}" aria-label="Séries"><input type="text" value="${esc(it.r)}" data-r="${i}" aria-label="Repetições"></div>
          <input type="text" value="${esc(it.obs || '')}" data-o="${i}" placeholder="observação (opcional)" style="margin-top:6px;min-height:36px;padding:6px 8px;font-size:14px"></div>
          <div class="ed-act"><button class="icon-btn" data-up="${i}" aria-label="Subir">↑</button><button class="icon-btn" data-dn="${i}" aria-label="Descer">↓</button><button class="icon-btn" data-rm="${i}" aria-label="Remover">✕</button></div></div>`; }).join('') || '<div class="vazio card">Nenhum exercício ainda.</div>'}</div>
        <div class="row" style="margin-top:16px"><button class="btn pri grow" id="salvar">Salvar treino</button><a class="btn ghost" href="#treinos">Cancelar</a></div>`;
    };
    draw();
    const lerCampos = () => { rascunho.nome = $('#nome').value.trim() || 'Treino'; rascunho.desc = $('#desc').value.trim(); };
    app.oninput = (ev) => {
      const el = ev.target;
      if (el.dataset.s !== undefined) rascunho.itens[+el.dataset.s].s = Math.max(1, Math.min(10, +el.value || 1));
      if (el.dataset.r !== undefined) rascunho.itens[+el.dataset.r].r = el.value;
      if (el.dataset.o !== undefined) rascunho.itens[+el.dataset.o].obs = el.value;
    };
    app.onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.ver) return abrirExercicio(b.dataset.ver);
      lerCampos();
      const it = rascunho.itens;
      if (b.dataset.g) { edGrupos = edGrupos.includes(b.dataset.g) ? edGrupos.filter((g) => g !== b.dataset.g) : [...edGrupos, b.dataset.g]; }
      else if (b.dataset.add) { const e = EX[b.dataset.add]; it.push({ ex: e.id, s: e.series, r: e.reps }); toast(e.nome + ' adicionado'); }
      else if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) [it[i - 1], it[i]] = [it[i], it[i - 1]]; }
      else if (b.dataset.dn) { const i = +b.dataset.dn; if (i < it.length - 1) [it[i + 1], it[i]] = [it[i], it[i + 1]]; }
      else if (b.dataset.rm) { it.splice(+b.dataset.rm, 1); }
      else if (b.id === 'salvar') {
        if (!it.length) return toast('Adicione pelo menos um exercício');
        if (!rascunho.desc) rascunho.desc = gruposDe(rascunho).map((g) => GR[g].nome).join(', ');
        delete rascunho.fixo;
        const idx = S.treinos.findIndex((x) => x.id === rascunho.id);
        if (idx >= 0) S.treinos[idx] = rascunho; else S.treinos.push(rascunho);
        salvar(); edGrupos = []; toast('Treino salvo'); location.hash = '#treinos'; return;
      } else return;
      const y = scrollY; draw(); scrollTo(0, y);
    };
  }

  // ---------- PERSONAL ----------
  let planoAtual = null, seed = Date.now(), sugestao = null;
  function rostinho() {
    const e = { view: 'f', a: { A: [20, 150], a: [8, 8] }, chao: true, props: [] };
    return Figura.svgFor(e).replace('viewBox="0 0 300 320"', 'viewBox="110 40 80 80"');
  }
  function telaPersonal() {
    const P = S.personal;
    const op = (campo, val, titulo, sub) => `<button class="opcao" data-campo="${campo}" data-val="${val}" aria-pressed="${String(P[campo]) === String(val)}"><b>${titulo}</b><span>${sub}</span></button>`;
    let h = `<div class="coach"><div class="av">${rostinho()}</div><div class="balao">Oi! Eu sou o <b>Rafa</b>, seu personal de bolso. Me diga seu objetivo que eu monto a semana inteira, ou peço um treino só para hoje.</div></div>
      <div class="card stack" style="margin-top:16px">
        <button class="btn pri full" id="sugHoje">⚡ Treino sugerido para hoje</button>
        <div class="mut small">Escolho os grupos que você treinou há mais tempo, olhando o seu histórico.</div>
        <div id="sugBox"></div>
      </div>
      <div class="sec"><h2>Montar minha semana</h2></div>
      <div class="stack">
        <div><label class="f">Objetivo</label><div class="opcoes">${op('objetivo', 'hipertrofia', 'Ganhar massa', '3 × 8-12')}${op('objetivo', 'emagrecer', 'Emagrecer', 'mais cardio, 12-15 reps')}${op('objetivo', 'forca', 'Força', '4 × 5-6, mais carga')}${op('objetivo', 'condicionamento', 'Condicionamento', '15-20 reps + cardio')}</div></div>
        <div><label class="f">Nível</label><div class="opcoes" style="grid-template-columns:repeat(3,minmax(0,1fr))">${op('nivel', 'iniciante', 'Iniciante', 'até 6 meses')}${op('nivel', 'intermediario', 'Intermediário', '6 meses a 2 anos')}${op('nivel', 'avancado', 'Avançado', '+2 anos')}</div></div>
        <div><label class="f">Dias por semana</label><div class="chips">${[2, 3, 4, 5, 6].map((d) => `<button class="chip" data-campo="dias" data-val="${d}" aria-pressed="${P.dias === d}">${d} dias</button>`).join('')}</div></div>
        <div><label class="f">Tempo por treino</label><div class="chips">${[30, 45, 60, 75].map((d) => `<button class="chip" data-campo="tempo" data-val="${d}" aria-pressed="${P.tempo === d}">${d} min</button>`).join('')}</div></div>
        <div><label class="f">Quer dar mais atenção a algum grupo? (opcional)</label><div class="chips wrap">${GRUPOS.filter((g) => g.id !== 'cardio').map((g) => `<button class="chip" data-foco="${g.id}" style="--c:${g.cor}" aria-pressed="${P.foco.includes(g.id)}">${g.nome}</button>`).join('')}</div></div>
        <button class="btn pri full" id="gerar">Montar plano</button>
      </div><div id="planoBox"></div>`;
    app.innerHTML = h;
    const mostrarPlano = () => {
      if (!planoAtual) return;
      $('#planoBox').innerHTML = `<div class="sec"><h2>Seu plano</h2><button class="btn sm" id="outra">↻ Outra opção</button></div><div class="stack">
        ${planoAtual.treinos.map((t, i) => `<article class="card plano-dia"><div class="row"><h3 class="grow">${esc(t.nome)} · ${DIAS[planoAtual.dias[i]]}</h3></div><div class="mut small">${esc(t.desc)}</div>
          <ol>${t.itens.map((it) => `<li><a href="#" data-ver="${it.ex}">${esc(EX[it.ex].nome)}</a> <span class="mut">${it.s > 1 ? it.s + '×' : ''}${esc(it.r)}</span></li>`).join('')}</ol></article>`).join('')}
        <button class="btn ok full" id="usarPlano">Salvar treinos e colocar na minha semana</button>
        <div class="mut small">Os treinos I e II continuam salvos. Você pode editar tudo depois em Treinos.</div></div>`;
    };
    mostrarPlano();
    const mostrarSug = () => {
      if (!sugestao) return;
      $('#sugBox').innerHTML = `<div class="card plano-dia" style="background:var(--card2)"><h3>${esc(sugestao.desc)}</h3><ol>${sugestao.itens.map((it) => `<li><a href="#" data-ver="${it.ex}">${esc(EX[it.ex].nome)}</a> <span class="mut">${it.s > 1 ? it.s + '×' : ''}${esc(it.r)}</span></li>`).join('')}</ol>
        <div class="row" style="margin-top:10px"><button class="btn ok sm" id="usarSug">Fazer agora</button><button class="btn sm" id="outraSug">↻ Outra</button></div></div>`;
    };
    mostrarSug();
    app.onclick = (ev) => {
      const v = ev.target.closest('[data-ver]'); if (v) { ev.preventDefault(); return abrirExercicio(v.dataset.ver); }
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.campo) { P[b.dataset.campo] = isNaN(+b.dataset.val) ? b.dataset.val : +b.dataset.val; salvar(); document.querySelectorAll(`[data-campo="${b.dataset.campo}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
      if (b.dataset.foco) { const g = b.dataset.foco; P.foco = P.foco.includes(g) ? P.foco.filter((x) => x !== g) : [...P.foco, g]; salvar(); b.setAttribute('aria-pressed', P.foco.includes(g)); return; }
      if (b.id === 'gerar' || b.id === 'outra') { seed = Date.now(); planoAtual = Personal.plano(P, seed); mostrarPlano(); $('#planoBox').scrollIntoView({ behavior: 'smooth' }); }
      if (b.id === 'sugHoje' || b.id === 'outraSug') { sugestao = Personal.hoje(S.hist, P, Date.now()); mostrarSug(); }
      if (b.id === 'usarSug') {
        sugestao.id = 'sug-' + hojeISO(); S.treinos = S.treinos.filter((t) => t.id !== sugestao.id); S.treinos.push(sugestao);
        S.sessao = { treinoId: sugestao.id, data: hojeISO(), feito: {}, cargas: {}, inicio: Date.now() }; salvar(); location.hash = '#hoje';
      }
      if (b.id === 'usarPlano') {
        S.treinos = S.treinos.filter((t) => !t.id.startsWith('p-'));
        for (let d = 0; d < 7; d++) S.semana[d] = null;
        planoAtual.treinos.forEach((t, i) => { t.nome = 'Personal ' + t.nome.replace('Treino ', ''); S.treinos.push(t); S.semana[planoAtual.dias[i]] = t.id; });
        salvar(); planoAtual = null; toast('Semana montada!'); location.hash = '#treinos';
      }
    };
  }

  // ---------- HISTÓRICO / MAIS ----------
  function telaMais() {
    const agora = new Date();
    const mes = S.hist.filter((h) => { const d = new Date(h.data); return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear(); }).length;
    const sem = S.hist.filter((h) => agora - new Date(h.data) < 7 * 864e5).length;
    const series = S.hist.reduce((a, h) => a + h.itens.reduce((b, i) => b + (i.feitos || 0), 0), 0);
    let h = `<h1>Histórico</h1><div class="stats" style="margin-top:12px"><div class="stat"><b>${sem}</b><span>últimos 7 dias</span></div><div class="stat"><b>${mes}</b><span>neste mês</span></div><div class="stat"><b>${series}</b><span>séries feitas</span></div></div>
      <div class="stack" style="margin-top:14px">`;
    h += S.hist.length ? S.hist.slice(0, 60).map((x, n) => { const d = new Date(x.data); const f = x.itens.reduce((a, i) => a + (i.feitos || 0), 0), tot = x.itens.reduce((a, i) => a + i.s, 0);
      return `<div class="card hist"><div class="d">${d.getDate()}<small>${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</small></div>
        <div><b>${esc(x.nome)}</b><div class="mut small">${DIAS[d.getDay()]} · ${x.min} min · ${f}/${tot} séries</div>
        <div class="mut small">${x.itens.filter((i) => i.carga).slice(0, 4).map((i) => esc((EX[i.ex] || {}).nome) + ' ' + esc(i.carga) + 'kg').join(' · ')}</div></div>
        <button class="icon-btn" data-delh="${n}" aria-label="Apagar">✕</button></div>`; }).join('') : '<div class="vazio card">Quando você finalizar um treino em "Hoje", ele aparece aqui.</div>';
    h += `</div><div class="sec"><h2>Backup</h2></div>
      <div class="card stack"><div class="mut small">Seus treinos e histórico ficam salvos neste aparelho. Exporte de vez em quando para não perder, ou para passar para outro celular.</div>
        <div class="row"><button class="btn" id="exp">Exportar (JSON)</button><label class="btn" for="imp">Importar</label><input type="file" id="imp" accept="application/json,.json" hidden></div>
        <button class="btn ghost" id="restaurar">Restaurar Treino I e II da ficha</button></div>
      <p class="mut small" style="margin-top:18px">Desenhos originais feitos em código para este app. O atleta "Rafa" é um personagem fictício. Sem anúncios, sem login, sem servidor.</p>`;
    app.innerHTML = h;
    app.onclick = async (ev) => {
      const d = ev.target.closest('[data-delh]');
      if (d && (await confirmar('Apagar este registro?', 'Apagar'))) { S.hist.splice(+d.dataset.delh, 1); salvar(); render(); }
    };
    $('#exp').onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'meu-treino-backup-' + hojeISO() + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('#imp').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try { const o = JSON.parse(await f.text()); if (!o.treinos) throw 0; S = Object.assign(novoEstado(), o); salvar(); toast('Backup importado'); render(); }
      catch (e) { toast('Arquivo inválido'); }
    };
    $('#restaurar').onclick = () => {
      for (const p of TREINOS_PADRAO) { const i = S.treinos.findIndex((t) => t.id === p.id); if (i >= 0) S.treinos[i] = clone(p); else S.treinos.unshift(clone(p)); }
      salvar(); toast('Treino I e II restaurados');
    };
  }

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
