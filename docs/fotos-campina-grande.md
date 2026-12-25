# Fotos de rua de Campina Grande

O que as fotos mostram e o OpenStreetMap ainda não tem. Serve para uma pessoa conferir e enviar pela própria conta; depois, `npm run cidade -- campina-grande` leva o dado ao jogo. As fotos não entram no jogo.

## Por onde o dado entra

- **Mapillary: só pelo OpenStreetMap.** Os [termos](https://www.mapillary.com/terms) (seção 13) deixam usar as fotos para editar o OpenStreetMap. Não há permissão clara para levar o dado direto ao jogo.
- **Panoramax: pelo OpenStreetMap, por enquanto.** As 122 fotos da área estão no servidor da OpenStreetMap França. A [wiki](https://wiki.openstreetmap.org/wiki/Panoramax) diz que ele libera dados tirados das fotos em CC BY ou ODbL, o que permitiria o uso direto. Falta ler isso nas regras do próprio servidor, que estava fora do ar em 25/12/2026.

## Anotações

| Lugar | Foto | O que se vê | No OpenStreetMap | O que fazer lá |
|---|---|---|---|---|
| Rua Doutor Severino Cruz, na beira do Açude Velho | [20/06/2023](https://www.mapillary.com/app/?pKey=1285768615659212&focus=photo) | fileira de palmeiras-imperiais entre a rua e a água; carros estacionados desse lado | as palmeiras já estão, com a espécie | nada |
| Avenida Prefeito Severino Cabral, perto da Rua João Lelis | [11/06/2016](https://www.mapillary.com/app/?pKey=3836182763135365&focus=photo) | canteiro central com palmeiras e outras árvores; acostamento de pedra; placa de 50 km/h; tapume num terreno | nenhuma árvore em 3 km de avenida | marcar as árvores do canteiro (`natural=tree`), com foto mais nova: esta é de 2016 |
| Avenida Canal, perto da Escola Adventista | [20/06/2023](https://www.mapillary.com/app/?pKey=811286900224539&focus=photo) | árvores grandes e fechadas do lado do canal; muros pintados e portão de garagem do outro lado | o Canal do Prado está, com 5 m de largura; quase nenhuma árvore | marcar as árvores ao longo do canal e os muros (`barrier=wall`) |
| Avenida Professor Almeida Barreto, a oeste do açude | [19/06/2023](https://www.mapillary.com/app/?pKey=1048604609455901&focus=photo) | comércio colado na calçada, de um e dois andares, e galpão de telhado em duas águas; sem canteiro; placa de 50 km/h dos dois lados | nenhuma árvore por perto, e a foto quase não mostra árvores | conferir o limite (`maxspeed=50`) e os andares (`building:levels`) |
| Rua Miguel Couto, esquina com a Rua Doutor João Moura | [20/06/2023](https://www.mapillary.com/app/?pKey=3519700804952860&focus=photo) | semáforo na esquina; torre de vidro perto do açude | nenhum sinal a menos de 100 m | marcar o semáforo (`highway=traffic_signals`): no jogo, os carros passariam a parar ali |
| Avenida Marechal Floriano Peixoto, no Centro, perto do Shopping Cirne Center | [12/06/2016](https://www.mapillary.com/app/?pKey=1466010737067365&focus=photo) | canteiro com palmeiras e outras árvores; abrigo de ônibus; prédios altos colados na calçada | dois pontos de ônibus; nenhuma árvore a 60 m | marcar as árvores do canteiro, com foto mais nova |
| Rua Paulo Frontin, no lado sul do Açude Velho | [01/07/2018](https://www.mapillary.com/app/?pKey=305720294348040&focus=photo) | calçadão largo com muitas árvores fechadas e palmeiras; grade azul e muro do outro lado | 4 árvores a 60 m | marcar as árvores do calçadão e a grade (`barrier=fence`) |

Uma foto por trecho. Falta percorrer cada avenida inteira e olhar o lado leste do açude.
