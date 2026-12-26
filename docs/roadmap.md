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

A ordem é a da tabela. As sessões V são de visual, as M, de mapa, as J, do jeito de jogar, e as JP, de João Pessoa.

| # | Sessão | Depende de | Feita |
|---|---|---|---|
| 1 | Trazer o protótipo | | ☑ |
| V1 | Visual: veículos, pessoas e luz | 1 | ☑ |
| V2 | Visual: rua e casas | V1 | ☑ |
| M1 | Mapa de 3 km e três câmeras | V2 | ☑ |
| M2 | Campina Grande mais fiel, com trânsito real | M1 | ☐ |
| J1 | Andar a pé | M1 | ☑ |
| J2 | Celular: Entregas e Corridas | J1 | ☐ |
| J3 | Escolha do trabalho e corridas de carro | J2 | ☑ |
| M3 | Campina Grande pelas fotos de rua | M2 | ☐ |
| 2 | Dinheiro e progresso salvo | J3 | ☑ |
| 4 | Garagem | 2 | ☑ |
| 6 | Espaço para dois | 4 | ☑ |
| 7 | Curiosidades da cidade | J3 | ☑ |
| V3 | Visual: marcos de Campina Grande | V1 | ☐ |
| JP1 | João Pessoa: os dois mapas | M1 | ☑ |
| JP2 | João Pessoa: telhados, terrenos e ruas | JP1 | ☐ |
| JP3 | João Pessoa pelas fotos de rua | JP2 | ☐ |
| JP4 | Visual: marcos de João Pessoa | JP1 | ☐ |
| 8 | Teste com crianças e publicação | 6, 7, V2, V3, M2 | ☐ |
| 9 | Ladeiras | 8 | ☐ |
| 10 | Marcos do Centro | M1 | ☐ |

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
- [x] **Pronto quando:** uma pessoa aprovou o resultado.

### Sessão V2: Visual: rua e casas

**Objetivo:** a rua no mesmo padrão da sessão V1. Antecipada a pedido, e ampliada com árvores e carros estacionados. A referência de nível é o cenário do Gêteá São Paulo, sem copiar nada.

- [x] **Chão:** calçada com juntas e piso tátil, meio-fio, bueiros e asfalto gasto.
- [x] **Casas e lojas:** fachadas variadas, com portões, grades, varandas, toldos e telhados. Só nomes fictícios.
- [x] **Rua:** postes com fios, lixeiras, bancos e plantas.
- [x] **Árvores:** copas com folhas, em vez de bolas lisas, que se desfazem quando ficam entre a câmera e o veículo.
- [x] **Carros estacionados:** só em rua de mão única, sem trancar nenhuma passagem.
- [x] Manter tudo igual em todos os aparelhos, com `sorteio(semente)`.
- [x] **Pronto quando:** casas inventadas vizinhas nunca têm a mesma cor, os testes de Lote inventado passam, e o desempenho segue na meta no computador e no celular.
- [x] **Pronto quando:** uma pessoa aprovou o resultado.

### Sessão M1: Mapa de 3 km e três câmeras

**Objetivo:** a cidade inteira em volta do Açude Velho e do Centro, vista também do alto. Começou como teste e foi aprovada para virar o jogo. Spec 4 e 5.

- [x] Área de 3 km × 3 km, montada em quadras conforme o jogador anda.
- [x] Construções reais da Overture Maps, com a licença conferida e o crédito na tela.
- [x] Câmeras inclinada, de cima e da rua, com a escolha salva.
- [x] **Pronto quando:** as três câmeras ficam em 60 quadros por segundo num celular de verdade.

### Sessão M2: Campina Grande mais fiel, com trânsito real

**Objetivo:** quem mora na cidade reconhece as ruas e o jeito como o trânsito anda nelas.

**Por que agora:** o veículo começava na contramão da Rua Doutor Severino Cruz, no Açude Velho, e as setas ignoravam a mão: num sorteio de 42 rotas, 29 passavam por algum trecho na contramão.

"Trânsito real" aqui são as regras e o movimento típico de cada rua. Trânsito ao vivo exigiria chamada externa durante o jogo, que a spec proíbe.

- [x] **Decidir primeiro:** o que acontece na contramão e no vermelho. Pode passar, sem punição nem perda de Estrela; na contramão aparece uma placa com o sentido certo.

**Mão das ruas**

- [x] Começar na mão certa.
- [x] Fazer `caminhosAte`, em `src/rotas.js`, respeitar a mão.
- [x] Sortear só lugares a que se chega e de que se sai sem contramão.
- [x] Mostrar o sentido da rua com setas pintadas no asfalto e placas. Linha amarela separa mãos opostas; branca, faixas do mesmo sentido.
- [x] Pôr os carros estacionados virados para o sentido da rua, e os do trânsito na faixa certa, também em rua de mão única com mais de uma faixa.

**Movimento das ruas**

- [x] Guardar em `mapa.json`, pelo gerador: semáforos, placas de pare e de preferência, velocidade, número de faixas, tipo de piso, conversões proibidas e pontos de ônibus.
- [x] Pôr mais carros nas avenidas e poucos nas ruas de bairro, cada um na velocidade da via. Onde o mapa não informar, usar um padrão por tipo de rua.
- [x] Fazer os semáforos funcionarem, com os carros parando no vermelho sem travar o cruzamento.
- [x] Fazer os carros darem a volta nas rotatórias e a preferência em cruzamento.

**Fidelidade do mapa**

