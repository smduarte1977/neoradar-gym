# NeoRadar | GYM

App web de treinos (PWA), em HTML, CSS e JavaScript puro, hospedado no GitHub Pages. Português e inglês. Funciona offline na academia.

- **Começo**: pergunta sexo, idade, peso, altura, nível e objetivo, e monta **duas trilhas** (musculação por grupos, ou corpo inteiro + HIIT), mais **Montar meu treino** e a ficha Treino I e II.
- **Hoje**: check-in com hora, séries marcadas, carga, cronômetro de descanso, foto opcional do aparelho, HIIT com cronômetro de intervalos e check-out com duração e calorias (MET × peso × tempo).
- **Exercícios**: 61 exercícios desenhados e animados com trajetória correta e erros a evitar.
- **Progresso**: histórico com início e fim, séries e kcal; fotos de antes e depois com **IA no próprio celular** (MediaPipe Pose) medindo ombros, cintura e quadril em proporção ao tronco.
- **Personal**: botão "Chamar o Personal" que ouve a pergunta por voz e indica os exercícios para o resultado desejado (offline, regras sobre o catálogo).

## Dados

- Tudo fica no aparelho (localStorage e IndexedDB). Funciona sem login.
- **Nuvem opcional** (Supabase, projeto lorenzo-kart): schema `gym` (perfis, estado, sessoes, fotos) e bucket privado `gym-fotos`, com RLS por usuário (`auth.uid()`). A chave em `js/nuvem.js` é a chave pública (publishable); a proteção é feita pelas regras RLS.

## Bibliotecas incluídas (pasta vendor)

- `vendor/mediapipe`: @mediapipe/tasks-vision 0.10.14 e o modelo pose_landmarker_lite (Apache 2.0).
- `vendor/supabase.js`: @supabase/supabase-js 2 (MIT).

## Ilustrações

Vetores gerados em código em `js/figura.js`. O atleta "Rafa" é um personagem fictício.

## Instalar no celular

Abra o link e use "Adicionar à tela de início".
