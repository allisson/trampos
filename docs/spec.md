# Especificação do Trampos

O que o jogo é e quais regras ele segue. A ordem de construção está em [roadmap.md](roadmap.md).

Quando uma decisão mudar, altere este arquivo no mesmo commit do código. Os números marcados com 🎚️ são pontos de partida: ajuste depois de ver crianças jogando.

## 1. Visão

Trampos é um jogo 3D de navegador em que um adulto trabalha com o próprio veículo em cidades reais do Brasil. O jogador escolhe entre fazer entregas de comida, de moto, e fazer corridas com passageiros, de carro. Os trabalhos chegam pelo celular, e o dinheiro ganho melhora os veículos.

- **Público:** crianças de 6 a 10 anos.
- **Aparelhos:** computador, tablet e celular, com teclado ou toque.
- **Preço:** gratuito. Sem anúncio, cadastro, chat ou coleta de dados.
- **Endereço previsto:** `trampos.allisson.dev`.
- **Primeira cidade:** Campina Grande (PB), num quadrado de 3 km com o Açude Velho e o Centro. A segunda é João Pessoa (PB), em dois mapas: o Centro e a Orla. As outras chegam por pull request.

### Princípios

1. **Ninguém perde.** Não há derrota, multa, dívida, conserto ou combustível. Errar custa, no máximo, uma gorjeta menor.
2. **Nada impróprio.** Sem violência, roubo, palavrão, bebida alcoólica, cigarro ou aposta. O jogador só dirige os próprios veículos.
3. **A cidade é reconhecível.** Ruas, construções, água, praças e árvores vêm de mapas reais, e os marcos são feitos à mão.
4. **Pouco texto.** Ícone, seta e cor explicam antes da frase.
5. **Sem marcas reais.** Lojas, lanchonetes e aplicativos não usam nome, logotipo nem desenho de empresa que existe. Os aplicativos do Celular se chamam só Entregas e Corridas.

## 2. Termos

| Termo | Significado |
|---|---|
| **Trabalho** | Serviço feito com um Veículo: Entrega ou Corrida |
| **Entrega** | Levar um Pedido, de moto |
| **Corrida** | Levar um Passageiro de carro até o destino. Não é disputa de velocidade |
| **Celular** | Onde o jogador recebe e aceita Ofertas, no aplicativo Entregas ou no Corridas |
| **Oferta** | Trabalho que o Celular mostra e o jogador ainda não aceitou |
| **Pedido** | Comida que sai de uma Lanchonete e vai até um Cliente |
| **Estrela** | Nota do Trabalho, de 1 a 3. Define a Gorjeta |
| **Gorjeta** | Dinheiro a mais que vem das Estrelas |
| **Melhoria** | Mudança comprada para um Veículo: velocidade, espaço ou cor |
| **Garagem** | Tela para melhorar o Veículo em uso |
| **Marco** | Lugar conhecido da Cidade, representado para ser reconhecido |
| **Lote inventado** | Casa ou loja fictícia onde o mapa real não tem prédio |

O glossário completo, com os termos a evitar, fica em [GLOSSARY.md](../GLOSSARY.md).

## 3. Regras do jogo

### 3.1 Ciclo

1. O jogador escolhe o tipo de Trabalho, Entregas ou Corridas, e a cidade.
2. O Celular toca com uma Oferta desse tipo, e ele aceita ou vê outra (3.11).
3. Setas no chão e o minimapa mostram o caminho até a retirada.
4. **Na Entrega,** ele para, desce, vai a pé até a Lanchonete, pega o Pedido e volta ao Veículo. **Na Corrida,** ele para a até 9 m do Passageiro 🎚️, que embarca sozinho.
5. As setas levam ao destino.
6. **Na Entrega,** ele desce de novo e leva o Pedido a pé até o Cliente. **Na Corrida,** o Passageiro desce sozinho.
7. Ele recebe o pagamento e a Gorjeta, e o Celular toca com a próxima Oferta.

Descer e subir usam um botão. Pegar e entregar acontecem ao chegar perto, sem apertar nada.

O destino sorteado fica a uma distância de 180 a 520 m pelas ruas 🎚️, respeitando a mão delas. Se não houver nenhum nessa faixa, vale o mais próximo dela.

### 3.2 Veículos

