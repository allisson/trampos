# Adicionar uma cidade

Uma cidade são três arquivos JSON em `cidades/<id>/`. Nenhum código. O `<id>` usa letras minúsculas sem acento e hífen, como `ouro-preto`.

1. Crie `cidades/<id>/cidade.json`. Copie o de `campina-grande` e troque tudo:
   - `centro`: latitude e longitude do meio da área (no OpenStreetMap, botão direito → "Mostrar endereço").
   - `raio`: metros do centro até a borda, de 300 a 1500. Comece com 600.
   - `construcoes` (opcional): `"overture"` acrescenta as construções reais da Overture Maps. Sem isso, o jogo inventa casas onde faltam. Vale a pena quando a cidade tem poucos prédios no OpenStreetMap.
   - `cobertura` (opcional): `"worldcover"` acrescenta o chão visto por satélite da ESA WorldCover: mato, mata e terra nos terrenos vazios.
   - `foto` (opcional): o código de uma imagem CBERS-4A/WPM do INPE, como `"CBERS_4A_WPM_20250418_193_122_L2"`, para tirar dela o tipo de cada telhado, o chão dos terrenos, os lugares com planta e as construções grandes que faltam nos mapas. O gerador ajusta as cores pelo asfalto das ruas e calcula a direção da sombra pela data. Confira o resultado na foto, porque os limites de cor foram medidos em Campina Grande. Procure no [catálogo do INPE](https://data.inpe.br/bdc/stac/v1/collections/CB4A-WPM-L2-DN-1) uma data sem nuvem sobre a cidade. O servidor é lento: a primeira vez baixa perto de 100 MB, e a cópia fica na pasta temporária do computador.
   - `fotoEncaixe` (opcional): quantos metros a foto está fora do lugar, para leste e para o sul. O gerador calcula e mostra em "foto deslocada". Depois de conferir os achados, copie o valor para cá: sem ele, um prédio novo no mapa pode mudar os achados.
   - `fotoNuvens` (opcional): latitude, longitude e raio em metros de cada nuvem e de cada sombra de nuvem. Ali o gerador ignora a foto.
   - `fotoErros` (opcional): latitude e longitude de achados da foto que não são construção, e de torres medidas pela sombra que não são torres. Compare cada item de `foto.achados` e de `foto.alturas`, no `mapa.json`, com a foto. Ponha aqui um ponto de dentro dos errados e dos duvidosos, e gere o mapa de novo.
   - `inicio` (opcional): onde o veículo começa.
   - Dois lugares distantes da mesma cidade viram duas pastas, com o mesmo `nome` e outro `lugar`, como `joao-pessoa` e `joao-pessoa-orla`.
   - Mar e praia entram sozinhos, a partir da linha da costa no OpenStreetMap. Deixe o `centro` em terra.
   - `comidas`, `lanchonetes`, `falas` (de quem recebe comida), `falasDePassageiro` (de quem termina uma corrida): pelo menos 3 de cada, com o jeito da sua cidade.
2. Gere o mapa: `npm run cidade -- <id>`. O servidor do OpenStreetMap às vezes demora, e o comando tenta de novo sozinho.
3. Crie `cidades/<id>/marcos.json`. Pode começar com `[]`.
4. Acrescente o `<id>` em `cidades/indice.json`.
5. Rode `npm test` e depois `npm start` para jogar.

## Curiosidades

O passageiro conta curiosidades da cidade durante a corrida. Escreva pelo menos 3 em `cidade.json`:

```json
"curiosidades": [
  { "texto": "O apelido da cidade é Rainha da Borborema.", "fonte": "https://…" },
  { "texto": "Este museu parece três pandeiros!", "fonte": "https://…", "em": [-7.22413, -35.87888] }
]
```

- `texto`: de 20 a 100 letras, com frases curtas e palavras que uma criança de 6 anos entende.
- `fonte`: página `https` que diz exatamente aquilo. Leia a página: resumo de busca ou de inteligência artificial não vale como fonte. Se duas fontes discordam de uma data, deixe a data de fora.
- `em` (opcional): latitude e longitude do lugar. O texto aparece quando o carro passa a menos de 90 metros, então pode dizer "este museu". Precisa haver rua perto.
- Quem envia e quem revisa conferem cada fonte.

## Marcos

```json
{
  "nome": "Obelisco",
  "em": [-7.22192, -35.88918],
  "giro": 0,
  "solido": 3,
  "substitui": [123456],
  "pecas": [
    { "forma": "caixa", "tam": [2, 12, 2], "pos": [0, 6, 0], "cor": "#f0ede5" }
  ]
}
```

- Medidas em metros. `pos` é o centro da peça: x para o lado, y para cima, z para a frente. `giro` em graus.
- `tam` por forma: `caixa` [largura, altura, fundo] · `cilindro` [raio do topo, raio da base, altura] · `cone` [raio, altura] · `esfera` [raio x, raio y, raio z] · `anel` [raio, espessura].
- `bloco`: sólido de faces retas. `tam` é uma lista de contornos com o mesmo número de pontos, `[[[x, y, z], …], [[x, y, z], …]]`, ligados na ordem. Serve para telhado inclinado, parede torta e rampa.
- `tubo`: corpo liso, para estátua, braço e corrimão. `tam` é uma lista de pontos `[x, y, z, raio]`, ou `[x, y, z, raio, raio2]` para uma seção oval.
- `brilho` (opcional na peça): `[aspereza, metal]`, de 0 a 1. Vidro espelhado é perto de `[0.06, 0.95]`; bronze, `[0.42, 0.55]`.
- `textos` (opcional): `texto`, `tam` [largura, altura], `pos`, `cor` e `giro`, em graus.
- `solido`: raio em metros em que o veículo não entra.
- `substitui`: ids de prédios de `mapa.json` que o marco substitui. Casa não tem id: use um ponto `[latitude, longitude]` de dentro dela.
- Desenhe a partir de fotos de vários lados e da planta no OpenStreetMap, e compare o resultado lado a lado com a foto. Diga no pull request quais fotos usou.

## O que não entra

- Marca, logotipo ou nome de empresa real em `comidas`, `lanchonetes` e nas falas.
- Palavrão, violência, bebida alcoólica, cigarro, aposta, política ou piada com pessoas.
- Nome de pessoa particular. Homenagem em marco público pode.

Faltou rua ou prédio? Melhore a cidade no [OpenStreetMap](https://www.openstreetmap.org) e gere o mapa de novo: todo mundo ganha.
