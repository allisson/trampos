# Roteiro de implementação

Cada sessão cabe numa conversa separada e termina com o jogo funcionando. As regras estão em [spec.md](spec.md).

## Como usar

Abra uma sessão nova neste repositório e peça:

> Leia `docs/spec.md` e `docs/roadmap.md` e faça a próxima sessão pendente.

**Regras de toda sessão**

1. Faça só o que está na sessão. Ideia nova vai para "Depois", no fim deste arquivo.
2. Se a spec não responder uma dúvida que muda o jogo, pergunte antes de decidir.
3. Termine com `npm test` passando e com o jogo aberto num navegador, sem erro no console.
4. Marque cada item com `[x]` assim que ele terminar e for conferido, não tudo no fim. O que depende de uma pessoa só é marcado depois que ela confirmar.
5. Com todos os itens marcados, troque ☐ por ☑ na tabela "Situação" e anote em "Registro" o que a próxima sessão precisa saber.
6. Commit local pode. `git push`, pull request e publicação só com aprovação.

**Dica para testar:** no console do navegador, `trampos` dá acesso à posição (`trampos.eu`), ao trabalho atual (`trampos.pedido`) e às teclas (`trampos.tecla`). Dá para pôr o veículo perto do destino em vez de percorrer o trajeto inteiro.

## Situação

A ordem é a da tabela. As sessões V são de visual.

| # | Sessão | Depende de | Feita |
|---|---|---|---|
| 1 | Trazer o protótipo | | ☑ |
| V1 | Visual: veículos, pessoas e luz | 1 | ☐ |
| V2 | Visual: rua e casas | V1 | ☐ |
| 2 | Dinheiro e progresso salvo | 1 | ☐ |
| 3 | Bicicleta e vários veículos | 2, V1 | ☐ |
| 4 | Garagem | 3 | ☐ |
| 5 | Corrida de carro | 4 | ☐ |
| 6 | Espaço para dois | 5 | ☐ |
| 7 | Curiosidades da cidade | 5 | ☐ |
| V3 | Visual: marcos de Campina Grande | V1 | ☐ |
| 8 | Teste com crianças e publicação | 6, 7, V2, V3 | ☐ |
| 9 | Ladeiras | 8 | ☐ |
| 10 | Mais de Campina Grande | 9 | ☐ |

---

## Fase A: o jogo completo

### Sessão 1: Trazer o protótipo

**Objetivo:** o jogo que já existe roda a partir deste repositório.

- [x] Copiar o conteúdo da pasta vizinha `../motoca`, **menos o `LICENSE` e o `README.md`**: valem os que já estão aqui.
- [x] Trocar a chave do `localStorage` de `motoca` para `trampos`.
- [x] Em `CONTRIBUINDO.md`, trocar "motoca" por "veículo".
- [x] Completar o `README.md` com como jogar e o link para `CONTRIBUINDO.md`, e atualizar a "Situação". Tirar do `AGENTS.md` o aviso de que só há documentação.
- [x] **Pronto quando:** os 7 testes passam, uma entrega vai da retirada até as estrelas, e o placar continua lá depois de recarregar.

### Sessão V1: Visual: veículos, pessoas e luz

**Objetivo:** definir o padrão de capricho do jogo no que mais aparece na tela. Spec 5.

A referência de nível é a cena inicial do Gêteá São Paulo (`getea.co/sp`): carro, moto e pedestres vistos de perto. Só o nível de detalhe. Código, arte, vozes e marcas não se copiam, e as cores continuam quentes e ensolaradas.