| Trabalho | Veículo | Velocidade máxima na rua 🎚️ |
|---|---|---|
| Entrega | Moto | 15 m/s |
| Corrida | Carro | 17 m/s |

- O Trabalho escolhido na tela de início define o Veículo. Não há outra combinação.
- A moto e o carro são do jogador desde o início. Nenhum Veículo é comprado.
- Para trocar, um botão no Celular volta à tela de início. Isso cancela, sem custo, o Trabalho em andamento, e o progresso salvo continua.
- Fora da rua todos andam mais devagar. Prédio e água barram a passagem, ponte não.
- Acelerando contra uma parede ainda dá para virar e sair.
- Bater em carro só freia, com buzina e aviso. Pedestres dão um passo para o lado e nunca se machucam.

### 3.3 Dinheiro

| Ganho 🎚️ | Fixo | Por 100 m completos |
|---|---|---|
| Entrega | R$ 5 | R$ 1 |
| Corrida | R$ 8 | R$ 2 |

- **Gorjeta:** R$ 1 por Estrela 🎚️.
- **Distância paga:** a do caminho pelas ruas, na mão certa, entre a retirada e o destino.
- **Valores:** sempre reais inteiros.
- Só diminui quando o jogador compra algo e nunca fica negativo.
- Nunca se compra com dinheiro real.

Exemplo: uma Entrega de 350 m com 3 Estrelas paga 5 + 3 + 3 = **R$ 11**.

### 3.4 Estrelas

O tempo ideal é `parada + distância ÷ 6,5 m/s` 🎚️, igual para todos os Veículos. A parada é de 8 s na Corrida e de 20 s na Entrega 🎚️, que inclui subir no Veículo, descer e andar até o Cliente.

| Tempo gasto | Estrelas |
|---|---|
| até 1,3 × o ideal | 3 |
| até 2,2 × o ideal | 2 |
| acima disso | 1 |

O tempo não aparece na tela, para não pressionar. Ele para enquanto o jogo está pausado.

### 3.5 Garagem

- Abre pelo botão 🔧 ou pela tecla M enquanto não há Pedido ou Passageiro a bordo. Com algo a bordo, o botão fica desligado e explica: "Termine o trabalho primeiro".
- Com a Garagem aberta, o jogo pausa.
- Melhora só o Veículo em uso. Cada um guarda as próprias Melhorias.
- Se o dinheiro não dá, o item mostra quanto falta.

| Melhoria 🎚️ | Moto | Carro | Efeito |
|---|---|---|---|
| Velocidade | R$ 60 | R$ 120 | +20% na velocidade máxima |
| Espaço | R$ 60 | R$ 120 | Dois Pedidos ou dois Passageiros |
| Cor | R$ 10 | R$ 10 | Uma cor da paleta |

Velocidade e Espaço têm um nível só, por Veículo. Quem compra Espaço com uma Oferta tocando recebe outra, já com dois.

Cor pode ser comprada quantas vezes quiser. São oito: vermelho, laranja, verde, azul, roxo, rosa, branco e preto. Tocar numa cor só escolhe; quem cobra é o botão Pintar, para ninguém gastar sem querer. A cor que o Veículo já tem não é cobrada.

### 3.6 Espaço para dois

- Uma parada para buscar e duas para deixar. Vale para Entrega e Corrida.
- Com a Melhoria, toda Oferta é dupla: dois Pedidos da mesma Lanchonete, para dois Clientes, ou dois Passageiros no mesmo ponto. Sem ela, continua um só.
- O destino mais próximo da retirada vem primeiro. De um destino ao outro são de 80 a 520 m 🎚️, quando há lugar nessa faixa.
- Cada um paga pela distância entre a retirada e o próprio destino.
- Cada destino atendido conta como um Trabalho feito, com as próprias Estrelas e Gorjeta.
- O tempo ideal do segundo conta o caminho inteiro, passando pelo primeiro destino, e duas vezes a parada. Levar dois não reduz as Estrelas.
- O cartão mostra um 📍 para cada parada que falta, e o minimapa marca os destinos com 1 e 2.

### 3.7 Passageiro e curiosidades