- [x] Desenhar paralelepípedo, bloco de concreto e terra onde o piso é esse. Fora do asfalto não há faixa central nem rachadura pintada; rua de terra também não tem meio-fio.
- [x] Usar as alturas, os andares e as cores que o OpenStreetMap informa. Só o que faltar é inventado. São 26 prédios com cor de parede e 37 com cor ou material de telhado.
- [x] Tratar os terrenos vazios: descobrir quais são vazios de verdade e quais são falha do dado, e dar um chão convincente a cada um. O satélite (ESA WorldCover, quadrados de 10 m) mostra mato e mata; o OpenStreetMap, estacionamentos, pátios e obras. Só 10 construções da Overture caem num vazio e ficam de fora, porque o contorno atravessa uma rua.
- [x] Tirar da foto do CBERS-4A, do INPE (18/04/2025), o tipo dos telhados e o chão dos terrenos. A classe saiu para 83% das casas. Entre cerâmica e não cerâmica, ela acertou 29 dos 31 prédios com telhado descrito no OpenStreetMap em que arriscou uma resposta. No A54, 60 quadros por segundo nas três câmeras, em duas rodadas, como na versão anterior; pior quadro de 41 ms.
- [x] Pôr no jogo construções que só a foto mostra. São 72 (3,5 ha): o gerador achou 101 candidatas, e 29 erradas ou duvidosas saíram depois de olhadas na foto. É pouco perto do que falta: de 245 prédios grandes que escondemos do detector para testar, uma primeira versão, mais rígida, reencontrou 6 com o contorno certo. Telhado colado no vizinho, sem sombra, ou cinza como a rua não aparece.
- [x] Plantar as árvores inventadas dos quintais só onde a foto vê planta. Antes, 72% delas caíam onde não há.
- [x] Medir no A54 a versão com as construções e as árvores da foto: 60 quadros por segundo nas três câmeras, em duas rodadas, como na versão anterior. Passaram de 24 ms 5 quadros de 10.090, contra 13 de 10.082; pior quadro de 82 ms, contra 75 ms.
- [x] Cortar na borda os prédios que passam dela. O gerador jogava fora 18, entre eles o galpão perto da Rua Júlia Agra Ferreira, que está no OpenStreetMap desde 2018 e parecia faltar.
- [ ] Desenhar no OpenStreetMap os prédios que faltam, em lotes pequenos, com a conta de quem mantém o projeto e aprovação de cada envio. Prontos: 1 na Rua Padre Ibiapina (edição 193803231) e 3 perto da Nereu Ramos (193803343). Dos 59 terrenos sem explicação com mais de 1.000 m² (11 ha), há galpões e prédios fora dos mapas, pátios, mato e terra. Faltam o resto da quadra da Padre Ibiapina (-7.21616, -35.88646) e a da Ouro Branco (-7.21440, -35.88932), de telhados colados, em que a imagem não mostra bem onde um acaba e o outro começa. Usar só a imagem que o editor do OpenStreetMap oferece, e só dentro dele: a licença não deixa copiar dela para o jogo.
- [ ] Conferir ruas, mãos e construções em volta do Açude Velho e do Centro. Erro do mapa se corrige no OpenStreetMap, com a pessoa que mantém o projeto, nunca em `mapa.json`. Já conferido no Centro e no Açude Velho: nenhum cruzamento com sentidos que se chocam, e as placas de sentido e de conversão que o Mapillary reconhece nas fotos (quase todas de junho de 2023) batiam com o mapa, fora duas. Na esquina das ruas Giló Guedes e Manoel Pereira de Araújo (-7.22228, -35.87627), a placa proíbe virar à direita e o mapa deixava: corrigido no OpenStreetMap (edição 193815674) e já no jogo. Na Rua José Branco Ribeiro, perto da Avenida Doutor Elpídio de Almeida (-7.23159, -35.87714), uma placa indica mão única para sudeste e o mapa diz mão dupla. Falta perguntar a quem mora na cidade sobre essa rua e sobre as de mão dupla sem confirmação, como Coronel Salvino Figueiredo, Desembargador Trindade, Elias Afora e Almirante Tamandaré. **Não copiar dados do Google Maps nem da Esri:** as licenças não permitem.
- [x] Achar a causa dos quadros isolados de até 76 ms no celular e reduzi-los. Eram a memória jogada fora ao montar cada quadra, os passos longos da montagem, e o shader dos pedestres e os modelos de carro feitos só quando apareciam. No A54, com 18 s por câmera a 15 m/s: nenhum quadro acima de 24 ms na inclinada e na de cima, e pior quadro de 29 ms (antes, na mesma medida, 48 ms).
- [x] Deixar o semáforo e a linha de parada à vista com o celular em pé: os painéis ficam encostados nos lados.
- [x] **Testes:** o veículo começa no sentido permitido; nenhuma rota passa pela contramão; de toda Lanchonete se chega a algum Cliente; os dados novos são válidos em toda cidade.
- [x] **Pronto quando:** uma entrega inteira segue só ruas na mão certa, nas três câmeras, e o desempenho segue na meta no computador e no celular.
- [ ] **Pronto quando:** alguém de Campina Grande dirigiu em volta do Açude Velho e pelo Centro e confirmou os sentidos das ruas.

Se ficar grande, divida em "mão e movimento das ruas" e "fidelidade do mapa", nessa ordem.

O que o OpenStreetMap tinha nessa área em 25/12/2026, para planejar:

| Dado | Quantidade |
|---|---|
| Vias de carro | 1.357 |
| Com velocidade / faixas / piso | 396 / 514 / 831 |
| Piso de paralelepípedo | 65 vias |
| Semáforos / placas de pare | 73 / 26 |
| Conversões proibidas / pontos de ônibus | 18 / 264 |
| Prédios, e quantos têm andares / altura / cor | 595, e 188 / 92 / 28 |

### Sessão J1: Andar a pé

**Objetivo:** o jogador desce da moto, anda na rua, e pega e entrega o Pedido a pé. Spec 3.1, 3.4 e 3.10.

