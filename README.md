# Meu Treino

App pessoal de treinos, 100% gratuito e estático (HTML, CSS e JavaScript puro), hospedado no GitHub Pages.

- **Hoje**: abre o treino do dia da sua semana, marca as séries, anota a carga e tem cronômetro de descanso.
- **Treinos**: monta a semana (um treino por dia) e cria treinos escolhendo grupos (perna, costas, abdômen, bíceps, tríceps...).
- **Exercícios**: catálogo ilustrado com animação de cada movimento.
- **Personal**: monta uma divisão completa (2 a 6 dias) pelo objetivo, ou sugere o treino de hoje pelo histórico.
- **Histórico**: treinos finalizados, com backup em JSON.

Sem login, sem servidor e sem banco de dados: tudo fica salvo no próprio celular (localStorage). Use "Exportar" no Histórico para guardar uma cópia.

## Ilustrações

Os desenhos são vetores (SVG) gerados em código em `js/figura.js`. O atleta "Rafa" é um personagem fictício criado para o app; não há fotos nem imagens de terceiros.

## Como adicionar exercícios

Edite `data/exercicios.js`. Cada exercício tem duas poses (`a` = início, `b` = fim) com os ângulos de braços, pernas e tronco; o app anima entre elas.

Os treinos que vêm prontos (Treino I e II) ficam em `data/treinos.js`.

## Instalar no celular

Abra o link no navegador do celular e use "Adicionar à tela de início". O app funciona offline depois do primeiro acesso.