- O Passageiro espera acenando na calçada, embarca e desce no destino. O carro só espera o embarque.
- O jogador pode descer do carro para passear, mas a Corrida só continua com ele ao volante.
- Durante a Corrida, ele conta curiosidades sobre a cidade em balões curtos, um de cada vez.
- Uma curiosidade ligada a um lugar aparece quando o carro passa perto dele. As outras preenchem os silêncios, menos perto do destino.
- Nenhuma se repete na mesma Corrida, e a Corrida seguinte começa pelas que ainda não apareceram.
- O balão fica na tela o tempo de uma criança ler: 3 segundos, mais 0,6 por palavra. Ele nunca cobre o carro nem a rua à frente; no celular em pé, ocupa o lugar do cartão do Trabalho. Com o jogador a pé, a conversa espera.
- Toda curiosidade tem uma fonte que pode ser conferida.

### 3.8 Progresso salvo

Fica só no aparelho, em `localStorage`, na chave `trampos`, e vale para todas as cidades:

```json
{
  "versao": 1,
  "dinheiro": 42,
  "trabalhos": 7,
  "estrelas": 18,
  "camera": 1,
  "veiculos": {
    "moto": { "velocidade": true, "espaco": false, "cor": "#d8322a" },
    "carro": { "velocidade": false, "espaco": false, "cor": "#d8322a" }
  }
}
```

- Salva a cada pagamento, a cada compra e a cada troca de câmera.
- Dado ausente ou inválido vira o estado inicial: R$ 0, moto e carro sem Melhorias e câmera inclinada. Do formato antigo, sem `versao`, fica só a câmera.
- Sem `localStorage`, o jogo funciona e só não guarda.

### 3.9 Trânsito

- O Veículo começa no sentido permitido, e as setas nunca mandam entrar na contramão.
- Retiradas e destinos ficam só onde dá para chegar e sair na mão certa.
- Andar na contramão ou passar no vermelho é permitido e não tira Dinheiro nem Estrela. Na contramão, depois de cerca de um segundo, uma placa na tela aponta o sentido certo.
- Rua de mão única tem setas no asfalto e placas. Linha amarela separa mãos opostas, e branca, faixas do mesmo sentido.
- Os carros do trânsito seguem a mão, a faixa e as conversões proibidas. O movimento é típico, não ao vivo: avenida cheia, rua de bairro calma.
- Cada carro anda a 70% do limite da via 🎚️, sempre abaixo da velocidade da moto. Rua sem limite no mapa usa o padrão do seu tipo.
- Semáforos, placas de pare e de preferência ficam onde o OpenStreetMap informa, e os tempos do semáforo são inventados 🎚️: 9 s de verde e 3 s de amarelo. A linha no asfalto tem a cor do sinal, para ele ser visto também do alto.
- Sem sinal, passa primeiro quem está na rotatória, depois quem vem na rua maior e, entre iguais, quem vem da direita. O jogador não é obrigado a esperar.

### 3.10 A pé

- Um botão na tela, ou a tecla E, serve para **Descer**, com o Veículo parado, e para **Subir**, perto dele. Ele só aparece quando dá para usar.
- O jogador só sobe no próprio Veículo. Nos outros, parados ou em movimento, o botão não aparece.
- A pé, ele anda pela cidade toda com os mesmos controles, a 4 m/s 🎚️. Prédio e água barram a passagem.
- Ao descer, o Veículo encosta na beira da rua, para não prender o trânsito. Ele fica onde foi deixado: ninguém leva, e ele não some.
- O minimapa mostra o Veículo, e as setas levam de volta a ele quando o próximo passo é subir.
- Os carros param para o jogador a pé. Ele nunca se machuca.
- Lanchonete e Cliente ficam em frente a uma porta da rua. Sem porta por perto, a Lanchonete é uma barraca na calçada.
- Pedido só se pega e só se entrega a pé. Se ele chegar de Veículo, um aviso curto mostra o botão Descer.
- O Pedido vai na mão enquanto ele anda, e no baú enquanto ele pilota.

### 3.11 Celular