- [x] **Medir antes:** quadros por segundo, triângulos e chamadas de desenho, no computador e num celular de verdade. O celular precisa de uma pessoa.
- [x] **Moto:** motor, garfo, raios, escapamento e baú como peças separadas.
- [x] **Carro do trânsito:** contorno curvo, vidro com reflexo, rodas com raios, maçanetas, faróis e lanternas.
- [x] **Pessoas:** corpo proporcional, rosto, mãos, cabelos e roupas variados, e jeito de andar natural. Quem pilota continua de capacete.
- [x] **Luz:** sombra de contato, reflexo em vidro, água e pintura, e cores mais ricas.
- [x] Usar menos detalhe no que está longe e uma versão leve no celular.
- [x] Trocar o nome `criarMotoca` e "motoca" nos comentários por "moto".
- [x] **Pronto quando:** a mesma cena, fotografada antes e depois, mostra a diferença, e o desempenho segue na meta da spec no computador e no celular.
- [ ] **Pronto quando:** uma pessoa aprovou o resultado.

### Sessão V2: Visual: rua e casas

**Objetivo:** a rua no mesmo padrão da sessão V1. Antecipada a pedido, e ampliada com árvores e carros estacionados. A referência de nível é o cenário do Gêteá São Paulo, sem copiar nada.

- [x] **Chão:** calçada com juntas e piso tátil, meio-fio, bueiros e asfalto gasto.
- [x] **Casas e lojas:** fachadas variadas, com portões, grades, varandas, toldos e telhados. Só nomes fictícios.
- [x] **Rua:** postes com fios, lixeiras, bancos e plantas.
- [x] **Árvores:** copas com folhas, em vez de bolas lisas, que se desfazem quando ficam entre a câmera e o veículo.
- [x] **Carros estacionados:** só em rua de mão única, sem trancar nenhuma passagem.
- [x] Manter tudo igual em todos os aparelhos, com `sorteio(semente)`.
- [x] **Pronto quando:** casas inventadas vizinhas nunca têm a mesma cor, os testes de Lote inventado passam, e o desempenho segue na meta no computador e no celular.
- [ ] **Pronto quando:** uma pessoa aprovou o resultado.

### Sessão 2: Dinheiro e progresso salvo

**Objetivo:** cada entrega paga, e o dinheiro fica guardado. Spec 3.3 e 3.8.

- [ ] Criar `src/ganhos.js`, sem 3D: pagamento por distância, gorjeta, e leitura do progresso com validação.
- [ ] Mostrar `R$` no placar e o valor ganho no aviso de entrega concluída.
- [ ] Trocar `guardado` e `salvar`, em `src/main.js`, pelo formato novo.
- [ ] **Testes:** o exemplo de R$ 11 da spec; progresso ausente, corrompido, com valor negativo ou com veículo desconhecido volta ao estado inicial.
- [ ] **Pronto quando:** o dinheiro sobe após a entrega e continua igual depois de recarregar.

### Sessão 3: Bicicleta e vários veículos

**Objetivo:** o jogador começa de bicicleta, e o código aceita qualquer veículo. Spec 3.2.

- [ ] Criar `src/veiculos.js` com os dados de cada veículo: preço, velocidade, aceleração, tamanho para colisão, câmera e trabalho.
- [ ] Fazer `pilotar` e `filmar`, em `src/main.js`, lerem esses dados em vez de números fixos.
- [ ] Criar a bicicleta em `src/personagens.js`, com pedais e pernas em movimento e mochila de entrega. Ela não tem ronco de motor.
- [ ] Deixar a cor do veículo configurável.
- [ ] Preparar um carro dirigível a partir de `criarCarro`, com rodas que giram.
- [ ] **Testes:** cada veículo tem todos os dados. A colisão considera o comprimento do carro, não só o centro.
- [ ] **Pronto quando:** um jogo novo começa de bicicleta, e os três veículos andam, viram e param nas paredes ao trocar `emUso` à mão no progresso salvo.

### Sessão 4: Garagem

**Objetivo:** gastar o dinheiro. Spec 3.5.

