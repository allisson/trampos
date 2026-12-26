# Fotos de rua de João Pessoa

O que as fotos mostram, o que já entrou no jogo e o que falta no OpenStreetMap. As fotos servem para olhar e não entram no jogo.

## Fontes

- **Wikimedia Commons: a fonte destas anotações.** Todas as fotos abaixo têm licença livre (CC0, CC BY ou CC BY-SA), e as três mais novas da Praça Antenor Navarro são de 25/12/2026.
- **Mapillary: só a cobertura foi conferida.** Há fotos em quase toda rua de Tambaú e da volta da Lagoa, mas nenhuma foi aberta. É lá que se conferem mãos, placas e semáforos. O dado passa pelo OpenStreetMap, como em [Campina Grande](fotos-campina-grande.md).
- **Panoramax:** não conferido.

## Anotações

| Lugar | Foto | O que se vê | No jogo | O que falta no OpenStreetMap |
|---|---|---|---|---|
| Praça Antenor Navarro, lado oeste | [25/12/2026](https://commons.wikimedia.org/wiki/File:Praça_Antenor_Navarro,_João_Pessoa_%28PB%29.jpg), [2010](https://commons.wikimedia.org/wiki/File:Casa_em_estilo_Art_Nuveau_-_Praça_Antenor_Navarro_-_João_Pessoa_-_Paraíba_-_Brasil_%285166987788%29.jpg) | prédio vermelho de três andares na esquina, de quina cortada e pilastras brancas; depois, sobrados rosa, creme, azul, verde, creme e rosa, de dois andares, com frontão e sacada | desenhado em `marcos.json` | os contornos (`building=yes`), os andares e as cores |
| Praça Antenor Navarro, lado leste | [25/12/2026](https://commons.wikimedia.org/wiki/File:Praça_Antenor_Navarro,_João_Pessoa_%28PB%29.jpg) | quatro prédios de três andares: cinza, rosa, creme com janelas amarelas e verde com portas creme | desenhado em `marcos.json`; a lateral do prédio verde, fora da foto, é suposição | os contornos, os andares e as cores |
| Praça Antenor Navarro, no meio | [25/12/2026](https://commons.wikimedia.org/wiki/File:Praça_Antenor_Navarro_–_João_Pessoa_%28PB%29.jpg) | palmeiras altas em duas fileiras na parte de baixo; árvores grandes e fechadas na de cima | gramado com árvores quaisquer | as palmeiras (`natural=tree`, `leaf_type=palm`), uma a uma |
| Beira-mar de Tambaú | [2019](https://commons.wikimedia.org/wiki/File:Orla_da_praia_de_Tambaú,_João_Pessoa_%28PB%29.jpg), [05/03/2023](https://commons.wikimedia.org/wiki/File:Calçadão_da_praia_de_Tambaú,_João_Pessoa_%28PB%29.jpg) | da rua para o mar: carros parados, ciclovia vermelha com tracejado amarelo, calçadão listrado de cinza claro e escuro, areia com vegetação baixa | ciclovia e calçadão desenhados assim; faltam os carros parados e a vegetação baixa | a largura do calçadão (o jogo usa 5 m, estimados pela foto) |
| Quiosques de Tambaú | [2019](https://commons.wikimedia.org/wiki/File:Praia_de_Tambaú,_João_Pessoa_%28PB%29.jpg) | módulos de telhado em quatro águas, abertos dos lados, com mesas na frente | toda construção com menos de 260 m² na areia vira quiosque; faltam as mesas | nada |
| Árvores da praia | as mesmas | quase só coqueiros, muitos inclinados; poucas árvores de copa | 93 de cada 100 viram coqueiro | 517 árvores estão como `leaf_type=needleleaved` (folha de agulha); o certo para coqueiro é `leaf_type=palm`. Há ao menos uma árvore de folha fina na foto: conferir antes de trocar todas |
| Avenida Epitácio Pessoa, Miramar | [02/03/2023](https://commons.wikimedia.org/wiki/File:Avenida_Presidente_Epitácio_Pessoa,_Miramar,_João_Pessoa_%28PB%29.jpg), [11/03/2023](https://commons.wikimedia.org/wiki/File:Avenida_Presidente_Epitácio_Pessoa_-_Miramar,_João_Pessoa_%28PB%29.jpg) | canteiro central estreito, de pedra e sem árvore, com postes de luz no meio; árvores grandes nas calçadas | o canteiro é de grama e pode ter árvore; as calçadas quase não têm | as árvores das calçadas: nenhuma a menos de 15 m da avenida, no mapa da Orla |
| Avenida Epitácio Pessoa, perto de -7.1196, -34.8295 | [11/03/2023](https://commons.wikimedia.org/wiki/File:Avenida_Presidente_Epitácio_Pessoa_-_João_Pessoa_%28PB%29.jpg) | semáforo com faixa de pedestre | há semáforo a 27 m desse ponto | nada |
| Lagoa do Parque Solon de Lucena | [2019](https://commons.wikimedia.org/wiki/File:Parque_da_Lagoa_Sólon_de_Lucena,_João_Pessoa_%28PB%29.jpg), [outra, sem data clara](https://commons.wikimedia.org/wiki/File:Palmeiras_do_Parque_Solon_de_Lucena_-_panoramio.jpg) | palmeiras altas na beira, algumas em grupo, e ipês amarelos perto da rua | parecido, por sorteio | a espécie das 378 árvores em volta: nenhuma tem |

São amostras. A posição de cada árvore não dá para tirar de uma foto só.