- Todo Trabalho chega pelo Celular. Ele abre no aplicativo do Trabalho escolhido no início, **Entregas** ou **Corridas**, e só mostra esse.
- O Celular toca e mostra **uma Oferta por vez**, com o que levar, o destino, a distância e o pagamento. Há dois botões: **Aceitar** e **Ver outra**. Ver outra não custa nada e não tem limite.
- Abre por um botão na tela ou pela tecla T, só com o Veículo parado ou a pé: ninguém usa o Celular dirigindo. Aberto, ele pausa o jogo.
- Sem Trabalho aceito, o jogador passeia livre, e o Celular continua avisando que há Oferta.
- Com um Trabalho em andamento, ele mostra o que falta fazer e não oferece outro.
- É um desenho do jogo: não acessa a internet, o telefone de verdade nem a localização da criança.

## 4. Cidades

Uma cidade é uma pasta só com dados, **nunca código**: assim, o que chega por pull request não executa nada no navegador das crianças.

| Arquivo | Conteúdo | Origem |
|---|---|---|
| `cidade.json` | nome, UF, centro, raio, comidas, lanchonetes, falas de clientes e de passageiros, curiosidades | escrito à mão |
| `mapa.json` | ruas (com limite, faixas e piso, quando informados), prédios, água, canais, verde, árvores (com a espécie, quando informada), muros e grades, faixas de pedestre, lugares de comida, sinais, conversões proibidas, pontos de ônibus, pátios e, se a cidade quiser, o chão visto por satélite | gerado do OpenStreetMap |
| `marcos.json` | marcos montados com caixa, cilindro, cone, esfera, anel, bloco e tubo; `perto`, opcional, diz a quantos metros do centro o nome aparece (38, se faltar) | escrito à mão |

- A área é um quadrado com `raio` de 300 a 1500 m do centro até a borda. O jogo monta em detalhe só as quadras em volta do jogador.
- Com `"construcoes": "overture"` em `cidade.json`, o gerador acrescenta as construções da Overture Maps, que reúne contornos do OpenStreetMap, do Google e da Microsoft. Posição e contorno são reais; fachada, telhado e quase todas as alturas são inventados.
- Com `"cobertura": "worldcover"`, o gerador acrescenta o chão visto por satélite pela ESA WorldCover, em quadrados de 10 m: mato, mata e terra. É de 2021, e fica numa camada separada, porque a licença é outra (CC BY 4.0).
- Com `"foto"`, o gerador lê uma imagem do CBERS-4A, do INPE (CC BY 4.0), com 2 m por ponto em cinza e 8 m em cor. Dela saem o tipo de cada telhado (cerâmica, cinza, claro ou escuro) e o chão dos terrenos (mato, cimento ou terra), noutra camada separada. Saem também as construções que faltam nos mapas (mancha clara ou de cerâmica, em forma de retângulo e com sombra), conferidas uma a uma por uma pessoa ou agente, e os lugares com planta, onde nascem as árvores que o jogo inventa nos quintais. A foto não separa copa de grama, então essas árvores não são uma a uma as reais. A sombra na foto também dá a altura das torres que os mapas trazem baixas ou sem altura. A foto não entra no jogo. Onde ela deixa dúvida, valem as outras fontes ou o sorteio; o que o OpenStreetMap informa sobre um telhado vale mais que ela.
- Os mapas são gerados antes e publicados prontos. O jogo não consulta o OpenStreetMap, a Overture, a ESA nem o INPE.
- Sem construções da Overture, o jogo cria Lotes inventados onde faltam prédios, iguais em todos os aparelhos.
- A espécie que o OpenStreetMap informa define a árvore: palmeira-imperial alta, outra palmeira, copa verde ou a cor da flor. Muros e grades impedem a passagem e abrem nos portões e onde uma rua os atravessa. Entre duas pistas de avenida em sentidos opostos há um canteiro gramado; onde o mapa não marca árvore nele, o jogo inventa algumas. Na beira de um açude ou lagoa, o chão entre a ciclovia, o calçadão e a água é todo de piso.
- Fotos de rua do Mapillary só servem para melhorar o OpenStreetMap, nunca direto no jogo. As anotações de Campina Grande estão em [fotos-campina-grande.md](fotos-campina-grande.md).
- As regras e os controles são os mesmos em todas as cidades.
- O crédito ao OpenStreetMap, e à Overture, ao Google, à Microsoft, à ESA WorldCover e ao INPE quando usados, aparece na tela. Os mapas seguem a licença ODbL 1.0, menos as camadas de satélite.

Formato de uma curiosidade, com texto de 20 a 100 letras, em que `em` (latitude e longitude) é opcional:

