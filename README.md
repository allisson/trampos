# Trampos 🛵

Jogo 3D de navegador, para crianças, sobre trabalhar com o próprio veículo em cidades reais do Brasil. Você começa com uma bicicleta, entrega comida, junta dinheiro e compra uma moto e depois um carro, que libera as corridas com passageiros.

Sem violência, sem palavrão, sem anúncio, sem cadastro e sem coleta de dados. Ninguém perde.

A primeira cidade é **Campina Grande (PB)**, em volta do Açude Velho.

## Situação

Em construção. Já dá para fazer entregas de moto em volta do Açude Velho e ganhar estrelas. Dinheiro, bicicleta, garagem e corridas de carro ainda vão chegar, na ordem do [roteiro](docs/roadmap.md).

## Como jogar

```sh
npm start
```

Abra <http://localhost:8000>. Não há nada para instalar além do Node.js 22 ou mais novo, do Python 3 e de um navegador com WebGL 2.

Escolha a cidade e siga as setas no chão: elas levam até a comida e depois até o cliente. Basta chegar perto para pegar ou entregar.

| | Teclado | Toque |
|---|---|---|
| Acelerar | ↑ ou W | ▲ |
| Virar | ← → ou A D | ◀ ▶ |
| Frear e dar ré | ↓, S ou espaço | ✋ |

O placar fica guardado só no aparelho.

## Documentação

- [Especificação](docs/spec.md): o que o jogo é e quais são as regras
- [Roteiro](docs/roadmap.md): o que já foi feito e o que vem a seguir
- [AGENTS.md](AGENTS.md): instruções para agentes de código

## Sua cidade no jogo

Cada cidade é uma pasta só com dados, enviada por pull request, com o mapa gerado a partir do OpenStreetMap. O passo a passo está em [CONTRIBUINDO.md](CONTRIBUINDO.md).

## Licença

Código sob licença [MIT](LICENSE). Os mapas das cidades são derivados dos dados dos [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), sob licença [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). O [Three.js](https://threejs.org), em `vendor/`, também usa a licença MIT.
