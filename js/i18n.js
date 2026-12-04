/* Idioma do app (PT / EN). L('texto pt', 'text en') escolhe pelo idioma salvo. */
(function () {
  const KEY = 'neoradargym.lang';
  let lang = localStorage.getItem(KEY) || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
  const I18N = {
    get lang() { return lang; },
    set(l) { lang = l === 'en' ? 'en' : 'pt'; localStorage.setItem(KEY, lang); document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR'; },
    locale() { return lang === 'en' ? 'en-US' : 'pt-BR'; },
    dias() { return lang === 'en' ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']; },
    diasC() { return lang === 'en' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']; }
  };
  window.I18N = I18N;
  window.L = (pt, en) => (lang === 'en' && en != null ? en : pt);
  I18N.set(lang);

  // Textos de exercício no idioma certo
  const en = () => window.EX_EN || {};
  window.exN = (e) => (lang === 'en' && en()[e.id] ? en()[e.id].n : e.nome);
  window.exM = (e) => (lang === 'en' && en()[e.id] ? en()[e.id].m : e.musculos);
  window.exE = (e) => (lang === 'en' && en()[e.id] ? en()[e.id].e : e.equip);
  window.exD = (e) => (lang === 'en' && en()[e.id] ? en()[e.id].d : e.dicas);
  window.exX = (e) => (lang === 'en' && en()[e.id] ? en()[e.id].x : e.erros);
  window.grN = (g) => (lang === 'en' && window.GRUPOS_EN && window.GRUPOS_EN[g.id] ? window.GRUPOS_EN[g.id] : g.nome);
})();
