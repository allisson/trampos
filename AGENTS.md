# Trampos

Jogo 3D de navegador, para crianças de 6 a 10 anos, sobre trabalhar com o próprio veículo em cidades reais do Brasil.

## Antes de começar

- [docs/spec.md](docs/spec.md) diz o que o jogo é e quais são as regras. Se o código e a spec divergirem, pergunte qual vale.
- [docs/roadmap.md](docs/roadmap.md) diz o que fazer agora. Faça uma sessão por vez, só o que está nela, e siga as "Regras de toda sessão".
- `GLOSSARY.md` define os termos. Use-os no código, na tela e nos textos.
- `docs/adr/` guarda o porquê das decisões difíceis de reverter.

## Comandos

```sh
npm start                # abre o jogo em http://localhost:8000
npm test                 # regras do jogo e validação de todas as cidades
npm run cidade -- <id>   # gera cidades/<id>/mapa.json a partir do OpenStreetMap, da Overture, da ESA WorldCover e do INPE
```

Não há `npm install`, build ou linter.

## Onde fica cada coisa

| Caminho | Conteúdo |
|---|---|
| `src/rotas.js`, `src/transito.js`, `src/entrega.js`, `src/pessoa.js`, `src/ofertas.js`, `src/curiosidades.js`, `src/ganhos.js`, `src/veiculos.js`, `src/terreno.js`, `src/fachadas.js` | regras, sem tela |
| `src/mundo.js`, `src/texturas.js`, `src/personagens.js`, `src/formas.js` | visual, todo gerado por código |
| `src/main.js` | o jogo: controles, câmera, trânsito, trabalhos e placar |
| `cidades/<id>/` | dados de cada cidade |
| `ferramentas/` | gerador de cidade e servidor local |
| `testes/` | testes com `node --test` |
| `vendor/three/` | Three.js, sem alterações nossas |

## Regras que não se quebram

- **Conteúdo para criança.** Sem violência, roubo, palavrão, bebida alcoólica, cigarro, aposta ou marca real. Ninguém perde, e o dinheiro nunca diminui por erro.
- **Privacidade.** Sem cadastro, coleta de dados, anúncio ou chamada a serviço externo durante o jogo.
- **Cidade é só JSON.** Nunca aceite código, imagem ou modelo 3D dentro de `cidades/`.
- **Texto de cidade entra na tela com `textContent`,** nunca com `innerHTML`.
- **Não edite `mapa.json` à mão.** Corrija o gerador ou o OpenStreetMap e gere de novo.
- **Não copie nada do Gêteá:** código, arte, vozes ou nome. Ele é só referência de clima.
- **Não invente fatos sobre uma cidade.** Curiosidade precisa de fonte conferida, e marco precisa de foto de referência.
- **Mantenha o crédito ao OpenStreetMap** visível no jogo, e à Overture, ao Google e à Microsoft quando o mapa usa construções da Overture. Vale o mesmo para a ESA WorldCover, quando o mapa usa o chão visto por satélite, e para o INPE, quando usa a foto do CBERS-4A.
- **Não copie mapa ou foto do Google Maps nem da Esri.** As licenças não permitem. Dado novo de mapa só entra com a licença conferida.

## Código

- JavaScript em módulos, sem dependência nova e sem etapa de build.
- Nomes, comentários, textos e commits em português.
- Comentário só para o porquê que o código não mostra.
- Regra nova de jogo fica num módulo sem 3D, com teste.
- Use `sorteio(semente)` no que monta a cidade, para ela sair igual em todo aparelho. `Math.random` só para o que muda a cada partida.
- Medidas em metros: x para leste, y para cima, z para o sul. Veículos e pessoas são modelados virados para +z.

## Antes de dizer que terminou

1. `npm test` passa.
2. O jogo abriu num navegador, sem erro no console, e você olhou a tela.
3. O que mudou funciona com teclado e com toque, também em tela de celular, e nas três câmeras.
4. A spec e o roteiro refletem o que foi feito.

Diga o que não foi testado. `git push`, pull request e publicação só com aprovação de quem mantém o projeto.