- [x] Criar `src/pessoa.js`, sem 3D: quando dá para descer e subir, onde o Veículo encosta e onde o jogador aparece, sempre em lugar livre.
- [x] Botão **Descer** e **Subir** na tela e na tecla E, só quando dá para usar. Só o Veículo do jogador aceita subir.
- [x] Andar e parar a pé com os mesmos controles, com prédio e água barrando a passagem. Acertar as três câmeras para quem está a pé.
- [x] Deixar o Veículo encostado e vazio, com ícone no minimapa e setas de volta até ele.
- [x] Pôr a retirada na porta da Lanchonete e o Cliente na calçada, onde se chega a pé. Chegar de Veículo não pega nem entrega: mostra o botão Descer.
- [x] Pôr o Pedido na mão do jogador a pé e no baú quando ele pilota.
- [x] Fazer os carros pararem para o jogador a pé, sem travar o trânsito atrás do Veículo parado.
- [x] Passar a parada da Entrega de 8 s para 20 s no cálculo das Estrelas, e ajustar jogando.
- [x] **Testes:** ninguém sobe em Veículo que não é dele; não se desce em movimento; o jogador nunca aparece dentro de prédio, de água ou de carro; de Veículo não se pega nem se entrega; toda retirada e todo destino de cada cidade se alcança a pé.
- [x] **Pronto quando:** uma entrega inteira, descendo nas duas pontas, funciona com teclado e com toque e ainda permite 3 Estrelas, nas três câmeras. Um piloto automático fez uma em cada câmera, em cerca de 1 minuto, com 3 Estrelas nas três: na da rua e na inclinada descendo com a tecla E, na de cima tocando o botão num celular emulado.
- [x] **Pronto quando:** o desempenho segue na meta num celular de verdade. No A54, 60 quadros por segundo nas três câmeras, de moto e a pé, como na versão anterior no mesmo trajeto. De moto, em uma rodada, passaram de 24 ms 6 quadros na nova e 1 na anterior, de cerca de 1.800 em cada, com pior quadro de 52 ms contra 28 ms; a pé, 1 de 1.082, com pior quadro de 33 ms.

### Sessão J2: Celular: Entregas e Corridas

**Objetivo:** os trabalhos chegam pelo Celular, e a tela de início fala dos dois. Spec 3.1 e 3.11.

- [x] Criar `src/ofertas.js`, sem 3D: sortear a Oferta, aceitar e ver outra, com o aplicativo definido pelo Veículo.
- [x] Criar a tela do Celular com `<dialog>`, aberta por botão ou pela tecla T, só com o Veículo parado ou a pé. O jogo pausa enquanto ela está aberta.
- [x] Mostrar uma Oferta por vez, com comida, destino e distância, e os botões Aceitar e Ver outra. O pagamento em R$ entra na sessão 2.
- [x] Fazer o Celular tocar no começo e depois de cada entrega, com som discreto e aviso na tela, no lugar do Trabalho que aparecia sozinho.
- [x] Desenhar o ícone dos aplicativos Entregas e Corridas, sem copiar logotipo ou tela de aplicativo que existe. O Corridas fica apagado, com "Precisa de um carro", até a sessão J3.
- [x] Trocar o texto da tela de início e a descrição da página, que só falam de entrega de comida: apresentar os dois trabalhos, entregar comida e levar passageiros, sem prometer que o carro já está pronto.
- [x] **Testes:** a moto só recebe Oferta de Entrega; a Oferta vista de novo é diferente da anterior; ver outra não muda Dinheiro, Estrela nem placar; não chega Oferta com Trabalho em andamento.
- [x] **Pronto quando:** dá para recusar uma Oferta, aceitar a seguinte e terminar a entrega, só com teclado e só com toque. Feito num navegador nas três câmeras, com o toque num celular emulado, em pé; deitado, o Celular abre e cabe na tela.
- [x] **Pronto quando:** funciona com toque no A54: atender, ver outra, aceitar, abrir no meio do trabalho e guardar.
- [ ] **Pronto quando:** uma criança que não lê entende pelos ícones o que é aceitar.

### Sessão J3: Escolha do trabalho e corridas de carro

**Objetivo:** o jogador escolhe, na tela de início, entre Entregas de moto e Corridas de carro, e as duas funcionam. Spec 3.1, 3.2, 3.7 (sem as curiosidades) e 3.11.

- [x] Criar `src/veiculos.js` com os dados da moto e do carro: velocidade, aceleração, tamanho para colisão, câmera e trabalho.
- [x] Fazer `pilotar` e `filmar`, em `src/main.js`, lerem esses dados em vez de números fixos.
- [x] Preparar um carro dirigível a partir de `criarCarro`, com rodas que giram. Descer e subir funcionam também nele.
- [x] Trocar a lista de trabalhos da tela de início por dois botões, Entregas e Corridas, antes da cidade. Tirar o "Em breve!".
- [x] Criar o botão que volta à tela de início, dentro do Celular, para ninguém tocar sem querer. O Trabalho em andamento é cancelado sem custo.
- [x] Mostrar no Celular só o aplicativo do Trabalho escolhido, no lugar da aba apagada.
- [x] Sortear a Oferta de Corrida em `src/ofertas.js`.
- [x] Generalizar `novaEtapa` e `chegar`, em `src/main.js`, para atender Entrega e Corrida.
- [x] Passageiro acena na calçada, embarca, e desce no destino. O jogador não precisa sair do carro.
- [x] Escrever os textos próprios da Corrida no cartão do trabalho.
- [x] **Testes:** cada veículo tem todos os dados; a colisão considera o comprimento do carro, não só o centro; o Trabalho escolhido define o Veículo e as Ofertas; a parada da Corrida conta 8 s nas Estrelas.
- [x] **Pronto quando:** uma entrega e uma corrida completas funcionam, com troca pela tela de início, nas três câmeras, só com teclado e só com toque. Um piloto automático fez uma de cada em cada câmera, com 3 Estrelas, e trocou de trabalho no fim; botões por teclado em duas câmeras e por toque emulado na de cima, com a direção simulada por código.
- [x] **Pronto quando:** o carro segue na meta de desempenho no A54: 60 quadros por segundo nas três câmeras, com 1 quadro acima de 24 ms em 1.443 e pior de 32 ms. Abre em 4,1 s. Uma corrida inteira e a troca de trabalho funcionam com toque nele, com o carro posto perto do passageiro e do destino por código.

### Sessão M3: Campina Grande pelas fotos de rua

**Objetivo:** as avenidas e a volta do Açude Velho ficam mais parecidas com as reais, a partir de fotos de rua com licença aberta. Spec 4.

