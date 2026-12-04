/* Backup na nuvem (opcional): Supabase, schema "gym" e bucket privado "gym-fotos".
   O app continua 100% offline; quando há login e internet, envia e recebe as mudanças. */
(function () {
  const URL_SB = 'https://gdehjvqwrsksthdedahu.supabase.co';
  const CHAVE = 'sb_publishable_4743YEG3IltrkfT0eYlLMQ_eEJk6KVB'; // chave pública (segura no navegador; os dados são protegidos por RLS)
  const BUCKET = 'gym-fotos';
  let sbP = null, timer = null, ocupado = false, ouvintes = [];
  const estado = { usuario: null, ultimo: localStorage.getItem('neoradargym.sync') || null, erro: null };

  function cliente() {
    if (!sbP) sbP = carregarScript('vendor/supabase.js').then(() => {
      const sb = window.supabase.createClient(URL_SB, CHAVE, { db: { schema: 'gym' }, auth: { persistSession: true, storageKey: 'neoradargym.auth', detectSessionInUrl: true } });
      sb.auth.onAuthStateChange((_e, s) => { estado.usuario = s ? s.user : null; avisar(); });
      return sb;
    });
    sbP.catch(() => (sbP = null));
    return sbP;
  }
  function carregarScript(src) {
    if (window.supabase) return Promise.resolve();
    return new Promise((ok, err) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = err; document.head.appendChild(el); });
  }
  const avisar = () => ouvintes.forEach((f) => { try { f(estado); } catch (e) { /* */ } });
  const idSessao = (h) => String(h.inicio || new Date(h.data).getTime());

  async function iniciar() {
    if (!localStorage.getItem('neoradargym.auth') && !location.hash.includes('access_token')) return; // nunca entrou: não carrega nada da rede
    try { const sb = await cliente(); const { data } = await sb.auth.getSession(); estado.usuario = data.session ? data.session.user : null; avisar(); } catch (e) { /* offline */ }
  }

  async function entrar(email, senha, criar) {
    const sb = await cliente();
    const r = criar
      ? await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.origin + location.pathname } })
      : await sb.auth.signInWithPassword({ email, password: senha });
    if (r.error) throw r.error;
    estado.usuario = r.data.user && r.data.session ? r.data.user : null; avisar();
    return { precisaConfirmar: criar && !r.data.session };
  }
  async function sair() { const sb = await cliente(); await sb.auth.signOut(); estado.usuario = null; avisar(); }

  // Envia tudo que mudou e traz o que existe só na nuvem
  async function sincronizar(S, aplicar) {
    if (ocupado || !estado.usuario || !navigator.onLine) return;
    ocupado = true; estado.erro = null; avisar();
    try {
      const sb = await cliente(); const uid = estado.usuario.id;
      // 1. Puxa da nuvem
      const [pf, es, ss] = await Promise.all([
        sb.from('perfis').select('dados').maybeSingle(),
        sb.from('estado').select('dados,atualizado').maybeSingle(),
        sb.from('sessoes').select('id,dados').order('inicio', { ascending: false }).limit(500)
      ]);
      for (const r of [pf, es, ss]) if (r.error) throw r.error;
      let mudou = false;
      if (!S.perfil && pf.data && pf.data.dados && pf.data.dados.idade) { S.perfil = pf.data.dados; mudou = true; }
      const local = S.atualizado || 0, remoto = es.data ? new Date(es.data.atualizado).getTime() : 0;
      if (es.data && remoto > local && es.data.dados.treinos) { Object.assign(S, es.data.dados); S.atualizado = remoto; mudou = true; }
      const ids = new Set(S.hist.map(idSessao));
      for (const r of ss.data || []) if (!ids.has(r.id) && r.dados && r.dados.itens) { S.hist.push(r.dados); mudou = true; }
      if (mudou) { S.hist.sort((a, b) => new Date(b.data) - new Date(a.data)); aplicar(); }
      // 2. Envia
      const agora = new Date().toISOString();
      const dadosEstado = { treinos: S.treinos, semana: S.semana, cargas: S.cargas, trilha: S.trilha, corpo: S.corpo, eqFotos: S.eqFotos, personal: S.personal };
      const ups = [
        sb.from('perfis').upsert({ user_id: uid, dados: S.perfil || {}, atualizado: agora }),
        sb.from('estado').upsert({ user_id: uid, dados: dadosEstado, atualizado: new Date(S.atualizado || Date.now()).toISOString() })
      ];
      const enviadas = new Set(S.nuvemSessoes || []);
      const novas = S.hist.filter((h) => !enviadas.has(idSessao(h)));
      if (novas.length) ups.push(sb.from('sessoes').upsert(novas.map((h) => ({ user_id: uid, id: idSessao(h), inicio: new Date(h.inicio || h.data).toISOString(), fim: h.fim ? new Date(h.fim).toISOString() : null, treino: h.nome, series: h.itens.reduce((a, i) => a + (i.feitos || 0), 0), kcal: h.kcal || null, dados: h })), { onConflict: 'user_id,id' }));
      const res = await Promise.all(ups);
      for (const r of res) if (r.error) throw r.error;
      S.nuvemSessoes = S.hist.map(idSessao);
      // 3. Fotos: envia as que faltam e baixa as que só existem na nuvem
      const fotos = S.nuvemFotos || [];
      const quero = S.corpo.map((f) => ({ chave: 'corpo:' + f.id, id: 'corpo-' + f.id, tipo: 'corpo', data: f.data, peso: f.peso }))
        .concat(Object.keys(S.eqFotos || {}).map((ex) => ({ chave: 'eq:' + ex, id: 'eq-' + ex, tipo: 'aparelho', data: Date.now() })));
      for (const f of quero) {
        const caminho = uid + '/' + f.id + '.jpg';
        const blob = await FotoDB.get(f.chave).catch(() => null);
        if (blob && !fotos.includes(f.id)) {
          const up = await sb.storage.from(BUCKET).upload(caminho, blob, { upsert: true, contentType: blob.type || 'image/jpeg' });
          if (up.error) throw up.error;
          await sb.from('fotos').upsert({ user_id: uid, id: f.id, tipo: f.tipo, data: new Date(f.data).toISOString(), peso: f.peso || null, caminho }, { onConflict: 'user_id,id' });
          fotos.push(f.id);
        } else if (!blob) {
          const dl = await sb.storage.from(BUCKET).download(caminho);
          if (!dl.error && dl.data) { await FotoDB.put(f.chave, dl.data); if (!fotos.includes(f.id)) fotos.push(f.id); }
        }
      }
      S.nuvemFotos = fotos;
      estado.ultimo = new Date().toISOString(); localStorage.setItem('neoradargym.sync', estado.ultimo);
      aplicar(true);
    } catch (e) {
      estado.erro = (e && (e.message || e.error_description)) || String(e);
    } finally { ocupado = false; avisar(); }
  }

  window.Nuvem = {
    estado, iniciar, entrar, sair, sincronizar,
    agendar(S, aplicar) { if (!estado.usuario) return; clearTimeout(timer); timer = setTimeout(() => sincronizar(S, aplicar), 4000); },
    ouvir(f) { ouvintes.push(f); },
    get ocupado() { return ocupado; }
  };
})();