- [ ] Criar a tela com `<dialog>`: trocar de veículo e comprar moto, velocidade e cor.
- [ ] Pausar o jogo e o tempo da entrega enquanto ela está aberta.
- [ ] Pôr a regra de compra em `src/ganhos.js`.
- [ ] **Não oferecer ainda** o carro (sessão 5) nem o espaço (sessão 6), que não fariam nada.
- [ ] **Testes:** compra sem dinheiro é recusada sem alterar nada; compra repetida de velocidade não cobra de novo; o dinheiro nunca fica negativo.
- [ ] **Pronto quando:** dá para juntar R$ 60, comprar a moto, pintar, sair andando com ela e encontrar tudo igual depois de recarregar. Funciona só com teclado e só com toque.

### Sessão 5: Corrida de carro

**Objetivo:** o carro libera o segundo trabalho. Spec 3.1 e 3.7, sem as curiosidades.

- [ ] Vender o carro na Garagem.
- [ ] Generalizar `novaEtapa` e `chegar`, em `src/main.js`, para atender Entrega e Corrida.
- [ ] Passageiro acena na calçada, embarca, e desce no destino.
- [ ] Pagamento de Corrida e textos próprios no cartão do trabalho.
- [ ] **Testes:** pagamento da Corrida; o veículo em uso define o trabalho.
- [ ] **Pronto quando:** uma corrida completa paga certo, e voltar para a moto traz de volta as entregas.

### Sessão 6: Espaço para dois

**Objetivo:** uma retirada e dois destinos. Spec 3.6.

- [ ] Vender a melhoria Espaço para os três veículos.
- [ ] Sortear dois destinos diferentes, com o mais próximo da retirada primeiro.
- [ ] Mostrar no cartão e no minimapa quantas paradas faltam.
- [ ] Calcular pagamento e estrelas de cada destino.
- [ ] **Testes:** ordem dos destinos; pagamento de cada um; o segundo destino ainda permite 3 estrelas num trajeto normal.
- [ ] **Pronto quando:** entrega dupla e corrida dupla funcionam, e quem não comprou Espaço continua com um destino só.

### Sessão 7: Curiosidades da cidade

**Objetivo:** aprender sobre a cidade enquanto dirige. Spec 3.7 e 4.

- [ ] Aceitar `curiosidades` em `cidade.json`.
- [ ] Mostrar o balão do passageiro: um por vez, sem repetir na mesma corrida e com tempo para uma criança ler.
- [ ] Escrever as de Campina Grande, com pelo menos uma para cada marco que tenha fonte confiável. **Pesquisar e conferir cada fonte; não escrever de memória.**
- [ ] Atualizar `CONTRIBUINDO.md`.
- [ ] **Testes:** toda cidade tem pelo menos 3 curiosidades, com texto curto e fonte `https`.
- [ ] **Pronto quando:** passar pelo Museu dos Três Pandeiros numa corrida mostra a curiosidade dele, e uma pessoa revisou todos os textos.

### Sessão V3: Visual: marcos de Campina Grande

**Objetivo:** quem mora na cidade reconhece os quatro marcos na hora.

**Precisa de uma pessoa:** reunir fotos de referência de cada marco, de vários lados, e aprovar o resultado.

- [ ] Refazer os quatro marcos em `marcos.json` a partir das fotos.
- [ ] Se faltar forma para isso, acrescentar em `src/formas.js` e explicar em `CONTRIBUINDO.md`. O marco continua sendo só JSON.
- [ ] **Pronto quando:** cada marco, comparado lado a lado com a foto, é reconhecido por alguém de Campina Grande.

---

## Fase B: abrir ao público

### Sessão 8: Teste com crianças e publicação

**Objetivo:** ajustar com uso real e pôr no ar.

**Precisa de uma pessoa:**

- [ ] Jogar num celular de verdade e anotar a fluidez.
- [ ] Ver uma ou mais crianças jogando, sem ajudar. Anotar onde travam e se querem continuar.
- [ ] Conferir os marcos com quem conhece Campina Grande.
- [ ] Conferir o nome "Trampos" quanto a marca registrada.
- [ ] Escolher a hospedagem e configurar o domínio.