As fontes são o Mapillary e o Panoramax, as duas com fotos CC BY-SA. Google Street View não: as regras dele proíbem criar dados a partir das imagens. As fotos servem só para olhar e anotar, e **não entram no jogo**: têm placa de carro, marca real e licença própria.

- [x] **Decidir primeiro:** por onde os dados entram. Pelo OpenStreetMap, que o jogo já lê: os termos do Mapillary permitem isso e não deixam claro o uso direto. As fotos do Panoramax talvez permitam uso direto; falta ler a regra no servidor delas.
- [ ] Olhar as fotos da volta do Açude Velho e das avenidas, e anotar palmeiras, árvores, canteiros, muros, andares e cores das construções, com o link de cada foto. Onze fotos anotadas, com a volta do açude e um ou dois pontos por avenida, em [fotos-campina-grande.md](fotos-campina-grande.md). Falta seguir as avenidas inteiras, junto com a edição do OpenStreetMap.
- [ ] Nas ruas sem foto, ajustar as casas inventadas ao que se vê nas ruas vizinhas.
- [x] Gerar o mapa de novo e mostrar no jogo o que ele ainda ignora: canteiro central, muro, grade, canal aberto, fileira e espécie das árvores.
- [ ] **Precisa de uma pessoa:** conferir as anotações e enviar ao OpenStreetMap pela própria conta.
- [ ] **Pronto quando:** cinco pontos da cidade, comparados lado a lado com a foto, são reconhecidos por alguém de Campina Grande.

### Sessão 2: Dinheiro e progresso salvo

**Objetivo:** cada entrega e cada corrida pagam, e o dinheiro fica guardado. Spec 3.3 e 3.8.

- [x] Criar `src/ganhos.js`, sem 3D: pagamento por distância, gorjeta, e leitura do progresso com validação.
- [x] Mostrar `R$` no placar, o valor ganho no aviso de trabalho concluído e o pagamento na Oferta do Celular.
- [x] Trocar `guardado` e `salvar`, em `src/main.js`, pelo formato novo, sem perder a câmera escolhida.
- [x] **Testes:** o exemplo de R$ 11 da spec; pagamento da Corrida; progresso ausente, corrompido, com valor negativo ou com veículo desconhecido volta ao estado inicial.
- [x] **Pronto quando:** o dinheiro sobe após uma entrega e após uma corrida, e continua igual depois de recarregar.

### Sessão 4: Garagem

**Objetivo:** gastar o dinheiro. Spec 3.5.

- [x] Deixar a cor do veículo configurável.
- [x] Criar a tela com `<dialog>`: comprar velocidade e cor para o veículo em uso.
- [x] Pausar o jogo e o tempo da entrega enquanto ela está aberta.
- [x] Pôr a regra de compra em `src/ganhos.js`.
- [x] **Não oferecer ainda** o espaço (sessão 6), que não faria nada.
- [x] **Testes:** compra sem dinheiro é recusada sem alterar nada; compra repetida de velocidade não cobra de novo; o dinheiro nunca fica negativo.
- [x] **Pronto quando:** dá para juntar R$ 70, comprar a velocidade da moto, pintar, sair andando mais rápido e encontrar tudo igual depois de recarregar. Funciona só com teclado e só com toque.

### Sessão 6: Espaço para dois

**Objetivo:** uma retirada e dois destinos. Spec 3.6.

- [x] Vender a melhoria Espaço para a moto e o carro.
- [x] Sortear dois destinos diferentes, com o mais próximo da retirada primeiro.
- [x] Mostrar no cartão e no minimapa quantas paradas faltam.
- [x] Calcular pagamento e estrelas de cada destino.
- [x] **Testes:** ordem dos destinos; pagamento de cada um; o segundo destino ainda permite 3 estrelas num trajeto normal.
- [x] **Pronto quando:** entrega dupla e corrida dupla funcionam, e quem não comprou Espaço continua com um destino só.

### Sessão 7: Curiosidades da cidade

**Objetivo:** aprender sobre a cidade enquanto dirige. Spec 3.7 e 4.

- [x] Aceitar `curiosidades` em `cidade.json`.
- [x] Mostrar o balão do passageiro: um por vez, sem repetir na mesma corrida e com tempo para uma criança ler.
- [x] Escrever as de Campina Grande, com pelo menos uma para cada marco que tenha fonte confiável. **Pesquisar e conferir cada fonte; não escrever de memória.**
- [x] Atualizar `CONTRIBUINDO.md`.
- [x] **Testes:** toda cidade tem pelo menos 3 curiosidades, com texto curto e fonte `https`.
- [x] Passar pelo Museu dos Três Pandeiros numa corrida mostra a curiosidade dele.
- [x] **Pronto quando:** uma pessoa revisou todos os textos.

### Sessão V3: Visual: marcos de Campina Grande

**Objetivo:** quem mora na cidade reconhece os quatro marcos na hora.

**Precisa de uma pessoa:** reunir fotos de referência de cada marco, de vários lados, e aprovar o resultado.

- [x] Refazer o Museu, os Pioneiros e a Farra de Bodega em `marcos.json` a partir das fotos.
- [x] Fazer o Teatro Severino Cabral e a Pirâmide do Parque do Povo, que têm curiosidade e não tinham marco.
- [x] Fazer o Monumento aos 150 Anos, pedido na revisão dos marcos.
- [x] Pôr os semáforos do fim da Rua Dr. Severino Cruz, na esquina com a Miguel Couto. Faltavam no OpenStreetMap; as fotos do Mapillary confirmaram (edição 193817282).
- [ ] Refazer o letreiro "Eu ❤️ CG": falta uma foto de referência.
- [x] Se faltar forma para isso, acrescentar em `src/formas.js` e explicar em `CONTRIBUINDO.md`. O marco continua sendo só JSON.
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
- [ ] Rodar `npm test` em todo pull request, com GitHub Actions, e criar um modelo de pull request para cidade nova. O código está em `.github/`; falta ver rodar no GitHub.
- [x] Seguir o `CONTRIBUINDO.md` do zero com João Pessoa, a próxima cidade, para provar que o caminho funciona.
- [ ] Publicar em `trampos.allisson.dev`, **com aprovação**.
- [ ] **Pronto quando:** o jogo abre no endereço público pelo celular, e um pull request de cidade com erro é barrado pelo teste.

