/* "Chamar o Personal": ouve a pergunta (voz do navegador) e responde com base no catálogo, sem internet. */
(function () {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const GRUPO_PAL = {
    peito: ['peito', 'peitoral', 'chest', 'pec'],
    costas: ['costas', 'dorsal', 'lat', 'back', 'v shape', 'formato v'],
    ombro: ['ombro', 'deltoide', 'shoulder', 'delts'],
    biceps: ['bicep', 'braco', 'braço', 'arm', 'muque'],
    triceps: ['tricep', 'flacidez do braco', 'tchauzinho'],
    perna: ['perna', 'coxa', 'quadricep', 'posterior', 'leg', 'thigh', 'hamstring'],
    gluteo: ['glute', 'bumbum', 'bunda', 'butt', 'quadril', 'hip'],
    panturrilha: ['panturrilha', 'batata da perna', 'calf', 'calves'],
    abdomen: ['abdom', 'barriga', 'abs', 'core', 'tanquinho', 'cintura', 'belly', 'waist', 'six pack'],
    hiit: ['hiit', 'hit', 'intervalado', 'interval', 'tabata']
  };
  const tem = (q, arr) => arr.some((p) => q.includes(norm(p)));
  const EXmap = () => Object.fromEntries(EXERCICIOS.map((e) => [e.id, e]));
  // Melhores exercícios por grupo (ordem de prioridade); os primeiros são os mais seguros para iniciante
  const TOP = {
    peito: ['supino-reto', 'supino-inclinado', 'flexao', 'crossover'],
    costas: ['puxada-aberta', 'remada-baixa', 'remada-serrote', 'remada-curvada'],
    ombro: ['desenvolvimento', 'elevacao-lateral', 'crucifixo-inverso', 'elevacao-frontal'],
    biceps: ['rosca-direta', 'rosca-alternada', 'rosca-martelo', 'rosca-scott'],
    triceps: ['triceps-pulley', 'triceps-frances', 'triceps-testa', 'mergulho-banco'],
    perna: ['leg-45', 'agachamento', 'extensora', 'mesa-flexora', 'stiff'],
    gluteo: ['elevacao-pelvica', 'agachamento-sumo', 'afundo', 'abducao'],
    panturrilha: ['panturrilha-smith', 'panturrilha-halter'],
    abdomen: ['prancha', 'abdominal-supra', 'abdominal-infra', 'obliquo-cross'],
    hiit: ['polichinelo', 'mountain-climber', 'joelho-alto', 'agachamento-salto']
  };

  function responder(pergunta, perfil) {
    const q = norm(pergunta);
    const ex = EXmap();
    const nivel = (perfil && perfil.nivel) || 'iniciante';
    const linhas = []; let lista = [];
    if (!q.trim()) return { texto: L('Não ouvi nada. Pode repetir a pergunta?', "I didn't hear anything. Can you repeat?"), lista };

    if (tem(q, ['dor', 'machuc', 'lesao', 'lesão', 'hernia', 'tendinite', 'pain', 'injur', 'hurt'])) {
      linhas.push(L('Se está com dor, pare o exercício que provoca a dor e procure um médico ou fisioterapeuta antes de continuar. Dor articular não é sinal de treino bom.',
        'If you feel pain, stop the exercise that causes it and see a doctor or physiotherapist before continuing. Joint pain is not a sign of a good workout.'));
      if (tem(q, ['costas', 'lombar', 'back'])) { linhas.push(L('Para fortalecer a lombar com segurança, depois de liberado: prancha e elevação pélvica, sem carga alta.', 'To strengthen the lower back safely, once cleared: plank and glute bridge, no heavy load.')); lista = ['prancha', 'elevacao-pelvica']; }
      return { texto: linhas.join(' '), lista };
    }
    if (tem(q, ['dieta', 'comer', 'aliment', 'proteina', 'whey', 'creatina', 'suplement', 'diet', 'protein', 'eat', 'food'])) {
      return { texto: L('Alimentação e suplementos variam muito de pessoa para pessoa. O ideal é falar com um nutricionista. Do meu lado, garanto um treino consistente e a técnica certa.',
        'Nutrition and supplements vary a lot from person to person. Best to talk to a dietitian. On my side, I make sure your training is consistent and your form is right.'), lista };
    }
    if (tem(q, ['descanso', 'descansar', 'intervalo entre', 'rest'])) {
      return { texto: L('Descanse 60 a 90 segundos entre séries para ganhar massa, 2 a 3 minutos para força e 30 a 45 segundos para emagrecer ou condicionamento. O app já liga o cronômetro quando você marca a série.',
        'Rest 60 to 90 seconds between sets for muscle gain, 2 to 3 minutes for strength and 30 to 45 seconds for fat loss or conditioning. The app starts the timer when you tick a set.'), lista };
    }
    if (tem(q, ['quantas series', 'quantas repet', 'how many sets', 'how many reps', 'series e repet'])) {
      return { texto: L('Massa: 3 a 4 séries de 8 a 12. Força: 4 a 5 séries de 4 a 6. Emagrecer: 3 séries de 12 a 15 com pouco descanso. A última repetição deve ser difícil, mas sem perder a postura.',
        'Muscle: 3 to 4 sets of 8 to 12. Strength: 4 to 5 sets of 4 to 6. Fat loss: 3 sets of 12 to 15 with short rest. The last rep should be hard, without losing form.'), lista };
    }
    if (tem(q, ['aquec', 'warm'])) {
      return { texto: L('Aqueça 5 minutos no elíptico ou esteira e faça uma série leve do primeiro exercício antes da carga de trabalho.', 'Warm up 5 minutes on the elliptical or treadmill and do one light set of the first exercise before your working weight.'), lista: ['eliptico', 'esteira'] };
    }

    const grupos = Object.keys(GRUPO_PAL).filter((g) => tem(q, GRUPO_PAL[g]));
    const emagrecer = tem(q, ['emagrec', 'perder peso', 'perder gordura', 'secar', 'queimar', 'caloria', 'lose weight', 'fat', 'burn', 'slim']);
    const massa = tem(q, ['massa', 'hipertrof', 'crescer', 'aumentar', 'ganhar', 'definir', 'muscle', 'grow', 'bigger', 'gain', 'tone']);
    const forca = tem(q, ['forca', 'força', 'strength', 'stronger', 'carga']);
    const postura = tem(q, ['postura', 'posture', 'corcunda', 'ombro caido']);

    if (postura) { grupos.push('costas'); lista.push('crucifixo-inverso', 'voador-dorsal', 'remada-baixa', 'prancha'); linhas.push(L('Para postura, fortaleça a parte de trás dos ombros e o meio das costas, e o abdômen.', 'For posture, strengthen the rear delts, mid back and core.')); }
    if (emagrecer && !grupos.length) {
      linhas.push(L('Para emagrecer, o que mais funciona é treino de força com todos os grupos grandes, mais HIIT 2 a 3 vezes por semana, e constância. Não existe perder gordura só de um lugar: abdominal não queima a barriga sozinho.',
        'For fat loss, what works best is strength training for all big muscle groups plus HIIT 2 to 3 times a week, and consistency. Spot reduction does not exist: crunches alone do not burn belly fat.'));
      lista.push('agachamento', 'leg-45', 'remada-baixa', 'supino-reto', 'mountain-climber', 'polichinelo');
    }
    for (const g of grupos) {
      const ids = (TOP[g] || []).filter((id) => ex[id] && !(nivel === 'iniciante' && ['agachamento-salto', 'remada-curvada', 'triceps-testa'].includes(id)));
      lista.push(...ids.slice(0, g === 'abdomen' && emagrecer ? 2 : 4));
      const nomeG = grN(GRUPOS.find((x) => x.id === g) || { nome: g });
      if (g === 'abdomen' && emagrecer) linhas.push(L('Para a barriga: o abdominal fortalece, mas quem tira a gordura é o gasto calórico total. Junte HIIT e treino de pernas e costas.', 'For the belly: ab work strengthens it, but fat comes off with total calorie burn. Add HIIT and leg and back training.'));
      else linhas.push(L(`Para ${nomeG.toLowerCase()}, os melhores aqui são:`, `For ${nomeG.toLowerCase()}, the best here are:`) + ' ' + ids.slice(0, 4).map((id) => exN(ex[id])).join(', ') + '.');
      if (g === 'abdomen' && emagrecer) lista.push('mountain-climber', 'agachamento', 'remada-baixa');
    }
    if (grupos.length && !postura) {
      if (forca) linhas.push(L('Para força: 4 a 5 séries de 4 a 6 repetições, descanso de 2 a 3 minutos, sempre com técnica perfeita.', 'For strength: 4 to 5 sets of 4 to 6 reps, 2 to 3 minutes rest, always with perfect form.'));
      else if (emagrecer) linhas.push(L('Use 3 séries de 12 a 15 com 30 a 45 segundos de descanso.', 'Use 3 sets of 12 to 15 with 30 to 45 seconds rest.'));
      else if (massa || true) linhas.push(L('Faça 3 a 4 séries de 8 a 12, aumentando a carga quando as 12 ficarem fáceis. Treine esse grupo 2 vezes por semana.', 'Do 3 to 4 sets of 8 to 12, adding weight when 12 gets easy. Train this group twice a week.'));
    }
    if (!linhas.length) {
      linhas.push(L('Posso indicar exercícios para um grupo ou objetivo. Pergunte, por exemplo: "o que fazer para crescer o peito?", "como perder barriga?" ou "melhor exercício para glúteo".',
        'I can suggest exercises for a muscle group or goal. Ask, for example: "how do I grow my chest?", "how to lose belly fat?" or "best glute exercise".'));
    }
    lista = [...new Set(lista)].filter((id) => ex[id]).slice(0, 6);
    return { texto: linhas.join(' '), lista };
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function ouvir(onTexto, onFim) {
    if (!SR) return null;
    const r = new SR();
    r.lang = I18N.locale(); r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
    let final = '';
    r.onresult = (ev) => { let t = ''; for (const res of ev.results) t += res[0].transcript; final = t; onTexto(t, false); };
    r.onerror = (ev) => onFim(final, ev.error);
    r.onend = () => onFim(final);
    r.start();
    return r;
  }
  function falar(texto) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = I18N.locale(); u.rate = 1.02;
    const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(I18N.lang === 'en' ? 'en' : 'pt'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  window.Voz = { responder, ouvir, falar, temMic: !!SR, pararFala: () => window.speechSynthesis && speechSynthesis.cancel() };
})();