**No código:**

- [ ] Ajustar os números 🎚️ da spec com o que foi observado.
- [ ] Corrigir o desempenho no celular, se ficar abaixo da meta.
- [ ] Rodar `npm test` em todo pull request, com GitHub Actions, e criar um modelo de pull request para cidade nova.
- [ ] Seguir o `CONTRIBUINDO.md` do zero com uma cidade pequena, como Garanhuns, para provar que o caminho funciona e que o preenchimento automático convence.
- [ ] Publicar em `trampos.allisson.dev`, **com aprovação**.
- [ ] **Pronto quando:** o jogo abre no endereço público pelo celular, e um pull request de cidade com erro é barrado pelo teste.

---

## Fase C: a cidade cresce

### Sessão 9: Ladeiras

**Objetivo:** o relevo real de cada cidade.

- [ ] **Decidir primeiro:** a fonte de altitude, conferindo licença, precisão e tamanho.
- [ ] Incluir a altitude em `mapa.json` pelo gerador.
- [ ] Ajustar chão, ruas, prédios, água, trânsito, câmera e sombras. Hoje tudo supõe altura zero, e o chão é pintado em camadas sem disputar profundidade: **esta é a sessão mais arriscada**. Se ficar grande, divida em "terreno e ruas" e "o resto".
- [ ] Fazer a subida pesar mais na bicicleta que na moto, sem nunca parar o jogador.
- [ ] **Pronto quando:** as ladeiras aparecem, nada flutua nem afunda, o Açude Velho continua plano e o desempenho segue na meta.

### Sessão 10: Mais de Campina Grande

**Objetivo:** chegar ao Parque do Povo e à Catedral.

- [ ] **Decidir primeiro:** uma área maior, carregada em pedaços, ou áreas separadas escolhidas na tela inicial. A segunda opção é bem mais simples e já cabe no formato atual.
- [ ] Fazer os marcos novos a partir de fotos de referência.
- [ ] **Pronto quando:** dá para trabalhar nas duas áreas com o mesmo dinheiro e os mesmos veículos.

---

## Depois

Ideias sem compromisso. Só entram numa sessão depois de conversadas.

- Dia e noite
- São João em junho
- Outros trabalhos, como carteiro ou feirante

## Registro

Uma ou duas linhas por sessão feita: data, o que mudou em relação ao plano e o que a próxima precisa saber.

- **Sessão 1, 2026-12-25:** protótipo copiado e funcionando. Além do plano, o glossário mudou: Trabalho é cada serviço feito, não o tipo, e entrou o termo Garagem. O placar salvo na chave antiga não migra. O nome `criarMotoca` e "motoca" em comentários ficaram de propósito: a sessão V1 troca quando reescrever esses trechos. Ainda sem teste num celular real.
- **Sessão V1, 2026-12-25:** pronta no código, medida num Mac e num Galaxy A54 (60 quadros por segundo nos dois, antes e depois). **Falta uma pessoa aprovar as fotos para marcar ☑.** Para as próximas: `tubo`, `casca` e `contorno`, em `src/formas.js`, fazem formas lisas; uma tinta pode ser `[cor, aspereza, metal]`; `animar(tempo, velocidade)` move pessoas e rodas; o carro já tem eixos separados, que a sessão 3 pode reaproveitar. Também foi corrigido um defeito do protótipo: pedestres sem lugar para nascer andavam no meio do açude.
- **Sessão V2, 2026-12-25:** feita antes da sessão 2, a pedido. Medida num Mac M1 e num Galaxy A54, com 60 quadros por segundo nos dois. **Falta uma pessoa aprovar para marcar ☑.** Para as próximas: `src/fachadas.js` decide as aberturas de cada fachada, sem 3D; o que é miúdo some ao longe pela lista `somem`, em `src/mundo.js`; carro estacionado é obstáculo no terreno, e a bicicleta e o carro da sessão 3 precisam passar por ele.