---

## Fase extra: João Pessoa mais fiel

Os dois mapas passam pelo que Campina Grande passou nas sessões M2, M3 e V3, para quem mora lá reconhecer as ruas e os lugares. A ordem é a mesma: primeiro o que sai de dados, depois as fotos de rua, por fim os marcos. O código dessas sessões já serve; aqui o trabalho é de dado, foto e conferência.

O que o OpenStreetMap tinha em 26/12/2026, para planejar. Construções da Overture fora da conta:

| Dado | Campina Grande | João Pessoa, Centro | João Pessoa, Orla |
|---|---|---|---|
| Vias de carro | 1.354 | 1.139 | 693 |
| Com número de faixas | 514 | 60 | 115 |
| Semáforos / placas de pare | 75 / 26 | 63 / 9 | 48 / 4 |
| Prédios / com altura ou andares | 602 / 199 | 292 / 9 | 3.961 / 424 |
| Árvores / com espécie | 1.579 / 1.237 | 1.482 / 0 | 581 / 0 |

### Sessão JP1: Os dois mapas

**Objetivo:** João Pessoa entra no jogo, com o Centro e a Lagoa num mapa e a Orla, de Tambaú a Cabo Branco, no outro.

- [x] Gerar os dois mapas, com as construções da Overture e o chão da ESA WorldCover.
- [x] Mar e praia, a partir da linha da costa do OpenStreetMap.
- [x] Escrever comidas, lanchonetes e curiosidades, com cada fonte lida.
- [x] Trocar as falas, que ainda eram as de Campina Grande, pelo que se diz em João Pessoa.
- [x] **Precisa de uma pessoa:** revisar todos os textos.
- [x] Medir os dois mapas num celular de verdade, nas três câmeras. No Galaxy A54, os dois ficam em 60 quadros por segundo, também na parte com mais prédios altos, e abrem em 3 a 4 s.

### Sessão JP2: Telhados, terrenos e ruas

**Objetivo:** o mesmo que a sessão M2 fez em Campina Grande.

- [x] Escolher uma foto do CBERS-4A sem nuvem para cada mapa. Das 52 que tocam a área: 19/10/2024 para a Orla e 03/03/2022 para o Centro, com as nuvens marcadas em `fotoNuvens`.
- [x] Conferir em `ferramentas/cbers.mjs` os limites de cor e a direção da sombra, medidos na foto de Campina Grande. O gerador agora iguala as cores pelo asfalto e calcula a sombra pela data, e a areia fica de fora.
- [x] Tirar da foto os telhados, o chão dos terrenos e os quintais com planta, e pôr `fotoEncaixe`.
- [x] Olhar na foto cada construção que só ela mostra, e pôr as erradas e as duvidosas em `fotoErros`. Ficaram 12 no Centro e 48 na Orla.
- [x] Conferir a altura dos prédios. A sombra na foto mede as torres que o mapa traz baixas ou sem altura: 7 no Centro e 99 na Orla, todas olhadas uma a uma. O prédio de 161 m é o Tour Geneve, no Altiplano, longe da praia.
- [x] Conferir mãos, semáforos e conversões do Centro com as placas que o Mapillary reconhece. Seis nós de semáforo e uma mão de rua corrigidos no OpenStreetMap (edição 193828643).
- [ ] Fazer o mesmo na Orla, que quase não tem placa em foto recente, e nos quatro cruzamentos do Centro que ficaram em dúvida. Estão em [fotos-joao-pessoa.md](fotos-joao-pessoa.md).
- [ ] **Pronto quando:** alguém de João Pessoa dirigiu em volta da Lagoa e pela beira-mar e confirmou os sentidos das ruas.

### Sessão JP3: João Pessoa pelas fotos de rua

**Objetivo:** o mesmo que a sessão M3. As fotos servem para olhar e anotar, e não entram no jogo.

- [x] Ver o que o Mapillary e o Panoramax têm na volta da Lagoa, no centro histórico, na Avenida Epitácio Pessoa e na beira-mar.
- [x] Anotar em `docs/fotos-joao-pessoa.md` palmeiras, árvores, canteiros, muros, andares e cores, com o link de cada foto.
- [x] Calçadão, ciclovia, quiosques e coqueiros da praia. Hoje o jogo inventa na areia árvores que podem não existir lá, como ipê.
- [x] Casario colorido do centro histórico, a começar pela Praça Antenor Navarro.
- [ ] **Precisa de uma pessoa:** conferir as anotações e enviar ao OpenStreetMap pela própria conta.
- [ ] **Pronto quando:** cinco pontos de cada mapa, comparados lado a lado com a foto, são reconhecidos por alguém de João Pessoa.

### Sessão JP4: Visual: marcos de João Pessoa

**Objetivo:** o mesmo que a sessão V3: quem mora na cidade reconhece os marcos na hora. Só a partir de fotos de vários lados e da planta.

- [x] **Decidir primeiro:** a lista de marcos, com quem mantém o projeto. É a lista abaixo.
- [x] **Orla:** Hotel Tambaú, em anel; Busto de Tamandaré; Feirinha de Tambaú; letreiro João Pessoa.
- [x] **Centro:** Igreja de São Francisco, Theatro Santa Roza, Hotel Globo, Casa da Pólvora, Pavilhão do Chá e o chafariz da Lagoa.
- [x] Uma curiosidade para cada marco que tenha fonte confiável.
- [ ] **Pronto quando:** cada marco, comparado lado a lado com a foto, é reconhecido por alguém de João Pessoa.

---

## Fase C: a cidade cresce

### Sessão 9: Ladeiras

**Objetivo:** o relevo real de cada cidade.

