/* NeoRadar | GYM — app web estático e offline. Dados ficam no aparelho (localStorage + IndexedDB para fotos). */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EX = Object.fromEntries(EXERCICIOS.map((e) => [e.id, e]));
  const GR = Object.fromEntries(GRUPOS.map((g) => [g.id, g]));
  const DIAS = () => I18N.dias();
  const DIAS_C = () => I18N.diasC();
  const KEY = 'meutreino.v1';
  const app = $('#app');

  // ---------- Estado ----------
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function novoEstado() {
    return {
      perfil: null, trilha: null,
      treinos: clone(TREINOS_PADRAO),
      semana: { 0: null, 1: 'treino-1', 2: 'treino-2', 3: 'treino-1', 4: 'treino-2', 5: 'treino-1', 6: null },
      hist: [], cargas: {}, sessao: null, corpo: [], eqFotos: {},
      personal: { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, tempo: 60, foco: [] }
    };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || novoEstado(); } catch (e) { S = novoEstado(); }
  S = Object.assign(novoEstado(), S);
  if (!S.treinos.some((t) => t.id === 'hiit-20')) S.treinos.push(Personal.hiitTreino((S.perfil && S.perfil.nivel) || 'iniciante'));
  const salvarLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(L('Não consegui salvar no aparelho', 'Could not save on this device')); } };
  const aplicarNuvem = (silencioso) => { salvarLocal(); if (!silencioso && !document.querySelector('#modal[open]') && !hiitInt) render(); else if (location.hash.startsWith('#perfil')) render(); };
  const salvar = () => { S.atualizado = Date.now(); salvarLocal(); if (window.Nuvem) Nuvem.agendar(S, aplicarNuvem); };
  const treino = (id) => S.treinos.find((t) => t.id === id);
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const hora = (ms) => new Date(ms).toLocaleTimeString(I18N.locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
  const dataBR = (ms) => new Date(ms).toLocaleDateString(I18N.locale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
  const num = (x, d = 0) => Number(x).toLocaleString(I18N.locale(), { maximumFractionDigits: d });

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  }
  function abrirModal(html) { $('#modalBody').innerHTML = html; const dlg = $('#modal'); if (!dlg.open) dlg.showModal(); return dlg; }
  function confirmar(msg, sim) {
    return new Promise((ok) => {
      const dlg = abrirModal(`<h2 style="margin:4px 0 16px">${esc(msg)}</h2><div class="row"><button class="btn pri grow" id="cSim">${esc(sim || L('Sim', 'Yes'))}</button><button class="btn grow" id="cNao">${L('Cancelar', 'Cancel')}</button></div>`);
      $('#cSim').onclick = () => { dlg.close(); ok(true); };
      $('#cNao').onclick = () => { dlg.close(); ok(false); };
    });
  }
  const thumb = (id, cls = '') => { const e = EX[id]; return e ? `<div class="paper ${cls}">${Figura.svgFor(e, { fit: 1 })}</div>` : '<div class="paper"></div>'; };
  new MutationObserver(() => requestAnimationFrame(() => Figura.fit(app))).observe(app, { childList: true, subtree: true });
  const gruposDe = (t) => [...new Set(t.itens.map((i) => EX[i.ex] && EX[i.ex].grupo).filter((g) => g && g !== 'cardio'))].concat(t.hiit ? ['hiit'] : []).filter((g, i, a) => a.indexOf(g) === i);
  const tags = (gs) => gs.map((g) => `<span class="tag" style="--c:${GR[g].cor}">${esc(grN(GR[g]))}</span>`).join(' ');
  const nomeT = (t) => esc(t.nome);
  const descT = (t) => esc(t.desc || '');

  // ---------- Calorias (MET) ----------
  const MET = { esteira: 7, eliptico: 5, bicicleta: 6.8, polichinelo: 8 };
  function metDe(e) { return e.met || MET[e.id] || (e.cardio ? 6 : 5); }
  function minCardio(r) { const m = String(r).match(/(\d+)/g); return m ? Math.max(...m.map(Number)) : 5; }
  // Estima kcal: MET médio do treino × peso × tempo real (do check-in ao check-out)
  function kcal(t, ses, minutos) {
    const peso = (S.perfil && +S.perfil.peso) || 75;
    let soma = 0, tempo = 0;
    t.itens.forEach((it, i) => {
      const e = EX[it.ex]; if (!e) return;
      const feitos = ((ses.feito || {})[i] || []).filter(Boolean).length;
      const tm = e.cardio ? (feitos ? minCardio(it.r) : 0) : feitos * 2.5;
      soma += metDe(e) * tm; tempo += tm;
    });
    if (t.hiit && ses.hiitFeito) { const tm = (ses.hiitFeito * (t.hiit.trabalho + t.hiit.descanso)) / 60; soma += 8 * tm; tempo += tm; }
    const metMed = tempo ? soma / tempo : 3.5;
    return Math.round(metMed * peso * (minutos / 60));
  }

  // ---------- Rotas ----------
  const rotas = { inicio: telaInicio, trilhas: telaTrilhas, hoje: telaHoje, treinos: telaTreinos, catalogo: telaCatalogo, personal: telaPersonal, progresso: telaProgresso, mais: telaProgresso, editor: telaEditor, ver: telaVer, hiit: telaHiit, perfil: telaPerfil };
  function textosFixos() {
    document.querySelectorAll('[data-pt]').forEach((el) => (el.textContent = L(el.dataset.pt, el.dataset.en)));
    $('#lang').textContent = I18N.lang === 'en' ? 'PT' : 'EN';
    $('#lang').setAttribute('aria-label', L('Switch to English', 'Mudar para português'));
  }
  function render() {
    Figura.stopAll(); pararHiit();
    if ($('#modal').open) $('#modal').close();
    let [r, arg] = (location.hash.slice(1) || 'hoje').split('/');
    if (!S.perfil && !['inicio', 'catalogo'].includes(r)) { r = 'inicio'; }
    const fn = rotas[r] || telaHoje;
    const aba = { editor: 'treinos', ver: 'treinos', trilhas: 'personal', hiit: 'hoje', mais: 'progresso', perfil: '' }[r] ?? r;
    document.querySelectorAll('.abas a').forEach((a) => (a.dataset.aba === aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.body.classList.toggle('onboarding', r === 'inicio');
    textosFixos();
    app.innerHTML = ''; app.onclick = app.onchange = app.oninput = null;
    fn(arg ? decodeURIComponent(arg) : undefined);
  }
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  $('#lang').onclick = () => { I18N.set(I18N.lang === 'en' ? 'pt' : 'en'); render(); };
  $('#btnVoz').onclick = () => chamarPersonal();

  // ---------- ONBOARDING ----------
  let passo = 0, rasc = null;
  function telaInicio() {
    rasc = rasc || Object.assign({ sexo: '', idade: '', peso: '', altura: '', nivel: '', objetivo: '', dias: 3, tempo: 60, foco: [] }, S.perfil || {});
    const op = (campo, val, titulo, sub) => `<button class="opcao" data-campo="${campo}" data-val="${val}" aria-pressed="${String(rasc[campo]) === String(val)}"><b>${titulo}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
    const campoNum = (campo, unid, min, max, ph) => `<div class="num-grande"><input type="number" inputmode="decimal" id="campo" data-num="${campo}" min="${min}" max="${max}" value="${esc(rasc[campo])}" placeholder="${ph}"><span>${unid}</span></div>`;
    const passos = [
      { t: L('Vamos montar seu treino', "Let's build your training"), s: L('Responda 7 perguntas rápidas. Seus dados ficam só neste aparelho.', 'Answer 7 quick questions. Your data stays on this device only.'),
        h: `<label class="label">${L('Idioma', 'Language')}</label><div class="opcoes"><button class="opcao" data-lang="pt" aria-pressed="${I18N.lang === 'pt'}"><b>Português</b></button><button class="opcao" data-lang="en" aria-pressed="${I18N.lang === 'en'}"><b>English</b></button></div>
            <label class="label" style="margin-top:16px">${L('Sexo', 'Sex')}</label><div class="opcoes">${op('sexo', 'm', L('Masculino', 'Male'))}${op('sexo', 'f', L('Feminino', 'Female'))}</div>`, ok: () => rasc.sexo },
      { t: L('Qual a sua idade?', 'How old are you?'), h: campoNum('idade', L('anos', 'years'), 12, 99, '35'), ok: () => +rasc.idade >= 12 && +rasc.idade <= 99 },
      { t: L('Qual o seu peso?', 'What is your weight?'), s: L('Usado para calcular as calorias gastas.', 'Used to estimate calories burned.'), h: campoNum('peso', 'kg', 30, 250, '78'), ok: () => +rasc.peso >= 30 && +rasc.peso <= 250 },
      { t: L('Qual a sua altura?', 'How tall are you?'), h: campoNum('altura', 'cm', 120, 230, '175'), ok: () => +rasc.altura >= 120 && +rasc.altura <= 230 },
      { t: L('Qual o seu nível?', 'What is your level?'),
        h: `<div class="opcoes uma">${op('nivel', 'iniciante', L('Iniciante', 'Beginner'), L('Nunca treinou ou parou há muito tempo', 'Never trained or stopped a long time ago'))}${op('nivel', 'intermediario', L('Intermediário', 'Intermediate'), L('Treina há 6 meses a 2 anos', 'Training for 6 months to 2 years'))}${op('nivel', 'avancado', L('Avançado', 'Advanced'), L('Treina há mais de 2 anos, com constância', 'Training consistently for over 2 years'))}</div>`, ok: () => rasc.nivel },
      { t: L('Qual o seu objetivo?', 'What is your goal?'),
        h: `<div class="opcoes uma">${op('objetivo', 'hipertrofia', L('Ganhar massa muscular', 'Build muscle'), L('3 a 4 séries de 8 a 12', '3 to 4 sets of 8 to 12'))}${op('objetivo', 'emagrecer', L('Emagrecer', 'Lose fat'), L('Musculação + HIIT, pouco descanso', 'Weights + HIIT, short rest'))}${op('objetivo', 'forca', L('Ganhar força', 'Get stronger'), L('Menos repetições, mais carga', 'Fewer reps, heavier load'))}${op('objetivo', 'condicionamento', L('Condicionamento e saúde', 'Fitness and health'), L('Resistência, fôlego e disposição', 'Endurance, breath and energy'))}</div>`, ok: () => rasc.objetivo },
      { t: L('Quanto tempo você tem?', 'How much time do you have?'),
        h: `<label class="label">${L('Dias por semana', 'Days per week')}</label><div class="chips wrap">${[2, 3, 4, 5, 6].map((d) => `<button class="chip" data-campo="dias" data-val="${d}" aria-pressed="${+rasc.dias === d}">${d} ${L('dias', 'days')}</button>`).join('')}</div>
            <label class="label" style="margin-top:16px">${L('Minutos por treino', 'Minutes per workout')}</label><div class="chips wrap">${[30, 45, 60, 75].map((d) => `<button class="chip" data-campo="tempo" data-val="${d}" aria-pressed="${+rasc.tempo === d}">${d} min</button>`).join('')}</div>`, ok: () => true }
    ];
    const P = passos[passo];
    app.innerHTML = `<div class="onb"><div class="label">${L('Passo', 'Step')} ${passo + 1} / ${passos.length}</div><div class="prog"><i style="width:${((passo + 1) / passos.length) * 100}%"></i></div>
      <h1 class="h1" style="margin-top:18px">${P.t}</h1>${P.s ? `<p class="mut">${P.s}</p>` : ''}<div style="margin-top:18px">${P.h}</div>
      <div class="row" style="margin-top:28px">${passo ? `<button class="btn" id="voltar">${L('Voltar', 'Back')}</button>` : ''}<button class="btn pri grow" id="seguir">${passo === passos.length - 1 ? L('Ver minhas trilhas', 'See my tracks') : L('Continuar', 'Continue')}</button></div>
      ${S.perfil ? `<p style="margin-top:14px"><a href="#hoje">${L('Cancelar e voltar', 'Cancel and go back')}</a></p>` : ''}</div>`;
    const inp = $('#campo'); if (inp) { inp.focus(); inp.oninput = () => (rasc[inp.dataset.num] = inp.value); inp.onkeydown = (e) => { if (e.key === 'Enter') $('#seguir').click(); }; }
    app.onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.lang) { I18N.set(b.dataset.lang); return render(); }
      if (b.dataset.campo) { rasc[b.dataset.campo] = isNaN(+b.dataset.val) ? b.dataset.val : +b.dataset.val; document.querySelectorAll(`[data-campo="${b.dataset.campo}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
      if (b.id === 'voltar') { passo--; return render(); }
      if (b.id === 'seguir') {
        if (!P.ok()) return toast(L('Responda para continuar', 'Answer to continue'));
        if (passo < passos.length - 1) { passo++; return render(); }
        S.perfil = Object.assign({}, rasc, { idade: +rasc.idade, peso: +rasc.peso, altura: +rasc.altura });
        S.personal = { objetivo: S.perfil.objetivo, nivel: S.perfil.nivel, dias: S.perfil.dias, tempo: S.perfil.tempo, foco: S.perfil.foco || [] };
        const h = treino('hiit-20'); if (h) Object.assign(h, Personal.hiitTreino(S.perfil.nivel));
        salvar(); passo = 0; rasc = null; trilhasCache = null; location.hash = '#trilhas';
      }
    };
  }

  // ---------- TRILHAS ----------
  let trilhasCache = null;
  function telaTrilhas() {
    const p = S.perfil;
    trilhasCache = trilhasCache || Personal.trilhas(p, Date.now());
    const imc = p.peso / Math.pow(p.altura / 100, 2);
    const resumo = `${p.sexo === 'f' ? L('Mulher', 'Woman') : L('Homem', 'Man')}, ${p.idade} ${L('anos', 'y')}, ${num(p.peso, 1)} kg, ${p.altura} cm · IMC ${num(imc, 1)}`;
    const lista = (t) => `<ol>${t.itens.map((it) => `<li><a href="#" data-ver="${it.ex}">${esc(exN(EX[it.ex]))}</a> <span class="mut">${it.s > 1 ? it.s + '×' : ''}${esc(it.r)}</span></li>`).join('')}${t.hiit ? `<li><b>HIIT</b> <span class="mut">${t.hiit.rodadas} × ${t.hiit.trabalho}s / ${t.hiit.descanso}s</span></li>` : ''}</ol>`;
    app.innerHTML = `<div class="label">${esc(resumo)}</div><h1 class="h1" style="margin:6px 0 4px">${L('Escolha sua trilha', 'Choose your track')}</h1>
      <p class="mut" style="margin:0 0 14px">${L('Montei duas opções para o seu objetivo. Você pode trocar depois.', 'I built two options for your goal. You can switch later.')}</p>
      <div class="stack">${trilhasCache.map((tr) => `<article class="card trilha"><h2 class="h3">${esc(tr.nome)}</h2><p class="mut small">${esc(tr.desc)}</p>
        <details><summary>${L('Ver os treinos da semana', 'See the weekly workouts')}</summary>${tr.plano.treinos.map((t, i) => `<div class="plano-dia"><b>${esc(t.nome)} · ${DIAS()[tr.plano.dias[i]]}</b><div class="mut small">${esc(t.desc)}</div>${lista(t)}</div>`).join('')}</details>
        <button class="btn pri full" data-trilha="${tr.id}">${L('Escolher esta trilha', 'Choose this track')}</button></article>`).join('')}
        <article class="card trilha"><h2 class="h3">${L('Montar meu treino', 'Build my own workout')}</h2><p class="mut small">${L('Escolha os grupos e os exercícios você mesmo, com os desenhos de cada movimento.', 'Pick the muscle groups and exercises yourself, with drawings of every movement.')}</p>
          <a class="btn full" href="#editor/novo">${L('Montar meu treino', 'Build my workout')}</a>
          <button class="btn ghost full" data-trilha="ficha">${L('Usar minha ficha da academia (Treino I e II)', 'Use my gym sheet (Workout I and II)')}</button></article>
        <button class="btn ghost" id="outra">${L('Gerar outras opções', 'Generate other options')}</button></div>`;
    app.onclick = (ev) => {
      const v = ev.target.closest('[data-ver]'); if (v) { ev.preventDefault(); return abrirExercicio(v.dataset.ver); }
      const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'outra') { trilhasCache = null; return render(); }
      if (b.dataset.trilha === 'ficha') {
        for (let d = 0; d < 7; d++) S.semana[d] = [null, 'treino-1', 'treino-2', 'treino-1', 'treino-2', 'treino-1', null][d];
        S.trilha = 'ficha'; salvar(); toast(L('Semana com Treino I e II', 'Week set with Workout I and II')); location.hash = '#hoje'; return;
      }
      if (b.dataset.trilha) {
        const tr = trilhasCache.find((x) => x.id === b.dataset.trilha);
        S.treinos = S.treinos.filter((t) => !t.id.startsWith('p-'));
        for (let d = 0; d < 7; d++) S.semana[d] = null;
        tr.plano.treinos.forEach((t, i) => { S.treinos.push(t); S.semana[tr.plano.dias[i]] = t.id; });
        S.trilha = tr.id; salvar(); trilhasCache = null; toast(L('Trilha salva na sua semana', 'Track saved to your week')); location.hash = '#hoje';
      }
    };
  }

  // ---------- HOJE + CHECK-IN ----------
  let relogio = null;
  function novaSessao(tId) { return { treinoId: tId, data: hojeISO(), feito: {}, cargas: {}, inicio: Date.now(), hiitFeito: 0 }; }
  function telaHoje() {
    const dow = new Date().getDay();
    let ses = S.sessao && S.sessao.data === hojeISO() ? S.sessao : null;
    const planejado = S.semana[dow];
    const tId = ses ? ses.treinoId : planejado;
    const t = tId && treino(tId);
    const opts = S.treinos.map((x) => `<option value="${esc(x.id)}" ${x.id === tId ? 'selected' : ''}>${nomeT(x)}</option>`).join('');
    let h = `<section class="card hero stack">
      <div class="label">${DIAS()[dow]} · ${dataBR(Date.now())}${planejado && treino(planejado) ? ' · ' + L('planejado', 'planned') + ': ' + nomeT(treino(planejado)) : ''}</div>
      <h1 class="h1">${t ? nomeT(t) : L('Descanso ou treino livre', 'Rest or free workout')}</h1>
      ${t ? `<div>${tags(gruposDe(t))}</div>` : `<p class="mut" style="margin:0">${L('Escolha um treino abaixo, ou chame o Personal.', 'Pick a workout below, or call the Coach.')}</p>`}
      <div class="row"><select id="trocar" class="grow" aria-label="${L('Escolher treino de hoje', 'Choose today’s workout')}"><option value="">${L('Escolher treino…', 'Choose workout…')}</option>${opts}</select></div>`;
    if (t) {
      const tot = t.itens.reduce((a, i) => a + i.s, 0);
      const feitos = ses ? Object.values(ses.feito).reduce((a, arr) => a + arr.filter(Boolean).length, 0) : 0;
      h += `<div class="row small mut"><span>${t.itens.length} ${L('exercícios', 'exercises')} · ${tot} ${L('séries', 'sets')}${t.hiit ? ' + HIIT' : ''}</span><span class="grow"></span><span class="data">${feitos}/${tot}</span></div>
        <div class="prog"><i style="width:${tot ? (100 * feitos) / tot : 0}%"></i></div>
        ${ses ? `<div class="checkin"><span class="selo ok">${L('Em treino', 'Training')}</span><span class="data">${L('Check-in', 'Check-in')} ${hora(ses.inicio)}</span><span class="data" id="decorrido"></span><span class="data" id="kcalVivo"></span></div>`
        : `<button class="btn ok full" id="checkin">${L('Fazer check-in e começar', 'Check in and start')}</button>`}`;
    }
    h += `</section>`;
    if (t) {
      h += `<div class="sec"><h2 class="h3">${L('Exercícios', 'Exercises')}</h2><span class="mut small">${L('toque no desenho para ver o movimento', 'tap the drawing to see the movement')}</span></div><div class="stack" id="lista">`;
      t.itens.forEach((it, i) => {
        const e = EX[it.ex]; if (!e) return;
        const arr = (ses && ses.feito[i]) || [];
        const ok = arr.filter(Boolean).length >= it.s;
        const carga = (ses && ses.cargas[i]) ?? S.cargas[it.ex] ?? '';
        h += `<article class="item ${ok ? 'feito' : ''}">
          <button class="paper" data-ver="${e.id}" aria-label="${L('Ver', 'View')} ${esc(exN(e))}">${Figura.svgFor(e, { fit: 1 })}</button>
          <div><div class="row" style="gap:6px"><span class="num data">${i + 1}</span><h3 class="grow">${esc(exN(e))}</h3>
            <button class="foto-eq" data-eq="${e.id}" aria-label="${L('Foto do aparelho', 'Equipment photo')}">${S.eqFotos[e.id] ? `<img data-eqimg="${e.id}" alt="">` : '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'}</button></div>
            <div class="meta">${it.s > 1 ? it.s + ' × ' : ''}${esc(it.r)}</div>${it.obs ? `<div class="obs">${esc(it.obs)}</div>` : ''}
            <div class="sets">${Array.from({ length: it.s }, (_, k) => `<button class="set ${arr[k] ? 'on' : ''}" data-i="${i}" data-k="${k}" aria-label="${L('Série', 'Set')} ${k + 1}">${arr[k] ? '✓' : k + 1}</button>`).join('')}
              ${e.cardio ? '' : `<label class="carga"><input type="number" inputmode="decimal" step="0.5" min="0" placeholder="kg" value="${esc(carga)}" data-carga="${i}" aria-label="${L('Carga em kg', 'Load in kg')}"></label>`}
            </div></div></article>`;
      });
      if (t.hiit) {
        const hf = (ses && ses.hiitFeito) || 0;
        h += `<article class="card hiit-card ${hf >= t.hiit.rodadas ? 'feito' : ''}"><div class="row"><span class="tag" style="--c:${GR.hiit.cor}">HIIT</span><b class="grow">${t.hiit.rodadas} ${L('rodadas', 'rounds')} · ${t.hiit.trabalho}s ${L('forte', 'work')} / ${t.hiit.descanso}s ${L('leve', 'rest')}</b><span class="data">${hf}/${t.hiit.rodadas}</span></div>
          <div class="mini-figs">${t.hiit.ex.map((x) => thumb(x)).join('')}</div>
          <div class="mut small">${t.hiit.ex.map((x) => esc(exN(EX[x]))).join(' · ')}</div>
          <a class="btn pri full" href="#hiit/${encodeURIComponent(t.id)}">${hf ? L('Continuar HIIT', 'Resume HIIT') : L('Iniciar HIIT', 'Start HIIT')}</a></article>`;
      }
      h += `</div><div style="margin-top:16px" class="row"><button class="btn pri grow" id="fim">${L('Check-out: finalizar treino', 'Check out: finish workout')}</button>${ses ? `<button class="btn ghost" id="zerar">${L('Recomeçar', 'Restart')}</button>` : ''}</div>`;
    } else {
      h += `<div class="vazio card" style="margin-top:14px">${L('Hoje está como descanso na sua semana.', 'Today is a rest day in your week.')}<br>${L('Escolha um treino acima se quiser treinar mesmo assim.', 'Pick a workout above if you want to train anyway.')}</div>`;
    }
    h += `<input type="file" accept="image/*" capture="environment" id="eqFile" hidden>`;
    app.innerHTML = h;
    document.querySelectorAll('[data-eqimg]').forEach(async (img) => { img.src = (await FotoDB.url('eq:' + img.dataset.eqimg)) || ''; });
    $('#trocar').onchange = (ev) => { if (!ev.target.value) return; S.sessao = novaSessao(ev.target.value); salvar(); render(); };
    if (!t) return;
    const garantirSessao = () => {
      if (!S.sessao || S.sessao.data !== hojeISO() || S.sessao.treinoId !== t.id) { S.sessao = novaSessao(t.id); toast(L('Check-in às ', 'Checked in at ') + hora(S.sessao.inicio)); }
      return S.sessao;
    };
    const vivo = () => {
      const s = S.sessao; if (!s || !$('#decorrido')) return clearInterval(relogio);
      const min = Math.max(0, Math.round((Date.now() - s.inicio) / 60000));
      $('#decorrido').textContent = min + ' min';
      $('#kcalVivo').textContent = '~' + kcal(t, s, min) + ' kcal';
    };
    clearInterval(relogio); if (ses) { vivo(); relogio = setInterval(vivo, 20000); }
    let eqAlvo = null;
    app.onclick = async (ev) => {
      const v = ev.target.closest('[data-ver]'); if (v) return abrirExercicio(v.dataset.ver);
      const fe = ev.target.closest('[data-eq]'); if (fe) { eqAlvo = fe.dataset.eq; return S.eqFotos[eqAlvo] ? verFotoEq(eqAlvo) : $('#eqFile').click(); }
      if (ev.target.id === 'checkin') { garantirSessao(); salvar(); return render(); }
      const b = ev.target.closest('.set'); if (!b) return;
      const s = garantirSessao(); const i = +b.dataset.i, k = +b.dataset.k;
      s.feito[i] = s.feito[i] || [];
      s.feito[i][k] = !s.feito[i][k];
      salvar();
      if (s.feito[i][k] && !EX[t.itens[i].ex].cardio) iniciarTimer(descansoPadrao(t.itens[i].ex));
      if (navigator.vibrate) navigator.vibrate(15);
      const y = scrollY; render(); scrollTo(0, y);
    };
    $('#eqFile').onchange = async (ev) => {
      const f = ev.target.files[0]; ev.target.value = ''; if (!f || !eqAlvo) return;
      await FotoDB.put('eq:' + eqAlvo, await FotoDB.reduzir(f, 900)); S.eqFotos[eqAlvo] = true; salvar();
      toast(L('Foto do aparelho salva', 'Equipment photo saved')); const y = scrollY; render(); scrollTo(0, y);
    };
    window.__trocarEq = (id) => { eqAlvo = id; $('#eqFile').click(); };
    app.onchange = (ev) => {
      const c = ev.target.closest('[data-carga]'); if (!c) return;
      const s = garantirSessao(); const i = +c.dataset.carga;
      s.cargas[i] = c.value; if (c.value !== '') S.cargas[t.itens[i].ex] = c.value; salvar();
    };
    $('#fim').onclick = async () => {
      const s = garantirSessao();
      const itens = t.itens.map((it, i) => ({ ex: it.ex, s: it.s, feitos: (s.feito[i] || []).filter(Boolean).length, carga: s.cargas[i] || '' }));
      const feitos = itens.reduce((a, x) => a + x.feitos, 0);
      if (!feitos && !s.hiitFeito && !(await confirmar(L('Nenhuma série marcada. Salvar mesmo assim?', 'No sets ticked. Save anyway?'), L('Salvar', 'Save')))) return;
      const fim = Date.now(); const min = Math.max(1, Math.round((fim - s.inicio) / 60000));
      const reg = { data: new Date(s.inicio).toISOString(), inicio: s.inicio, fim, treinoId: t.id, nome: t.nome, itens, min, kcal: kcal(t, s, min), hiit: t.hiit ? { feitas: s.hiitFeito || 0, total: t.hiit.rodadas } : null, fotosEq: itens.filter((x) => S.eqFotos[x.ex]).map((x) => x.ex) };
      S.hist.unshift(reg); S.sessao = null; salvar(); pararTimer(); clearInterval(relogio);
      const dlg = abrirModal(`<div class="label">${L('Check-out', 'Check-out')} · ${dataBR(fim)}</div><h2 class="h2" style="margin:6px 0 14px">${L('Treino concluído', 'Workout complete')}</h2>
        <div class="stats"><div class="stat"><b>${hora(reg.inicio)}–${hora(fim)}</b><span>${min} min</span></div><div class="stat"><b>${feitos}</b><span>${L('séries feitas', 'sets done')}</span></div><div class="stat"><b>~${reg.kcal}</b><span>kcal</span></div></div>
        ${reg.hiit ? `<p class="mut small">HIIT: ${reg.hiit.feitas}/${reg.hiit.total} ${L('rodadas', 'rounds')}</p>` : ''}
        <p class="mut small">${L('Calorias estimadas pelo seu peso, tempo de treino e tipo de exercício (MET).', 'Calories estimated from your weight, workout time and exercise type (MET).')}</p>
        <button class="btn pri full" id="okFim">${L('Ver progresso', 'See progress')}</button>`);
      $('#okFim').onclick = () => { dlg.close(); location.hash = '#progresso'; };
    };
    const z = $('#zerar'); if (z) z.onclick = async () => { if (await confirmar(L('Apagar as séries de hoje e recomeçar?', 'Clear today’s sets and restart?'), L('Recomeçar', 'Restart'))) { S.sessao = null; salvar(); render(); } };
  }
  function descansoPadrao(exId) {
    const o = (S.perfil && S.perfil.objetivo) || 'hipertrofia';
    if (exId.includes('abdominal') || exId === 'prancha') return 45;
    return { forca: 150, hipertrofia: 75, emagrecer: 40, condicionamento: 40 }[o] || 60;
  }
  async function verFotoEq(id) {
    const url = await FotoDB.url('eq:' + id);
    const dlg = abrirModal(`<button class="icon-btn fechar" data-fechar aria-label="${L('Fechar', 'Close')}">✕</button><div class="label">${L('Foto do aparelho', 'Equipment photo')}</div><h2 class="h3" style="margin:4px 0 12px">${esc(exN(EX[id]))}</h2>
      <img src="${url}" alt="" class="foto-grande"><div class="row" style="margin-top:12px"><button class="btn grow" id="trocarEq">${L('Trocar foto', 'Replace photo')}</button><button class="btn perigo" id="rmEq">${L('Remover', 'Remove')}</button></div>`);
    $('#trocarEq').onclick = () => { dlg.close(); window.__trocarEq(id); };
    $('#rmEq').onclick = async () => { await FotoDB.del('eq:' + id); delete S.eqFotos[id]; salvar(); dlg.close(); render(); };
  }

  // ---------- Timer de descanso ----------
  let tmFim = 0, tmTot = 60, tmInt = null;
  function iniciarTimer(seg) { tmTot = seg; tmFim = Date.now() + seg * 1000; $('#timer').hidden = false; tickTimer(); clearInterval(tmInt); tmInt = setInterval(tickTimer, 250); }
  function pararTimer() { clearInterval(tmInt); $('#timer').hidden = true; }
  function tickTimer() {
    const r = Math.max(0, Math.ceil((tmFim - Date.now()) / 1000));
    $('#timerTxt').textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
    $('#timerFill').style.width = (100 * r) / tmTot + '%';
    if (r <= 0) { pararTimer(); bip(880, 0.25); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); toast(L('Próxima série!', 'Next set!')); }
  }
  $('#timer').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.tm === 'stop') pararTimer(); else { tmFim += 15000; tmTot += 15; } };

  // ---------- Som ----------
  let actx = null;
  function bip(freq = 660, dur = 0.15) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = freq; o.type = 'sine'; g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* sem som */ }
  }

  // ---------- HIIT ----------
  let hiitInt = null, wake = null;
  function pararHiit() { clearInterval(hiitInt); hiitInt = null; if (wake) { wake.release().catch(() => {}); wake = null; } }
  function telaHiit(id) {
    const t = treino(id); if (!t || !t.hiit) { location.hash = '#hoje'; return; }
    const H = t.hiit; pararTimer();
    if (!S.sessao || S.sessao.data !== hojeISO() || S.sessao.treinoId !== t.id) { S.sessao = novaSessao(t.id); salvar(); }
    const ses = S.sessao;
    let rodada = Math.min(ses.hiitFeito || 0, H.rodadas - 1), fase = 'prep', fimFase = 0, pausado = true, resta = 10;
    const exDe = (r) => EX[H.ex[r % H.ex.length]];
    app.innerHTML = `<a href="#hoje" class="mut small">← ${L('Hoje', 'Today')}</a>
      <section class="hiit-tela card"><div class="row"><span class="label grow" id="hRod"></span><span class="label" id="hTot"></span></div>
        <div class="hiit-fase" id="hFase"></div><div class="hiit-num data" id="hNum"></div>
        <div class="paper hiit-fig" id="hFig"></div><h2 class="h3" id="hEx" style="text-align:center;margin-top:8px"></h2><div class="mut small" id="hProx" style="text-align:center"></div>
        <div class="prog" style="margin-top:12px"><i id="hBar"></i></div>
        <div class="row" style="margin-top:14px"><button class="btn pri grow" id="hPlay">${L('Começar', 'Start')}</button><button class="btn" id="hPular">${L('Pular', 'Skip')}</button></div></section>
      <p class="mut small">${L('Fase forte: o máximo que conseguir com boa postura. Fase leve: respire e caminhe parado. Se sentir tontura ou dor no peito, pare.', 'Work phase: as hard as you can with good form. Rest phase: breathe and march in place. Stop if you feel dizzy or chest pain.')}</p>`;
    let figEx = null;
    const desenhar = () => {
      const e = fase === 'trabalho' || fase === 'prep' ? exDe(rodada) : exDe(rodada + 1);
      $('#hRod').textContent = L('Rodada', 'Round') + ' ' + (rodada + 1) + ' / ' + H.rodadas;
      $('#hTot').textContent = H.trabalho + 's / ' + H.descanso + 's';
      $('#hFase').textContent = { prep: L('Prepare-se', 'Get ready'), trabalho: L('Forte!', 'Go hard!'), descanso: L('Descanso', 'Rest'), fim: L('HIIT concluído', 'HIIT complete') }[fase];
      $('#hFase').dataset.fase = fase;
      $('#hNum').textContent = fase === 'fim' ? '✓' : resta;
      $('#hEx').textContent = fase === 'fim' ? '' : (fase === 'descanso' ? L('A seguir: ', 'Next: ') : '') + exN(e);
      $('#hProx').textContent = fase === 'trabalho' && rodada + 1 < H.rodadas ? L('Depois: ', 'Then: ') + exN(exDe(rodada + 1)) : '';
      $('#hBar').style.width = (100 * (rodada + (fase === 'descanso' || fase === 'fim' ? 1 : 0))) / H.rodadas + '%';
      if (figEx !== e.id && fase !== 'fim') { figEx = e.id; Figura.stopAll(); $('#hFig').innerHTML = Figura.svgFor(e, { t: 0 }); Figura.enquadrar($('#hFig'), e); Figura.animate($('#hFig'), e); }
    };
    const iniciarFase = (f) => {
      fase = f; const dur = f === 'prep' ? 10 : f === 'trabalho' ? H.trabalho : H.descanso;
      fimFase = Date.now() + dur * 1000; resta = dur; bip(f === 'trabalho' ? 990 : 520, 0.3); if (navigator.vibrate) navigator.vibrate(f === 'trabalho' ? [120, 60, 120] : 200); desenhar();
    };
    const avancar = () => {
      if (fase === 'prep') return iniciarFase('trabalho');
      if (fase === 'trabalho') {
        ses.hiitFeito = Math.max(ses.hiitFeito || 0, rodada + 1); salvar();
        if (rodada + 1 >= H.rodadas) { fase = 'fim'; pararHiit(); bip(1200, 0.5); desenhar(); $('#hPlay').textContent = L('Voltar ao treino', 'Back to workout'); $('#hPlay').dataset.fim = '1'; return; }
        return iniciarFase('descanso');
      }
      if (fase === 'descanso') { rodada++; return iniciarFase('trabalho'); }
    };
    const tick = () => {
      if (pausado || fase === 'fim') return;
      const r = Math.max(0, Math.ceil((fimFase - Date.now()) / 1000));
      if (r !== resta) { resta = r; if (r > 0 && r <= 3) bip(660, 0.1); $('#hNum').textContent = r; }
      if (r <= 0) avancar();
    };
    desenhar();
    $('#hPlay').onclick = async (ev) => {
      if (ev.target.dataset.fim) { location.hash = '#hoje'; return; }
      if (pausado) {
        pausado = false; ev.target.textContent = L('Pausar', 'Pause');
        if (fimFase) fimFase = Date.now() + resta * 1000; else iniciarFase('prep');
        clearInterval(hiitInt); hiitInt = setInterval(tick, 200);
        try { wake = await navigator.wakeLock.request('screen'); } catch (e) { /* sem wake lock */ }
      } else { pausado = true; ev.target.textContent = L('Continuar', 'Resume'); }
    };
    $('#hPular').onclick = () => { if (fase !== 'fim') { if (!fimFase) iniciarFase('prep'); avancar(); } };
  }

  // ---------- Modal de exercício ----------
  function trilhaNome(e) {
    const t = e.trilha;
    if (t === 'neck') return e.grupo === 'perna' || e.grupo === 'panturrilha' ? L('barra/tronco', 'bar/torso') : L('cabeça e tronco', 'head and torso');
    if (t === 'hip') return L('quadril', 'hips');
    if (t === 'anN') return L('perna', 'leg');
    return (e.props || []).some((p) => ['anilha', 'barraF'].includes(p[0])) ? L('barra', 'bar') : (e.props || []).some((p) => /halter/.test(p[0])) ? L('mão/halter', 'hand/dumbbell') : L('mão', 'hand');
  }
  function abrirExercicio(id) {
    const e = EX[id]; if (!e) return;
    const g = GR[e.grupo];
    const opts = S.treinos.map((t) => `<option value="${esc(t.id)}">${nomeT(t)}</option>`).join('');
    const erros = exX(e) || [];
    abrirModal(`<button class="icon-btn fechar" data-fechar aria-label="${L('Fechar', 'Close')}">✕</button>
      <span class="tag" style="--c:${g.cor}">${esc(grN(g))}</span>
      <h2 class="h2" style="margin:6px 0 2px">${esc(exN(e))}</h2>
      <div class="mut small">${esc(exM(e))} · ${esc(exE(e))}</div>
      <div class="paper modal-fig" id="mfig" style="margin-top:12px">${Figura.svgFor(e, { t: 0, trilha: 1 })}</div>
      <div class="ctrl" id="ctrl">
        <button class="icon-btn" data-c="play" aria-label="${L('Pausar', 'Pause')}">❚❚</button>
        <input type="range" min="0" max="100" value="0" id="pos" aria-label="${L('Posição do movimento', 'Movement position')}">
        <button class="btn sm" data-c="lento" aria-pressed="false">${L('Câmera lenta', 'Slow motion')}</button>
      </div>
      ${e.cardio ? '' : `<div class="legenda mut small"><span class="pt"></span> ${L('início', 'start')} <span class="pt vazio2"></span> ${L('fim', 'end')} · ${L('tracejado verde = caminho correto da', 'green dashes = correct path of the')} ${esc(trilhaNome(e))}</div>`}
      <div class="row" style="margin-top:12px"><b>${L('Sugestão', 'Suggested')}:</b><span class="data">${e.series > 1 ? e.series + ' × ' : ''}${esc(e.reps)}</span></div>
      <h3 style="margin-top:12px">${L('Como fazer', 'How to do it')}</h3>
      <ul class="dicas">${(exD(e) || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${erros.length ? `<div class="erros"><h3>${L('Atenção: evite (risco de lesão)', 'Warning: avoid (injury risk)')}</h3><ul class="dicas">${erros.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
      <div class="card" style="margin-top:14px;padding:12px"><label class="label" for="addT">${L('Adicionar a um treino', 'Add to a workout')}</label>
        <div class="row"><select id="addT" class="grow">${opts}<option value="__novo">+ ${L('Novo treino', 'New workout')}</option></select><button class="btn pri sm" id="addBtn">${L('Adicionar', 'Add')}</button></div></div>`);
    const dlg = $('#modal');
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
      toast(L('Adicionado ao ', 'Added to ') + t.nome); dlg.close();
    };
  }
  $('#modal').addEventListener('click', (ev) => { if (ev.target.closest('[data-fechar]') || ev.target.id === 'modal') $('#modal').close(); });
  $('#modal').addEventListener('close', () => { if (window.Voz) Voz.pararFala(); if (vozRec) { try { vozRec.stop(); } catch (e) {} vozRec = null; } });

  // ---------- CATÁLOGO ----------
  let filtroG = 'todos', busca = '';
  const semAcento = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function telaCatalogo() {
    app.innerHTML = `<h1 class="h1">${L('Exercícios', 'Exercises')}</h1><p class="mut" style="margin:4px 0 12px">${EXERCICIOS.length} ${L('exercícios ilustrados. Toque para ver o movimento.', 'illustrated exercises. Tap to see the movement.')}</p>
      <input type="search" id="busca" placeholder="${L('Buscar exercício ou aparelho…', 'Search exercise or equipment…')}" value="${esc(busca)}" aria-label="${L('Buscar', 'Search')}">
      <div class="chips" style="margin-top:10px" id="chips">${['todos', ...GRUPOS.map((g) => g.id)].map((g) => `<button class="chip" data-g="${g}" style="--c:${g === 'todos' ? 'var(--radar)' : GR[g].cor}" aria-pressed="${filtroG === g}">${g === 'todos' ? L('Todos', 'All') : esc(grN(GR[g]))}</button>`).join('')}</div>
      <div class="grid" id="grade" style="margin-top:10px"></div>`;
    const desenhar = () => {
      const q = semAcento(busca);
      const lista = EXERCICIOS.filter((e) => (filtroG === 'todos' || e.grupo === filtroG) && (!q || semAcento(e.nome + ' ' + e.equip + ' ' + e.musculos + ' ' + exN(e) + ' ' + exE(e)).includes(q)));
      $('#grade').innerHTML = lista.map((e) => `<button class="ex-card" data-ver="${e.id}">${thumb(e.id)}<b>${esc(exN(e))}</b><span class="mut">${esc(grN(GR[e.grupo]))} · ${esc(exE(e))}</span></button>`).join('') || `<div class="vazio">${L('Nada encontrado.', 'Nothing found.')}</div>`;
    };
    desenhar();
    $('#busca').oninput = (ev) => { busca = ev.target.value; desenhar(); };
    $('#chips').onclick = (ev) => { const c = ev.target.closest('.chip'); if (!c) return; filtroG = c.dataset.g; document.querySelectorAll('#chips .chip').forEach((x) => x.setAttribute('aria-pressed', x === c)); desenhar(); };
    $('#grade').onclick = (ev) => { const c = ev.target.closest('[data-ver]'); if (c) abrirExercicio(c.dataset.ver); };
  }

  // ---------- TREINOS + SEMANA ----------
  function telaTreinos() {
    const dow = new Date().getDay();
    const opts = (sel) => `<option value="">${L('Descanso', 'Rest')}</option>` + S.treinos.map((t) => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${nomeT(t)}</option>`).join('');
    let h = `<h1 class="h1">${L('Minha semana', 'My week')}</h1><p class="mut" style="margin:4px 0 12px">${L('Escolha o treino de cada dia. A tela "Hoje" abre o treino do dia sozinha.', 'Choose the workout for each day. The "Today" screen opens it automatically.')}</p>
      <div class="semana" id="semana">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<div class="dia ${d === dow ? 'hoje' : ''}"><b class="label">${DIAS_C()[d]}</b><select data-dia="${d}" aria-label="${DIAS()[d]}">${opts(S.semana[d])}</select></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><a class="btn sm" href="#trilhas">${L('Trocar de trilha', 'Change track')}</a></div>
      <div class="sec"><h2 class="h3">${L('Meus treinos', 'My workouts')}</h2><a class="btn pri sm" href="#editor/novo">+ ${L('Montar treino', 'Build workout')}</a></div><div class="stack">`;
    for (const t of S.treinos) {
      h += `<article class="card treino"><div class="row"><div class="grow"><h3>${nomeT(t)}</h3><div class="mut small">${descT(t)} · ${t.itens.length} ${L('exercícios', 'exercises')}${t.hiit ? ' + HIIT' : ''}</div></div></div>
        <div>${tags(gruposDe(t))}</div>
        <div class="mini-figs">${t.itens.slice(0, 8).map((i) => thumb(i.ex)).join('')}${t.hiit ? t.hiit.ex.slice(0, 3).map((x) => thumb(x)).join('') : ''}</div>
        <div class="row"><a class="btn sm" href="#ver/${encodeURIComponent(t.id)}">${L('Ver', 'View')}</a><a class="btn sm" href="#editor/${encodeURIComponent(t.id)}">${L('Editar', 'Edit')}</a>
        <button class="btn sm" data-dup="${esc(t.id)}">${L('Duplicar', 'Duplicate')}</button><button class="btn sm perigo" data-del="${esc(t.id)}">${L('Excluir', 'Delete')}</button></div></article>`;
    }
    h += `</div>`;
    app.innerHTML = h;
    $('#semana').onchange = (ev) => { const s = ev.target.closest('[data-dia]'); S.semana[s.dataset.dia] = s.value || null; salvar(); toast(DIAS()[s.dataset.dia] + ': ' + (s.value ? treino(s.value).nome : L('descanso', 'rest'))); };
    app.onclick = async (ev) => {
      const d = ev.target.closest('[data-dup]'), x = ev.target.closest('[data-del]');
      if (d) { const t = clone(treino(d.dataset.dup)); t.id = 't-' + Date.now().toString(36); t.nome += L(' (cópia)', ' (copy)'); delete t.fixo; S.treinos.push(t); salvar(); render(); }
      if (x) {
        const t = treino(x.dataset.del);
        if (!(await confirmar(L('Excluir "', 'Delete "') + t.nome + '"?', L('Excluir', 'Delete')))) return;
        S.treinos = S.treinos.filter((y) => y !== t);
        for (const k in S.semana) if (S.semana[k] === t.id) S.semana[k] = null;
        salvar(); render();
      }
    };
  }

  function telaVer(id) {
    const t = treino(id); if (!t) { location.hash = '#treinos'; return; }
    app.innerHTML = `<a href="#treinos" class="mut small">← ${L('Treinos', 'Workouts')}</a><h1 class="h1" style="margin-top:6px">${nomeT(t)}</h1><p class="mut" style="margin:4px 0 8px">${descT(t)}</p>
      <div class="row" style="margin-bottom:12px"><button class="btn pri" id="fazer">${L('Fazer hoje', 'Do it today')}</button><a class="btn" href="#editor/${encodeURIComponent(t.id)}">${L('Editar', 'Edit')}</a></div>
      <div class="stack">${t.itens.map((it, i) => { const e = EX[it.ex]; if (!e) return ''; return `<article class="item"><button class="paper" data-ver="${e.id}" aria-label="${L('Ver', 'View')} ${esc(exN(e))}">${Figura.svgFor(e, { fit: 1 })}</button>
        <div><div class="row" style="gap:6px"><span class="num data">${i + 1}</span><h3 class="grow">${esc(exN(e))}</h3></div><div class="meta">${it.s > 1 ? it.s + ' × ' : ''}${esc(it.r)}</div>${it.obs ? `<div class="obs">${esc(it.obs)}</div>` : ''}
        <ul class="dicas small mut">${(exD(e) || []).slice(0, 2).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></article>`; }).join('')}
        ${t.hiit ? `<article class="card hiit-card"><span class="tag" style="--c:${GR.hiit.cor}">HIIT</span> <b>${t.hiit.rodadas} × ${t.hiit.trabalho}s / ${t.hiit.descanso}s</b><div class="mut small">${t.hiit.ex.map((x) => esc(exN(EX[x]))).join(' · ')}</div></article>` : ''}</div>`;
    app.onclick = (ev) => { const v = ev.target.closest('[data-ver]'); if (v) abrirExercicio(v.dataset.ver); };
    $('#fazer').onclick = () => { S.sessao = novaSessao(t.id); salvar(); location.hash = '#hoje'; };
  }

  // ---------- EDITOR (Montar meu treino) ----------
  let edGrupos = [];
  function telaEditor(arg) {
    const [id, pre] = (arg || 'novo').split('?');
    let t = id !== 'novo' && treino(id);
    const rascunho = t ? clone(t) : { id: 't-' + Date.now().toString(36), nome: L('Meu treino ', 'My workout ') + 'ABCDEFGHIJ'[Math.min(9, S.treinos.filter((x) => x.id.startsWith('t-')).length)], desc: '', itens: [] };
    if (pre && EX[pre]) { rascunho.itens.push({ ex: pre, s: EX[pre].series, r: EX[pre].reps }); edGrupos = [EX[pre].grupo]; }
    if (t && !edGrupos.length) edGrupos = gruposDe(t).filter((g) => g !== 'hiit');
    const draw = () => {
      app.innerHTML = `<a href="#treinos" class="mut small">← ${L('Treinos', 'Workouts')}</a><h1 class="h1" style="margin:6px 0 12px">${t ? L('Editar treino', 'Edit workout') : L('Montar meu treino', 'Build my workout')}</h1>
        <div class="card stack"><div><label class="label" for="nome">${L('Nome', 'Name')}</label><input type="text" id="nome" value="${esc(rascunho.nome)}"></div>
        <div><label class="label" for="desc">${L('Descrição (opcional)', 'Description (optional)')}</label><input type="text" id="desc" value="${esc(rascunho.desc || '')}" placeholder="${L('Ex.: perna e glúteo', 'E.g.: legs and glutes')}"></div>
        <label class="row small"><input type="checkbox" id="comHiit" ${rascunho.hiit ? 'checked' : ''}> ${L('Terminar com HIIT', 'Finish with HIIT')}</label></div>
        <div class="sec"><h2 class="h3">1. ${L('Escolha os grupos', 'Choose the muscle groups')}</h2></div>
        <div class="chips wrap" id="edChips">${GRUPOS.map((g) => `<button class="chip" data-g="${g.id}" style="--c:${g.cor}" aria-pressed="${edGrupos.includes(g.id)}">${esc(grN(g))}</button>`).join('')}</div>
        <div class="card" style="margin-top:8px" id="picker">${edGrupos.length ? '' : `<div class="mut">${L('Toque nos grupos acima (perna, costas, abdômen…) para ver os exercícios.', 'Tap the groups above (legs, back, abs…) to see the exercises.')}</div>`}
          ${EXERCICIOS.filter((e) => edGrupos.includes(e.grupo)).map((e) => { const n = rascunho.itens.filter((i) => i.ex === e.id).length; return `<div class="pick">${thumb(e.id)}<div><b>${esc(exN(e))}</b><div class="mut small">${esc(grN(GR[e.grupo]))} · ${esc(exE(e))}</div></div>
            <div class="row" style="gap:6px"><button class="btn sm" data-ver="${e.id}">${L('Ver', 'View')}</button><button class="btn sm ${n ? '' : 'pri'}" data-add="${e.id}">${n ? '✓ +1' : '+ ' + L('Add', 'Add')}</button></div></div>`; }).join('')}</div>
        <div class="sec"><h2 class="h3">2. ${L('Seu treino', 'Your workout')} (${rascunho.itens.length})</h2></div>
        <div class="stack" id="edLista">${rascunho.itens.map((it, i) => { const e = EX[it.ex]; return `<div class="ed-item">${thumb(it.ex)}
          <div><b>${esc(e ? exN(e) : it.ex)}</b><div class="ed-inputs"><input type="number" min="1" max="10" value="${it.s}" data-s="${i}" aria-label="${L('Séries', 'Sets')}"><input type="text" value="${esc(it.r)}" data-r="${i}" aria-label="${L('Repetições', 'Reps')}"></div>
          <input type="text" value="${esc(it.obs || '')}" data-o="${i}" placeholder="${L('observação (opcional)', 'note (optional)')}" style="margin-top:6px;min-height:36px;padding:6px 8px;font-size:14px"></div>
          <div class="ed-act"><button class="icon-btn" data-up="${i}" aria-label="${L('Subir', 'Up')}">↑</button><button class="icon-btn" data-dn="${i}" aria-label="${L('Descer', 'Down')}">↓</button><button class="icon-btn" data-rm="${i}" aria-label="${L('Remover', 'Remove')}">✕</button></div></div>`; }).join('') || `<div class="vazio card">${L('Nenhum exercício ainda.', 'No exercises yet.')}</div>`}</div>
        <div class="row" style="margin-top:16px"><button class="btn pri grow" id="salvar">${L('Salvar treino', 'Save workout')}</button><a class="btn ghost" href="#treinos">${L('Cancelar', 'Cancel')}</a></div>`;
    };
    draw();
    const lerCampos = () => {
      rascunho.nome = $('#nome').value.trim() || L('Treino', 'Workout'); rascunho.desc = $('#desc').value.trim();
      const h = $('#comHiit').checked; if (h && !rascunho.hiit) rascunho.hiit = Personal.hiitCfg((S.perfil && S.perfil.nivel) || 'intermediario', 8); if (!h) delete rascunho.hiit;
    };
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
      else if (b.dataset.add) { const e = EX[b.dataset.add]; it.push({ ex: e.id, s: e.series, r: e.reps }); toast(exN(e) + L(' adicionado', ' added')); }
      else if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) [it[i - 1], it[i]] = [it[i], it[i - 1]]; }
      else if (b.dataset.dn) { const i = +b.dataset.dn; if (i < it.length - 1) [it[i + 1], it[i]] = [it[i], it[i + 1]]; }
      else if (b.dataset.rm) { it.splice(+b.dataset.rm, 1); }
      else if (b.id === 'salvar') {
        if (!it.length && !rascunho.hiit) return toast(L('Adicione pelo menos um exercício', 'Add at least one exercise'));
        if (!rascunho.desc) rascunho.desc = gruposDe(rascunho).map((g) => grN(GR[g])).join(', ');
        delete rascunho.fixo;
        const idx = S.treinos.findIndex((x) => x.id === rascunho.id);
        if (idx >= 0) S.treinos[idx] = rascunho; else S.treinos.push(rascunho);
        if (!t) S.trilha = S.trilha || 'meu';
        salvar(); edGrupos = []; toast(L('Treino salvo', 'Workout saved')); location.hash = '#treinos'; return;
      } else return;
      const y = scrollY; draw(); scrollTo(0, y);
    };
  }

  // ---------- PERSONAL ----------
  let sugestao = null, vozRec = null;
  function rostinho() {
    const e = { view: 'f', a: { A: [20, 150], a: [8, 8] }, chao: true, props: [] };
    return Figura.svgFor(e).replace('viewBox="0 0 300 320"', 'viewBox="110 40 80 80"');
  }
  function telaPersonal() {
    const p = S.perfil;
    const objN = { hipertrofia: L('ganhar massa', 'build muscle'), emagrecer: L('emagrecer', 'lose fat'), forca: L('ganhar força', 'get stronger'), condicionamento: L('condicionamento', 'conditioning') }[p.objetivo];
    app.innerHTML = `<div class="coach"><div class="av">${rostinho()}</div><div class="balao">${L('Oi! Eu sou o <b>Rafa</b>, seu personal de bolso. Pergunte por voz qual exercício é melhor para o seu objetivo, ou peça um treino para hoje.', "Hi! I'm <b>Rafa</b>, your pocket coach. Ask me by voice which exercise is best for your goal, or ask for a workout for today.")}</div></div>
      <button class="btn pri full voz-btn" id="vozGrande" style="margin-top:16px"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>${L('Chamar o Personal', 'Call the Coach')}</button>
      <div class="card stack" style="margin-top:12px">
        <button class="btn full" id="sugHoje">${L('Treino sugerido para hoje', 'Suggested workout for today')}</button>
        <div class="mut small">${L('Escolho os grupos que você treinou há mais tempo, olhando o seu histórico.', 'I pick the muscle groups you trained longest ago, based on your history.')}</div>
        <div id="sugBox"></div>
      </div>
      <div class="sec"><h2 class="h3">${L('Seu perfil', 'Your profile')}</h2><a class="btn sm" href="#inicio">${L('Refazer perguntas', 'Redo questions')}</a></div>
      <div class="card"><div class="stats"><div class="stat"><span class="label">${L('Objetivo', 'Goal')}</span><b class="small">${esc(objN)}</b></div><div class="stat"><span class="label">${L('Nível', 'Level')}</span><b class="small">${esc({ iniciante: L('Iniciante', 'Beginner'), intermediario: L('Intermediário', 'Intermediate'), avancado: L('Avançado', 'Advanced') }[p.nivel])}</b></div><div class="stat"><span class="label">${L('Semana', 'Week')}</span><b class="small">${p.dias} × ${p.tempo} min</b></div></div>
        <a class="btn full" href="#trilhas" style="margin-top:12px">${L('Ver minhas trilhas de treino', 'See my training tracks')}</a></div>`;
    const mostrarSug = () => {
      if (!sugestao) return;
      $('#sugBox').innerHTML = `<div class="plano-dia"><h3>${esc(sugestao.desc)}</h3><ol>${sugestao.itens.map((it) => `<li><a href="#" data-ver="${it.ex}">${esc(exN(EX[it.ex]))}</a> <span class="mut">${it.s > 1 ? it.s + '×' : ''}${esc(it.r)}</span></li>`).join('')}</ol>
        <div class="row" style="margin-top:10px"><button class="btn ok sm" id="usarSug">${L('Fazer agora', 'Do it now')}</button><button class="btn sm" id="outraSug">${L('Outra opção', 'Another option')}</button></div></div>`;
    };
    mostrarSug();
    app.onclick = (ev) => {
      const v = ev.target.closest('[data-ver]'); if (v) { ev.preventDefault(); return abrirExercicio(v.dataset.ver); }
      const b = ev.target.closest('button'); if (!b) return;
      if (b.id === 'vozGrande') return chamarPersonal();
      if (b.id === 'sugHoje' || b.id === 'outraSug') { sugestao = Personal.hoje(S.hist, S.personal, Date.now()); mostrarSug(); }
      if (b.id === 'usarSug') {
        sugestao.id = 'sug-' + hojeISO(); S.treinos = S.treinos.filter((t) => t.id !== sugestao.id); S.treinos.push(sugestao);
        S.sessao = novaSessao(sugestao.id); salvar(); location.hash = '#hoje';
      }
    };
  }

  // Chamar o Personal: voz → pergunta → resposta falada + exercícios
  function chamarPersonal() {
    const exemplos = [L('O que fazer para crescer o peito?', 'How do I grow my chest?'), L('Como perder barriga?', 'How do I lose belly fat?'), L('Melhor exercício para glúteo', 'Best glute exercise'), L('Quanto descansar entre as séries?', 'How long should I rest between sets?')];
    abrirModal(`<button class="icon-btn fechar" data-fechar aria-label="${L('Fechar', 'Close')}">✕</button>
      <div class="label">${L('Personal', 'Coach')}</div><h2 class="h2" style="margin:4px 0 12px">${L('Qual a sua dúvida?', 'What is your question?')}</h2>
      <button class="mic" id="mic" aria-label="${L('Falar', 'Speak')}"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
      <p class="mut small" id="micTxt" style="text-align:center">${Voz.temMic ? L('Toque no microfone e fale', 'Tap the mic and speak') : L('Seu navegador não tem reconhecimento de voz. Escreva a pergunta abaixo.', 'Your browser has no speech recognition. Type your question below.')}</p>
      <form id="pForm" class="row"><input type="text" id="pergunta" class="grow" placeholder="${L('Ou escreva aqui…', 'Or type here…')}"><button class="btn pri sm">${L('Perguntar', 'Ask')}</button></form>
      <div class="chips wrap" style="margin-top:8px">${exemplos.map((x) => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div id="resp"></div>`);
    const responder = (q) => {
      $('#pergunta').value = q;
      const r = Voz.responder(q, S.perfil);
      $('#resp').innerHTML = `<div class="balao" style="margin-top:14px">${esc(r.texto)}</div>
        ${r.lista.length ? `<div class="grid" style="margin-top:12px">${r.lista.map((id) => `<button class="ex-card" data-verp="${id}">${thumb(id)}<b>${esc(exN(EX[id]))}</b></button>`).join('')}</div>` : ''}`;
      Figura.fit($('#resp'));
      Voz.falar(r.texto);
    };
    $('#pForm').onsubmit = (ev) => { ev.preventDefault(); responder($('#pergunta').value); };
    $('#modalBody').onclick = (ev) => {
      const x = ev.target.closest('[data-ex]'); if (x) return responder(x.dataset.ex);
      const v = ev.target.closest('[data-verp]'); if (v) return abrirExercicio(v.dataset.verp);
      if (ev.target.closest('#mic')) {
        if (!Voz.temMic) return $('#pergunta').focus();
        if (vozRec) { vozRec.stop(); return; }
        Voz.pararFala();
        $('#mic').classList.add('ouvindo'); $('#micTxt').textContent = L('Ouvindo…', 'Listening…');
        vozRec = Voz.ouvir((t) => { $('#pergunta').value = t; }, (final, erro) => {
          vozRec = null; const m = $('#mic'); if (!m) return; m.classList.remove('ouvindo');
          if (erro && !final) { $('#micTxt').textContent = erro === 'not-allowed' ? L('Permita o uso do microfone para falar.', 'Allow microphone access to speak.') : L('Não entendi. Tente de novo ou escreva.', "I didn't catch that. Try again or type."); return; }
          $('#micTxt').textContent = L('Toque no microfone e fale', 'Tap the mic and speak');
          if (final) responder(final);
        });
      }
    };
  }

  // ---------- PROGRESSO: histórico, calorias e fotos antes/depois ----------
  let selFotos = [];
  function telaProgresso() {
    const agora = new Date();
    const sem = S.hist.filter((h) => agora - new Date(h.data) < 7 * 864e5);
    const mes = S.hist.filter((h) => { const d = new Date(h.data); return d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear(); }).length;
    const series = S.hist.reduce((a, h) => a + h.itens.reduce((b, i) => b + (i.feitos || 0), 0), 0);
    const kcalSem = sem.reduce((a, h) => a + (h.kcal || 0), 0);
    const fotos = S.corpo.slice().sort((a, b) => a.data - b.data);
    let h = `<h1 class="h1">${L('Progresso', 'Progress')}</h1>
      <div class="stats" style="margin-top:12px"><div class="stat"><b>${sem.length}</b><span>${L('treinos em 7 dias', 'workouts in 7 days')}</span></div><div class="stat"><b>${num(kcalSem)}</b><span>${L('kcal em 7 dias', 'kcal in 7 days')}</span></div><div class="stat"><b>${series}</b><span>${L('séries no total', 'total sets')}</span></div></div>
      <div class="sec"><h2 class="h3">${L('Fotos de antes e depois', 'Before and after photos')}</h2><label class="btn pri sm" for="fotoCorpo">+ ${L('Foto', 'Photo')}</label></div>
      <input type="file" accept="image/*" id="fotoCorpo" hidden>
      <div class="card stack"><div class="mut small">${L('Tire as fotos sempre no mesmo lugar, com a mesma luz e roupa, de frente, corpo inteiro e braços um pouco afastados do corpo. As fotos ficam só neste aparelho.', 'Always take photos in the same place, light and clothing, facing the camera, full body, arms slightly away from the body. Photos stay on this device only.')}</div>
        ${fotos.length ? `<div class="fotos-grade" id="fotosGrade">${fotos.map((f) => `<button class="foto-mini" data-foto="${f.id}" aria-pressed="${selFotos.includes(f.id)}"><img data-corpo="${f.id}" alt=""><span class="data">${dataBR(f.data)}${f.peso ? ' · ' + num(f.peso, 1) + ' kg' : ''}</span></button>`).join('')}</div>
          <div class="mut small">${L('Selecione duas fotos (antes e depois) para comparar.', 'Select two photos (before and after) to compare.')}</div>
          <div class="row"><button class="btn grow" id="comparar" ${selFotos.length === 2 ? '' : 'disabled'}>${L('Comparar com IA', 'Compare with AI')}</button><button class="btn perigo" id="rmFoto" ${selFotos.length ? '' : 'disabled'}>${L('Apagar', 'Delete')}</button></div>`
        : `<div class="vazio">${L('Nenhuma foto ainda. Tire a foto de "antes" hoje.', 'No photos yet. Take your "before" photo today.')}</div>`}
      </div>
      <div class="sec"><h2 class="h3">${L('Histórico de treinos', 'Workout history')}</h2><span class="mut small">${mes} ${L('neste mês', 'this month')}</span></div><div class="stack">`;
    h += S.hist.length ? S.hist.slice(0, 80).map((x, n) => {
      const d = new Date(x.data); const f = x.itens.reduce((a, i) => a + (i.feitos || 0), 0), tot = x.itens.reduce((a, i) => a + i.s, 0);
      return `<div class="card hist"><div class="d data">${String(d.getDate()).padStart(2, '0')}<small>${d.toLocaleDateString(I18N.locale(), { month: 'short' }).replace('.', '')}</small></div>
        <div><b>${esc(x.nome)}</b><div class="mut small data">${x.inicio ? hora(x.inicio) + '–' + hora(x.fim) + ' · ' : ''}${x.min} min · ${f}/${tot} ${L('séries', 'sets')}${x.kcal ? ' · ~' + x.kcal + ' kcal' : ''}${x.hiit ? ' · HIIT ' + x.hiit.feitas + '/' + x.hiit.total : ''}</div>
        <div class="mut small">${x.itens.filter((i) => i.carga).slice(0, 4).map((i) => esc(exN(EX[i.ex] || { nome: i.ex })) + ' ' + esc(i.carga) + 'kg').join(' · ')}</div></div>
        <button class="icon-btn" data-delh="${n}" aria-label="${L('Apagar', 'Delete')}">✕</button></div>`;
    }).join('') : `<div class="vazio card">${L('Quando você fizer o check-out de um treino, ele aparece aqui.', 'When you check out of a workout, it shows up here.')}</div>`;
    h += `</div>`;
    app.innerHTML = h;
    document.querySelectorAll('[data-corpo]').forEach(async (img) => { img.src = (await FotoDB.url('corpo:' + img.dataset.corpo)) || ''; });
    $('#fotoCorpo').onchange = async (ev) => {
      const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
      const id = Date.now().toString(36);
      await FotoDB.put('corpo:' + id, await FotoDB.reduzir(f, 1400));
      S.corpo.push({ id, data: Date.now(), peso: S.perfil && S.perfil.peso }); salvar();
      toast(L('Foto salva neste aparelho', 'Photo saved on this device')); render();
    };
    app.onclick = async (ev) => {
      const fo = ev.target.closest('[data-foto]');
      if (fo) { const id = fo.dataset.foto; selFotos = selFotos.includes(id) ? selFotos.filter((x) => x !== id) : [...selFotos.slice(-1), id]; const y = scrollY; render(); scrollTo(0, y); return; }
      const d = ev.target.closest('[data-delh]');
      if (d && (await confirmar(L('Apagar este registro?', 'Delete this record?'), L('Apagar', 'Delete')))) { S.hist.splice(+d.dataset.delh, 1); salvar(); render(); }
      if (ev.target.id === 'rmFoto' && (await confirmar(L('Apagar as fotos selecionadas?', 'Delete the selected photos?'), L('Apagar', 'Delete')))) {
        for (const id of selFotos) { await FotoDB.del('corpo:' + id); S.corpo = S.corpo.filter((f) => f.id !== id); }
        selFotos = []; salvar(); render();
      }
      if (ev.target.id === 'comparar') compararFotos();
    };
  }
  async function compararFotos() {
    const [a, b] = selFotos.map((id) => S.corpo.find((f) => f.id === id)).sort((x, y) => x.data - y.data);
    const [ua, ub] = await Promise.all([FotoDB.url('corpo:' + a.id), FotoDB.url('corpo:' + b.id)]);
    const dias = Math.round((b.data - a.data) / 864e5);
    abrirModal(`<button class="icon-btn fechar" data-fechar aria-label="${L('Fechar', 'Close')}">✕</button>
      <div class="label">${L('Antes e depois', 'Before and after')} · ${dias} ${L('dias', 'days')}</div><h2 class="h2" style="margin:4px 0 12px">${L('Sua evolução', 'Your progress')}</h2>
      <div class="antes-depois"><figure><img id="imA" src="${ua}" alt=""><figcaption class="data">${L('Antes', 'Before')} · ${dataBR(a.data)}</figcaption></figure><figure><img id="imB" src="${ub}" alt=""><figcaption class="data">${L('Depois', 'After')} · ${dataBR(b.data)}</figcaption></figure></div>
      <button class="btn pri full" id="rodarIA" style="margin-top:12px">${L('Analisar com IA', 'Analyze with AI')}</button>
      <div id="iaRes" class="mut small" style="margin-top:10px">${L('A análise roda no seu celular. Na primeira vez baixa o modelo (cerca de 15 MB) e depois funciona sem internet.', 'The analysis runs on your phone. The first time it downloads the model (about 15 MB), then it works offline.')}</div>`);
    $('#rodarIA').onclick = async (ev) => {
      ev.target.disabled = true; $('#iaRes').textContent = L('Analisando as fotos…', 'Analyzing the photos…');
      try {
        await Promise.all([$('#imA').decode(), $('#imB').decode()]);
        const A = await IAFotos.medir($('#imA')), B = await IAFotos.medir($('#imB'));
        const c = IAFotos.comparar(A, B);
        const linha = (rot, x, y, k) => `<tr><td>${rot}</td><td class="data">${num(x, 2)}</td><td class="data">${num(y, 2)}</td><td class="data">${(k > 0 ? '+' : '') + num(k, 1)}%</td></tr>`;
        $('#iaRes').innerHTML = `<div class="balao">${c.frases.map(esc).join('<br>')}</div>
          <table class="tabela"><thead><tr><th class="label">${L('Medida', 'Measure')}</th><th class="label">${L('Antes', 'Before')}</th><th class="label">${L('Depois', 'After')}</th><th class="label">Δ</th></tr></thead><tbody>
          ${linha(L('Ombros / tronco', 'Shoulders / torso'), A.ombro, B.ombro, c.d.ombro)}${linha(L('Cintura / tronco', 'Waist / torso'), A.cintura, B.cintura, c.d.cintura)}${linha(L('Quadril / tronco', 'Hips / torso'), A.quadril, B.quadril, c.d.quadril)}${linha(L('Ombro ÷ cintura (V)', 'Shoulder ÷ waist (V)'), A.vShape, B.vShape, c.d.vShape)}</tbody></table>
          <p>${L('Estimativa por visão computacional, não substitui avaliação física com fita ou bioimpedância. Fotos com ângulo, luz ou roupa diferentes mudam o resultado.', 'Computer-vision estimate; it does not replace a physical assessment with tape or bioimpedance. Different angle, light or clothing change the result.')}</p>`;
      } catch (e) {
        const m = String(e && e.message);
        $('#iaRes').textContent = m === 'sem-pessoa' || m === 'corpo-cortado' ? L('Não encontrei o corpo inteiro em uma das fotos. Use fotos de frente, do ombro ao quadril visíveis.', 'I could not find the full body in one photo. Use front photos with shoulders to hips visible.')
          : navigator.onLine ? L('Não consegui analisar agora. Tente de novo.', 'Could not analyze right now. Try again.') : L('Na primeira análise é preciso internet para baixar o modelo de IA.', 'The first analysis needs internet to download the AI model.');
        ev.target.disabled = false;
      }
    };
  }

  // ---------- PERFIL / CONFIGURAÇÕES ----------
  function telaPerfil() {
    const p = S.perfil;
    app.innerHTML = `<h1 class="h1">${L('Perfil e dados', 'Profile and data')}</h1>
      <div class="card stack" style="margin-top:12px"><div class="label">${L('Seus dados', 'Your data')}</div>
        <div class="data">${p.sexo === 'f' ? L('Feminino', 'Female') : L('Masculino', 'Male')} · ${p.idade} ${L('anos', 'years')} · ${num(p.peso, 1)} kg · ${p.altura} cm</div>
        <div class="row"><label class="grow"><span class="label">${L('Atualizar peso (kg)', 'Update weight (kg)')}</span><input type="number" inputmode="decimal" id="novoPeso" value="${p.peso}" step="0.1"></label><button class="btn sm" id="salvarPeso" style="align-self:end">${L('Salvar', 'Save')}</button></div>
        <a class="btn" href="#inicio">${L('Refazer as perguntas', 'Redo the questions')}</a></div>
      <div class="sec"><h2 class="h3">${L('Idioma', 'Language')}</h2></div>
      <div class="opcoes"><button class="opcao" data-lang="pt" aria-pressed="${I18N.lang === 'pt'}"><b>Português</b></button><button class="opcao" data-lang="en" aria-pressed="${I18N.lang === 'en'}"><b>English</b></button></div>
      <div class="sec"><h2 class="h3">${L('Salvar na nuvem', 'Cloud backup')}</h2></div>
      <div class="card stack" id="nuvemBox"></div>
      <div class="sec"><h2 class="h3">Backup</h2></div>
      <div class="card stack"><div class="mut small">${L('Treinos, histórico e perfil ficam neste aparelho. Exporte de vez em quando para não perder, ou para passar para outro celular. As fotos não entram no arquivo.', 'Workouts, history and profile stay on this device. Export now and then so you do not lose them, or to move to another phone. Photos are not included in the file.')}</div>
        <div class="row"><button class="btn" id="exp">${L('Exportar (JSON)', 'Export (JSON)')}</button><label class="btn" for="imp">${L('Importar', 'Import')}</label><input type="file" id="imp" accept="application/json,.json" hidden></div>
        <button class="btn ghost" id="restaurar">${L('Restaurar Treino I e II da ficha', 'Restore Workout I and II from the sheet')}</button></div>
      <p class="mut small" style="margin-top:18px">${L('Desenhos feitos em código para este app. O atleta "Rafa" é um personagem fictício. Sem anúncios.', 'Drawings made in code for this app. The athlete "Rafa" is a fictional character. No ads.')}</p>`;
    app.onclick = (ev) => { const b = ev.target.closest('[data-lang]'); if (b) { I18N.set(b.dataset.lang); render(); } };
    desenharNuvem();
    $('#salvarPeso').onclick = () => { const v = +$('#novoPeso').value; if (v < 30 || v > 250) return toast(L('Peso inválido', 'Invalid weight')); p.peso = v; salvar(); toast(L('Peso atualizado', 'Weight updated')); render(); };
    $('#exp').onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'neoradar-gym-backup-' + hojeISO() + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('#imp').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try { const o = JSON.parse(await f.text()); if (!o.treinos) throw 0; S = Object.assign(novoEstado(), o); salvar(); toast(L('Backup importado', 'Backup imported')); render(); }
      catch (e) { toast(L('Arquivo inválido', 'Invalid file')); }
    };
    $('#restaurar').onclick = () => {
      for (const t of TREINOS_PADRAO) { const i = S.treinos.findIndex((x) => x.id === t.id); if (i >= 0) S.treinos[i] = clone(t); else S.treinos.unshift(clone(t)); }
      salvar(); toast(L('Treino I e II restaurados', 'Workout I and II restored'));
    };
  }

  // ---------- Nuvem (Supabase) ----------
  function desenharNuvem() {
    const box = $('#nuvemBox'); if (!box) return;
    const E = Nuvem.estado;
    if (E.usuario) {
      box.innerHTML = `<div class="row"><span class="selo ok">${L('Conectado', 'Connected')}</span><span class="data grow">${esc(E.usuario.email)}</span></div>
        <div class="mut small data">${Nuvem.ocupado ? L('Sincronizando…', 'Syncing…') : E.ultimo ? L('Última sincronização: ', 'Last sync: ') + dataBR(E.ultimo) + ' ' + hora(E.ultimo) : ''}</div>
        ${E.erro ? `<div class="aviso">${L('Atenção', 'Warning')}: ${esc(E.erro)}</div>` : ''}
        <div class="mut small">${L('Treinos, histórico e fotos vão para o seu espaço privado na nuvem. Só você vê.', 'Workouts, history and photos go to your private cloud space. Only you can see them.')}</div>
        <div class="row"><button class="btn pri grow" id="nSync">${L('Sincronizar agora', 'Sync now')}</button><button class="btn" id="nSair">${L('Sair', 'Sign out')}</button></div>`;
      $('#nSync').onclick = () => Nuvem.sincronizar(S, aplicarNuvem);
      $('#nSair').onclick = async () => { await Nuvem.sair(); };
    } else {
      box.innerHTML = `<div class="mut small">${L('Opcional. Entre com e-mail para guardar seus treinos e fotos na nuvem e usar em outro aparelho. Sem login, tudo continua só neste celular.', 'Optional. Sign in with email to keep workouts and photos in the cloud and use them on another device. Without sign-in, everything stays on this phone.')}</div>
        <form id="nForm" class="stack"><label><span class="label">E-mail</span><input type="email" id="nEmail" autocomplete="email" required></label>
        <label><span class="label">${L('Senha (mín. 6)', 'Password (min. 6)')}</span><input type="password" id="nSenha" autocomplete="current-password" minlength="6" required></label>
        <div class="row"><button class="btn pri grow" data-modo="entrar">${L('Entrar', 'Sign in')}</button><button class="btn grow" data-modo="criar">${L('Criar conta', 'Create account')}</button></div></form>
        ${E.erro ? `<div class="aviso">${esc(E.erro)}</div>` : ''}`;
      let modo = 'entrar';
      box.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => (modo = b.dataset.modo)));
      $('#nForm').onsubmit = async (ev) => {
        ev.preventDefault();
        if (!navigator.onLine) return toast(L('Sem internet agora', 'No internet right now'));
        try {
          const r = await Nuvem.entrar($('#nEmail').value.trim(), $('#nSenha').value, modo === 'criar');
          if (r.precisaConfirmar) toast(L('Confirme pelo link enviado ao seu e-mail e depois entre.', 'Confirm through the link sent to your email, then sign in.'));
          else Nuvem.sincronizar(S, aplicarNuvem);
        } catch (e) { Nuvem.estado.erro = e.message || String(e); desenharNuvem(); }
      };
    }
  }
  Nuvem.ouvir(() => desenharNuvem());
  let jaSincronizou = false;
  Nuvem.ouvir((E) => { if (E.usuario && !jaSincronizou) { jaSincronizou = true; Nuvem.sincronizar(S, aplicarNuvem); } if (!E.usuario) jaSincronizou = false; });
  addEventListener('online', () => Nuvem.sincronizar(S, aplicarNuvem));
  Nuvem.iniciar();

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