```json
{ "texto": "…", "fonte": "https://…", "em": [-7.2240, -35.8789] }
```

## 5. Visual e som

- 3D com cores quentes, céu com nuvens, sombras, água animada e trânsito. A referência é o clima e o nível de detalhe do Gêteá, sem copiar código, arte, vozes ou nome.
- Tudo é gerado por código: nenhuma imagem ou modelo 3D para baixar.
- Carros e pessoas distantes usam modelos mais simples. Em tela de toque, a troca acontece mais perto.
- Três câmeras, trocadas por um botão ou pela tecla C, e a escolha fica salva: **inclinada**, do alto e girando com o veículo, que é a inicial; **de cima**, com o norte sempre no alto da tela; e **da rua**, atrás do veículo. Tudo que é visual precisa funcionar nas três.
- Molduras, toldos e móveis de rua somem ao longe. Árvore entre a câmera e o veículo fica transparente.
- Há carros estacionados em ruas de mão única. Eles são obstáculos, mas nunca trancam uma rua.
- Personagens adultos. Quem usa moto está sempre de capacete, e o jogador continua com ele a pé.
- Som sintetizado e discreto, com botão para desligar.

## 6. Requisitos técnicos

- Site estático, sem servidor, etapa de build ou dependência para instalar. O Three.js fica em `vendor/`.
- JavaScript em módulos, com nomes em português. Navegador com WebGL 2.
- Regras (dinheiro, rotas, terreno, estrelas) em módulos sem 3D, testados com `node --test`.
- Texto vindo de cidade entra na tela com `textContent`, nunca como HTML.
- Nenhuma chamada a serviço externo durante o jogo.
- Botões com nome acessível, foco visível e área de toque de pelo menos 44 px.

**Desempenho.** Meta: 60 quadros por segundo no computador e 30 em celular intermediário. Com o mapa de 3 km, um Mac M1 e um Galaxy A54 ficam em 60. No A54, o jogo abre em cerca de 4 s, e há quadros isolados de até 65 ms, de causa ainda não investigada. **Falta testar num celular mais fraco e numa partida longa.**

## 7. Situação

| Parte | Situação |
|---|---|
| Campina Grande, 3 km, com sete marcos | pronta |
| João Pessoa, Centro e Orla, 3 km cada | mapas, textos, orla e casario da Praça Antenor Navarro prontos; faltam os outros marcos e a revisão dos textos |
| Três câmeras | prontas |
| Mão das ruas | pronta, falta alguém da cidade conferir os sentidos |
| Semáforos, movimento por rua e mapa mais fiel | pronto, falta conferir com alguém da cidade; fotos de rua na sessão M3 |
| Gerador de cidade e testes das cidades | prontos |
| Entrega de moto, estrelas, setas, minimapa, som e toque | prontos |
| Andar a pé, descer para pegar e entregar | pronto |
| Celular, com os aplicativos Entregas e Corridas, e tela de início com os dois trabalhos | pronto, falta testar com criança |
| Escolha entre Entregas e Corridas, carro dirigível, Corrida e Passageiro | pronto, falta testar com criança |
| Dinheiro e progresso salvo | pronto |
| Garagem, com velocidade, espaço e cor | pronta, falta testar com criança |
| Espaço para dois | pronto, falta testar com criança |
| Curiosidades | prontas, falta testar com criança |
| Visual de veículos, pessoas e luz | pronto |
| Visual de ruas, casas e árvores | pronto |
| Visual dos marcos | seis aprovados; falta refazer o letreiro, por falta de foto |
| Ladeiras | a fazer: hoje a cidade é plana |
| Publicação | a fazer |

## 8. Fora do escopo

Multijogador, bicicleta, comprar veículo, entrar em prédio, usar veículo dos outros, polícia, clima, dia e noite, conta de usuário, ranking, compra com dinheiro real e cidade inteira num mapa só.

## 9. Em aberto

- **Nome:** conferir se há marca registrada que conflite com "Trampos", como a do site de vagas trampos.co.
- **Relevo:** escolher uma fonte de altitude com licença compatível (sessão 9).
- **Fidelidade:** alguém de Campina Grande precisa conferir o Museu dos Três Pandeiros, a Farra de Bodega e o letreiro. O protótipo os aproximou sem foto de referência, e a sessão V3 os refaz a partir de fotos.