- [ ] **Decidir primeiro:** a fonte de altitude, conferindo licença, precisão e tamanho.
- [ ] Incluir a altitude em `mapa.json` pelo gerador.
- [ ] Ajustar chão, ruas, prédios, água, trânsito, câmera e sombras. Hoje tudo supõe altura zero, e o chão é pintado em camadas sem disputar profundidade: **esta é a sessão mais arriscada**. Se ficar grande, divida em "terreno e ruas" e "o resto".
- [ ] Levantar as pontes e os viadutos que o OpenStreetMap marca (`bridge`, `layer`), a começar pelo Viaduto Elpídio de Almeida, com trânsito em cima e embaixo. Hoje são ruas no chão.
- [ ] Fazer a subida pesar um pouco nos veículos, sem nunca parar o jogador.
- [ ] **Pronto quando:** as ladeiras aparecem, nada flutua nem afunda, o Açude Velho continua plano e o desempenho segue na meta.

### Sessão 10: Marcos do Centro

**Objetivo:** reconhecer o Parque do Povo e a Catedral, que já estão na área do jogo, mas sem marco.

- [x] **Decidir primeiro:** uma área maior ou áreas separadas. Ficou a área maior, montada em quadras (sessão M1).
- [ ] Pôr a torre e os cabos do Viaduto Elpídio de Almeida, que é estaiado, depois da pista elevada da sessão 9.
- [ ] Fazer a Catedral a partir de fotos de referência. O Parque do Povo já tem a Pirâmide (sessão V3).
- [ ] **Pronto quando:** cada marco, comparado lado a lado com a foto, é reconhecido por alguém de Campina Grande.

---

## Depois

Ideias sem compromisso. Só entram numa sessão depois de conversadas.

- Dia e noite
- São João em junho
- Outros trabalhos, como carteiro ou feirante

## Registro

Uma ou duas linhas por sessão feita: data, o que mudou em relação ao plano e o que a próxima precisa saber.

