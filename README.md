# Trampos 🛵

Jogo 3D de navegador, para crianças, sobre trabalhar com o próprio veículo em cidades reais do Brasil. Você escolhe entre entregar comida de moto e levar passageiros de carro, junta dinheiro e melhora o seu veículo.

Sem violência, sem palavrão, sem anúncio, sem cadastro e sem coleta de dados. Ninguém perde.

A primeira cidade é **Campina Grande (PB)**: 3 km × 3 km, com o Açude Velho e o Centro. A segunda é **João Pessoa (PB)**, em dois mapas do mesmo tamanho: o Centro, com a Lagoa, e a Orla, de Tambaú a Cabo Branco.

## Situação

Em construção. Já dá para fazer entregas de moto e corridas de carro pelo Açude Velho e pelo Centro e ganhar estrelas e dinheiro. O dinheiro compra velocidade, espaço para levar dois de uma vez e cor nova na garagem. O resto vem na ordem do [roteiro](docs/roadmap.md).

## Como jogar

```sh
npm start
```

Abra <http://localhost:8000>. Não há nada para instalar além do Node.js 22 ou mais novo, do Python 3 e de um navegador com WebGL 2.

Escolha o trabalho e a cidade, atenda o celular e aceite uma oferta. Siga as setas no chão.

- **Entregas, de moto:** as setas levam até a comida e depois até o cliente. Perto dali, pare, desça da moto e vá a pé pegar ou entregar.
- **Corridas, de carro:** as setas levam até o passageiro e depois até o destino dele. Pare perto, e ele entra e sai sozinho.

Para mudar de trabalho, abra o celular do jogo e toque em "Trocar de trabalho".

| | Teclado | Toque |
|---|---|---|
| Acelerar | ↑ ou W | ▲ |
| Virar | ← → ou A D | ◀ ▶ |
| Frear e dar ré | ↓, S ou espaço | ✋ |
| Descer e subir, com o veículo parado | E | Botão Descer ou Subir |
| Abrir o celular, com o veículo parado ou a pé | T | Botão Atender ou 📱 |
| Abrir a garagem, sem pedido nem passageiro a bordo | M | 🔧 |
| Trocar a câmera | C | 🎥 |
| Girar ou travar a vista do alto | G | |

O placar, as melhorias e a câmera escolhida ficam guardados só no aparelho.

## Documentação

- [Especificação](docs/spec.md): o que o jogo é e quais são as regras
- [Roteiro](docs/roadmap.md): o que já foi feito e o que vem a seguir
- [AGENTS.md](AGENTS.md): instruções para agentes de código

## Sua cidade no jogo

Cada cidade é uma pasta só com dados, enviada por pull request, com o mapa gerado a partir do OpenStreetMap e, se a cidade quiser, das construções da Overture Maps. O passo a passo está em [CONTRIBUINDO.md](CONTRIBUINDO.md).

## Licença

Código sob licença [MIT](LICENSE). Os mapas das cidades são derivados dos dados dos [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright) e, em Campina Grande e João Pessoa, também da [Overture Maps Foundation](https://overturemaps.org), que inclui contornos do Google e da Microsoft, sob licença [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). A camada `chao` do mapa vem da [ESA WorldCover](https://esa-worldcover.org) 2021 (© ESA WorldCover project, contém dados Copernicus Sentinel modificados), sob licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); as classes do satélite foram agrupadas. A camada `foto` (tipo de telhado e de chão, lugares com planta e construções que faltam nos mapas) foi tirada de uma imagem do satélite CBERS-4A, do [INPE](https://data.inpe.br/big/), também sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O [Three.js](https://threejs.org), em `vendor/`, também usa a licença MIT.