- **Sessões JP2 e JP3, em andamento, 2026-12-26:** o mapa do Centro foi gerado de novo, com 69 semáforos em vez de 63 e a Rua Dom Carlos Gouveia Coelho em mão dupla a oeste. O Overpass levou alguns minutos para receber a edição: antes de gerar, confira `semaforo` em `sinais`. O iD esconde parte dos semáforos do Mapillary quando a tela mostra uma área grande: aproxime para conferir. Falta a Orla e um morador.
- **Sessão JP3, em andamento, 2026-12-26:** orla e Praça Antenor Navarro prontas, a partir de fotos do Wikimedia Commons. `terreno.naPraia` diz o que é areia de praia: nela a árvore sem espécie vira coqueiro, a construção pequena vira quiosque e o caminho de bloco vira calçadão listrado. Toda ciclovia, em qualquer cidade, passou a ser vermelha; a do Açude Velho foi confirmada por quem mantém o projeto, com foto. O tracejado amarelo fica só em cidade com mar, porque só apareceu nas fotos da orla. Na volta do Açude Velho, a ciclovia passava no meio da grama, e quem mantém o projeto avisou que não é assim: `pisoDaBeira`, em `src/terreno.js`, cobre de piso o vão entre ela, o calçadão e a água. O casario é um marco; `solido` agora também aceita contornos. Além do plano: a mata que o satélite vê dentro de parque e bosque ganhou árvores, com um modelo leve, o que muda também Campina Grande. Triângulos por quadro no computador: pior caso de 427 mil, contra 462 mil antes. No Galaxy A54, 60 quadros por segundo nas três câmeras em cinco lugares (Açude Velho, Praça Antenor Navarro, as duas matas e a praia), com até 474 mil triângulos, e uma corrida na Orla e uma entrega no Centro completas por toque simulado; com o piso novo, a beira do açude continua em 60. Falta abrir as fotos do Mapillary e do Panoramax e ter a conferência de quem mora lá.
- **Sessão JP4, em andamento, 2026-12-26:** os quatro marcos da Orla e os seis do Centro estão prontos; falta o reconhecimento por quem mora lá. A planta do Hotel Tambaú e das duas lojas da Feirinha vem do OpenStreetMap, e as alturas e cores, das fotos anotadas em [fotos-joao-pessoa.md](fotos-joao-pessoa.md). As alturas são estimadas pelas pessoas que aparecem nas fotos. O nome do hotel não aparecia, porque o centro dele fica a 97 m da rua: o marco ganhou o campo opcional `perto`. As estátuas de cangaceiros da Feirinha ficaram de fora, porque seguram espingardas. No Galaxy A54, em frente ao hotel e perto do Busto, o jogo fica em 60 quadros por segundo nas três câmeras; o pior quadro isolado levou 37,5 ms, e a Orla abre em cerca de 4 s. No Centro, seis casas que a Overture traz em cima da igreja, do adro e da Casa da Pólvora saíram por `substitui`. A rua mais próxima do chafariz fica a 166 m, porque a volta da Lagoa não tem carro; o nome dele aparece da rua, com `perto` de 190 m. No Galaxy A54, perto da igreja, do teatro, do Hotel Globo e da Casa da Pólvora, o jogo fica em 60 quadros por segundo nas três câmeras, com até 522 mil triângulos; o pior quadro isolado levou 37,1 ms, e o Centro abre em 4,1 a 4,5 s. Uma entrega foi até o fim por toque simulado. O Pavilhão do Chá e o chafariz não foram medidos.
- **Sessão JP2, em andamento, 2026-12-26:** o que sai da foto está pronto; faltam as mãos, os semáforos e a conferência de quem mora lá. `alturaPelaSombra`, em `ferramentas/cbers.mjs`, mede torres: contra o que o OpenStreetMap informa, nenhuma de 600 casas passou por torre e 1 em cada 3 torres escapou. O jogo lê isso em `foto.alturas`. Rio e riacho que o mapa traz só como linha viram água (`AGUA_CORRENTE`, no gerador), com largura suposta de 10 m e 3 m: assim o Rio Jaguaribe apareceu. Debaixo de nuvem o gerador não conclui nada. O mapa de Campina Grande foi gerado de novo e aprovado: ganhou 20 torres, depois que 19 das 39 medidas foram olhadas na foto e entraram em `fotoErros`, três trechos abertos de riacho a oeste do Açude Velho e 6 quadras de areia. As quatro casas em cima do riacho saíram, e isso mudou o sorteio de um ou dois andares das casas sem altura no mapa. Para a JP3: na foto, o vale do Jaguaribe é mata fechada, e no jogo é gramado liso. Medida no A54 na parte com mais torres dos três mapas: 60 quadros por segundo nas três câmeras, com o pior quadro em 35 ms, e o mapa abre em 3,4 a 4,7 s.
- **Sessão JP1, 2026-12-26:** pronta. João Pessoa entrou no lugar de Garanhuns, a pedido, e a Orla entrou como segundo mapa, porque fica a uns 6 km da Lagoa e o mapa vai até 3 km. `mapa.mar` guarda o mar, que segue além da borda até onde o chão é desenhado, e a praia é um `verde` do tipo `areia`, onde o veículo anda devagar. O gerador ignora ilhas. O mapa de Campina Grande, gerado de novo, saiu igual. Medida no A54: em 11 s de cada câmera, no máximo 4 quadros passaram de 24 ms, e o pior levou 35 ms. Uma entrega na Orla e uma corrida no Centro foram até o fim, na câmera da rua. Todos os textos foram aprovados por quem mantém o projeto.
- **Sessão V3, em andamento, 2026-12-26:** cinco marcos desenhados a partir de fotos do Wikimedia Commons e das plantas do OpenStreetMap; falta alguém de Campina Grande aprovar, e falta foto do letreiro. Formas novas em `src/formas.js`: `bloco` e `tubo`. `substitui` também aceita um ponto, para casa sem id. Os Pioneiros mudaram uns 7 m: a rampa do monumento estava no mapa como uma casa da Overture (inferência pelas medidas, 17 × 5 m, e pelas fotos). Alturas estimadas pelas fotos, não medidas. Fotos usadas: categorias "Museu dos Três Pandeiros", "Pioneiros da Borborema", "Teatro Municipal Severino Cabral" e "Parque do Povo (Campina Grande)", e "Estátuas de Luiz Gonzaga e Jackson do Pandeiro". Nenhuma foto entra no jogo.
- **Sessão 7, 2026-12-26:** pronta, com os 11 textos revisados por quem mantém o projeto. A regra está em `src/curiosidades.js` (`criarConversa`), sem 3D. Cinco curiosidades são de um lugar (três marcos, o Parque do Povo e o Teatro Severino Cabral), e seis valem em qualquer parte. O letreiro "Eu ❤️ CG" ficou sem curiosidade, porque nenhuma fonte foi encontrada. O texto do Açude Velho não traz a data, porque as fontes discordam (1820 e 1830). Falta testar no A54.
- **Sessão 6, 2026-12-25:** pronta. A Oferta ganhou `segundo`, e `levas(oferta)`, em `src/ofertas.js`, devolve um ou dois destinos na ordem das paradas; `pedido.vez`, em `src/main.js`, diz qual é o da vez. Além do plano: de um destino ao outro são de 80 a 520 m, porque sem limite a viagem passava de 1.300 m; quem já foi atendido fica na calçada até a próxima retirada; e a distância da Oferta passou para baixo do pagamento, para a dupla caber na tela. No computador, um piloto automático fez entrega e corrida duplas dirigindo, com 3 Estrelas em cada destino. No A54, com toque e o veículo posto perto das paradas por código, as duas pagaram certo, a 60 quadros por segundo, com 3 acima de 24 ms em 959 e pior de 35 ms. Em 320 px de largura, a Garagem e a Oferta dupla rolam um pouco.
- **Sessão 4, 2026-12-25:** pronta. Preços, cores e a regra `comprar` estão em `src/ganhos.js`; `modelo.pintar(cor)`, em `src/personagens.js`, troca só a lataria, e a faixa do capacete continua vermelha. Para a sessão 6: `PRECOS` ainda não tem `espaco`, e `comprar` já serve para ele; falta o item na tela, em `#garagem`. O `node --test` não acha o pacote `three`, então o que usa `src/personagens.js` só se confere no navegador. Testada no computador, só com teclado e com toque simulado, com dinheiro posto no progresso salvo. No A54, com toque: compra, pintura e recarga certas na moto e no carro, e uma corrida pagou R$ 19, com o carro posto perto do passageiro e do destino por código. Com a velocidade comprada, 60 quadros por segundo na câmera inclinada, 4 acima de 24 ms em 1.198 e pior de 33 ms. A entrega paga não foi feita no A54.
- **Sessão 1, 2026-12-25:** protótipo copiado e funcionando. Além do plano, o glossário mudou: Trabalho é cada serviço feito, não o tipo, e entrou o termo Garagem. O placar salvo na chave antiga não migra. O nome `criarMotoca` e "motoca" em comentários ficaram de propósito: a sessão V1 troca quando reescrever esses trechos. Ainda sem teste num celular real.
- **Sessão V1, 2026-12-25:** pronta no código, medida num Mac e num Galaxy A54 (60 quadros por segundo nos dois, antes e depois). Visual aprovado. Para as próximas: `tubo`, `casca` e `contorno`, em `src/formas.js`, fazem formas lisas; uma tinta pode ser `[cor, aspereza, metal]`; `animar(tempo, velocidade)` move pessoas e rodas; o carro já tem eixos separados, que a sessão 3 pode reaproveitar. Também foi corrigido um defeito do protótipo: pedestres sem lugar para nascer andavam no meio do açude.
- **Sessão V2, 2026-12-25:** feita antes da sessão 2, a pedido. Medida num Mac M1 e num Galaxy A54, com 60 quadros por segundo nos dois. Visual aprovado. Para as próximas: `src/fachadas.js` decide as aberturas de cada fachada, sem 3D; o que é miúdo some ao longe pela lista `somem`, em `src/mundo.js`; carro estacionado é obstáculo no terreno, e a bicicleta e o carro da sessão 3 precisam passar por ele.
- **Sessão M1, 2026-12-25:** nasceu de um teste e adiantou parte da sessão 10. O mapa de 1,2 km deu lugar ao de 3 km, com o mesmo `<id>`. Para as próximas: `src/mundo.js` monta as quadras em fatias, dentro do quadro, e uma forma nova precisa entrar por esse caminho; `mapa.casas` guarda as construções reais, e sem ele valem os Lotes inventados; a grade de colisão cobre o mapa todo e precisaria ser dividida para 10 km. Medida num Galaxy A54 por 12 s em cada câmera, perto do Açude Velho, com toques simulados.
- **Mudança de plano, 2026-12-25:** andar a pé saiu de "Fora do escopo", e o Trabalho deixou de aparecer sozinho. As sessões J1 e J2 entraram antes da 2, porque Dinheiro, Garagem e Corrida dependem desse ciclo.
- **Sessão 2, 2026-12-25:** pronta. Os valores do pagamento ficam em `TRABALHOS`, em `src/ofertas.js`, e a conta e a leitura do progresso, em `src/ganhos.js`. Do formato antigo só fica a câmera; o placar de testes recomeça do zero. Para a sessão 4: `placar.veiculos` já é salvo, mas nada no jogo lê ainda velocidade, espaço ou cor. Quem mudar o formato salvo precisa aumentar `versao` e converter a anterior, senão o Dinheiro da criança volta a zero. Sem medição no A54.
- **Sessão M3, em andamento, 2026-12-25:** o OpenStreetMap já tinha 1.237 árvores com espécie, 118 trechos de muro e grade e 15 de canal aberto, e o jogo não usava. `ferramentas/plantas-e-muros.mjs` lê isso; `canteiros`, em `src/terreno.js`, acha o canteiro pela geometria das pistas. Falta olhar o resto das fotos, ajustar as casas inventadas e a parte de uma pessoa. No A54, 60 quadros por segundo nas três câmeras, também na avenida com canteiro e junto à grade do parque, com até 20% mais triângulos que antes (883 mil no pior ponto). O servidor do Panoramax estava fora do ar.
- **Sessão J3, 2026-12-25:** pronta e medida no A54. Os números da moto e do carro estão em `src/veiculos.js`, com a colisão por círculos ao longo do veículo: `ajeitar` afasta o carro da parede quando ele vira, e `raspar` o faz deslizar ao encostar de lado, também a pé. Em 11 corridas seguidas com o tempo acelerado, o piloto automático parou uma vez, de bico num carro estacionado: indo só reto ele não sai, virando sai para os dois lados. `TRABALHOS`, em `src/ofertas.js`, liga cada trabalho ao veículo e à parada. O Passageiro embarca com o carro parado a até 9 m. Voltar ao início recarrega a página. Para a sessão 2: o placar salvo ainda usa a chave `entregas` para os dois trabalhos. O teste do jogo expõe `trampos.app` e `trampos.terreno`.
- **Mudança de plano, 2026-12-25:** o jogo ficou mais simples. A bicicleta e a compra de veículos saíram: o jogador escolhe Entregas ou Corridas no início, e a escolha define a moto ou o carro, os dois já dele. As sessões 3 e 5 viraram a J3, que vem antes da 2. Onde este registro cita a sessão 3 ou a 5, leia J3. O dinheiro fica só para as Melhorias.
- **Sessão J2, em andamento, 2026-12-25:** o código está pronto e testado com toque no A54; falta uma criança. `src/ofertas.js` guarda a regra: `criarCelular` tem a Oferta e o Trabalho, e `sortearEntrega` já escolhe a Lanchonete, o Cliente e os metros da viagem, então o pagamento da sessão 2 pode sair de `metros`. O veículo em uso está fixo em `EM_USO`, em `src/main.js`, até a sessão J3, que também precisa criar o sorteio de Corrida.
- **Sessão J1, 2026-12-25:** pronta e medida no A54. `eu` é quem o jogador controla, a pé ou de moto (`eu.pe`), e `veiculo` é onde a moto ficou. As regras estão em `src/pessoa.js`: `encostar` acha a beira livre da rua (faltou em 24 de 12.640 pontos, e ali o botão não aparece), e `voltaAoVeiculo` decide se o próximo passo é a moto ou o lugar. Lanchonete e Cliente ficam em frente a uma porta da própria rua (`lugaresDe`), ou numa barraca na calçada quando não há porta perto. A velocidade a pé e os 20 s de parada ainda não foram testados com crianças. Para a sessão 3: o piloto da moto é uma peça à parte (`moto.piloto`), que some quando ele desce.
- **Sessão M2, em andamento, 2026-12-25:** o código está pronto; falta a conferência com alguém de Campina Grande. O ponto de partida (`partida`, em `src/rotas.js`) e os lugares (`lugaresDe`, em `src/entrega.js`) são regras sem 3D, e o teste de cada cidade faz 20 entregas seguidas pelas setas do jogo. Em `src/rotas.js`, `idaEVolta` dá os nós de onde se vai e volta sem contramão, `custo` decide o caminho e `dist` são os metros, e `pistas` diz as faixas de cada rua, para a pintura e para os carros. Em `src/transito.js`, sem 3D, `criarParadas` acha onde se espera em cada cruzamento e por quê, e `andar` move um carro; dá para simular minutos de trânsito num teste. As conversões proibidas valem para os carros, mas as setas do jogador ainda não as evitam. Faixas e pontos de ônibus estão no mapa, mas ainda não aparecem no jogo. O chão aberto vem de `chaoAberto`, em `src/terreno.js`, que junta o satélite com os pátios; `criarVagas` pinta os estacionamentos. Medida num Galaxy A54 por 12 s em cada câmera, com 18 carros e partindo de um semáforo: 60 quadros por segundo nas três, com quadros isolados de até 76 ms, reduzidos depois (ver a lista da sessão).
