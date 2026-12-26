// Confere cada cidade enviada por pull request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { criarMalha, deCarro, idaEVolta, noMaisPerto, caminhosDe, caminhosAte, partida, projecao, rumoCerto, trajeto } from '../src/rotas.js';
import { criarTransito } from '../src/transito.js';
import { caminhoLivre, encostar, desembarque, chegou, parouPerto, podeSubir } from '../src/pessoa.js';
import { escolherLugar, lugaresDe, sorteio } from '../src/entrega.js';
import { criarTerreno, casasDoMapa, semMarco, preencherLotes, livre, SOLIDO, RUA, AGUA } from '../src/terreno.js';
import { VEICULOS, cabe } from '../src/veiculos.js';
import { PERTO } from '../src/curiosidades.js';
import { FORMAS } from '../src/formas.js';

const raiz = new URL('../cidades/', import.meta.url);
const ler = async f => JSON.parse(await readFile(new URL(f, raiz)));
const indice = await ler('indice.json');

test('toda pasta de cidade está no índice', async () => {
  const pastas = (await readdir(raiz, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual([...indice].sort(), pastas.sort());
});

for (const id of indice) test(`cidade ${id}`, async () => {
  assert.match(id, /^[a-z0-9-]+$/);
  const arquivos = await readdir(new URL(`${id}/`, raiz));
  assert.deepEqual(arquivos.filter(a => !a.endsWith('.json')), [], 'uma cidade só tem dados, nunca código');
  const [c, mapa, marcos] = await Promise.all(['cidade', 'mapa', 'marcos'].map(a => ler(`${id}/${a}.json`)));
  for (const k of ['nome', 'uf', 'lugar']) assert.ok(typeof c[k] === 'string' && c[k], k);
  assert.ok(c.raio >= 300 && c.raio <= 1500, 'raio entre 300 e 1500 metros');
  assert.ok(c.comidas.length >= 3 && c.lanchonetes.length >= 3 && c.falas.length >= 3 && c.falasDePassageiro.length >= 3);
  assert.match(mapa.fonte, /OpenStreetMap/);
  const malha = criarMalha(mapa.ruas), circula = idaEVolta(malha);
  assert.ok(malha.length > 100, 'ruas demais desconectadas ou de menos');
  assert.ok(circula.size > malha.length * 0.6, 'mão única deixa boa parte da cidade sem ida e volta');
  const nos = [...circula], passo = Math.ceil(nos.length / 12);
  for (let i = 0; i < nos.length; i += passo) { // nenhum caminho entre lugares do jogo usa a contramão, e a ida medida é a mesma que se percorre
    const a = nos[i], b = nos[(i * 7 + 13) % nos.length], ida = caminhosDe(malha, a), ate = caminhosAte(malha, b);
    assert.ok(nos.every(n => ida.custo[n] === ida.dist[n] && ate.custo[n] === ate.dist[n]), 'contramão');
    assert.ok(Math.abs(ida.dist[b] - ate.dist[a]) < 1e-6);
    for (let n = a; n !== b; n = ate.prox[n]) assert.ok(malha[n].viz.some(v => v.no === ate.prox[n] && v.livre));
  }
  const naCidade = p => p.every(v => Math.abs(v) <= c.raio + 60); // a conversão proibida guarda pontos vizinhos, que podem passar da borda
  for (const r of mapa.ruas) assert.ok((r.v === undefined || r.v >= 5 && r.v <= 120) && (r.f === undefined || r.f >= 1 && r.f <= 10) && [undefined, 'pedra', 'bloco', 'terra'].includes(r.s), JSON.stringify(r).slice(0, 120));
  for (const p of mapa.predios) assert.ok(p.p.every(v => Math.abs(v) <= c.raio), 'prédio cortado na borda');
  for (const p of mapa.predios) for (const v of [p.cor, p.topo]) assert.ok(v === undefined || /^#[0-9a-f]{6}$/.test(v), 'cor de prédio');
  for (const { t, p } of mapa.patios ?? []) assert.ok(['vagas', 'cimento', 'terra'].includes(t) && p.length >= 6 && naCidade(p), 'pátio');
  if (mapa.chao) {
    assert.match(mapa.fonte, /ESA WorldCover/);
    const n = c.raio * 2 / mapa.chao.lado;
    assert.ok(mapa.chao.linhas.length === n && mapa.chao.linhas.every(l => l.length === n && /^[0-4]+$/.test(l)), 'chão');
  }
  if (mapa.foto) {
    assert.match(mapa.fonte, /INPE, CC BY 4\.0/);
    const { lado, chao, verde, achados, predios, casas = '' } = mapa.foto, n = c.raio * 2 / lado;
    assert.ok(chao.length === n && chao.every(l => l.length === n && /^[0134]+$/.test(l)), 'chão da foto');
    assert.deepEqual([predios.length, casas.length], [mapa.predios.length, mapa.casas?.length ?? 0], 'um telhado por construção');
    assert.match(predios + casas, /^[0-4]*$/);
    assert.ok(verde.length === n && verde.every(l => l.length === n && /^[01]+$/.test(l)), 'verde da foto');
    const semAchados = criarTerreno({ ...mapa, foto: { ...mapa.foto, achados: [] } }, c.raio);
    for (const { p, c: classe, h } of achados) { // construção que só a foto mostra: não tapa rua nem água
      assert.ok(p.length === 8 && naCidade(p) && /^[0-4]$/.test(classe) && (h === undefined || h > 10 && h < 120), 'achado');
      for (let i = 0; i <= 20; i++) for (let k = 0; k <= 20; k++) { const [x, z] = [0, 1].map(e => p[e] + (p[2 + e] - p[e]) * i / 20 + (p[6 + e] - p[e]) * k / 20); assert.ok(!(semAchados.em(x, z) & (RUA | AGUA)), `achado em cima da rua ou da água: ${p}`); }
    }
  }
  if (mapa.especies !== undefined) assert.ok(/^[0-8]*$/.test(mapa.especies) && mapa.especies.length === mapa.arvores.length / 2, 'uma espécie por árvore');
  for (const { t, h, p } of mapa.muros ?? []) assert.ok(['muro', 'grade'].includes(t) && (h === undefined || h > 0 && h < 10) && p.length >= 4 && naCidade(p), 'muro');
  for (const p of mapa.canais ?? []) assert.ok(p.length >= 8 && naCidade(p), 'canal');
  for (const s of mapa.sinais) assert.ok(['semaforo', 'pare', 'preferencia'].includes(s.t) && s.p.length === 2 && naCidade(s.p));
  for (const q of mapa.proibidas) assert.ok(q.p.length === 6 && q.p.every(Number.isFinite) && naCidade(q.p.slice(2, 4)));
  assert.ok(mapa.onibus.length % 2 === 0 && naCidade(mapa.onibus));
  const { paradas } = criarTransito(malha, mapa);
  assert.ok(paradas.every(p => Number.isFinite(p.x + p.z + p.s) && deCarro(p.rua)));
  if (mapa.sinais.some(s => s.t === 'semaforo')) assert.ok(paradas.some(p => p.tipo === 'semaforo'), 'semáforo do mapa não entrou no jogo');
  if (mapa.casas) { // construções reais: ligadas a uma rua que existe e sem tapar nenhuma
    assert.match(mapa.fonte, /Overture/);
    const terreno = criarTerreno(mapa, c.raio), eixo = [], tapados = () => eixo.filter(q => terreno.em(...q) & SOLIDO).length;
    for (const r of mapa.ruas) if (deCarro(r)) for (let i = 2; i < r.p.length; i += 2) for (let k = 1; k < 10; k++) eixo.push([r.p[i - 2] + (r.p[i] - r.p[i - 2]) * k / 10, r.p[i - 1] + (r.p[i + 1] - r.p[i - 1]) * k / 10]);
    const antes = tapados();
    for (const k of casasDoMapa(mapa, terreno)) assert.ok(k.p.length === 8 && k.h > 0 && deCarro(k.rua) && k.fora.every(Number.isFinite));
    assert.equal(tapados(), antes, 'casa em cima da rua');
    assert.ok(antes < eixo.length * 0.005, `${antes} de ${eixo.length} pontos de rua tapados por prédio`);
  }
  const terreno = criarTerreno(mapa, c.raio), sorte = sorteio(2024), todas = mapa.casas ? casasDoMapa(mapa, terreno) : preencherLotes(mapa, terreno, sorte), casas = semMarco(todas, marcos, projecao(c.centro));
  assert.equal(todas.length - casas.length, marcos.flatMap(m => m.substitui ?? []).filter(Array.isArray).length, 'marco aponta para onde não há casa');
  for (const s of marcos.flatMap(m => m.substitui ?? [])) assert.ok(Array.isArray(s) || mapa.predios.some(p => p.id === s), `prédio ${s} não está no mapa`);
  const lugares = lugaresDe({ mapa, cidade: c, malha, circula, casas, terreno, sorte }), inicio = partida(malha, circula, ...projecao(c.centro)(c.inicio ?? c.centro));
  assert.equal(rumoCerto(malha, inicio.x + Math.sin(inicio.h), inicio.z + Math.cos(inicio.h), inicio.h), null, 'o veículo começa na contramão');
  assert.ok(lugares.buscar.length && lugares.entregar.length, 'sem lanchonete ou sem cliente');
  for (const l of lugares.buscar) {
    const { custo } = caminhosDe(malha, l.no);
    assert.ok(lugares.entregar.some(q => custo[q.no] >= 180 && custo[q.no] <= 520), `${l.nome}: nenhum cliente a uma distância boa`);
  }
  let semVaga = 0;
  for (const l of [...lugares.buscar, ...lugares.entregar]) { // de moto se para em frente, desce e chega à porta a pé
    const n = malha[l.no], v = n.viz.find(q => q.livre), b = malha[v.no], vaga = encostar(malha, terreno, { x: n.x, z: n.z, h: Math.atan2(b.x - n.x, b.z - n.z) }, [l]);
    assert.ok(livre(terreno, l.x, l.z, 0.35) && !(terreno.em(l.x, l.z) & RUA), 'porta em cima de obstáculo ou da rua');
    if (!vaga) { semVaga++; continue; }
    const p = desembarque(terreno, vaga), a = { ...p, pe: true };
    assert.ok(livre(terreno, p.x, p.z, 0.35) && podeSubir(a, vaga), 'desceu dentro de um obstáculo ou longe do veículo');
    const eixo = n.viz.flatMap(q => [0, 0.25, 0.5, 0.75, 1].map(t => ({ x: n.x + (malha[q.no].x - n.x) * t, z: n.z + (malha[q.no].z - n.z) * t })));
    assert.ok([p, ...eixo].some(q => caminhoLivre(terreno, q, l)), 'sem passagem a pé até a porta');
    assert.ok(chegou({ ...l, pe: true }, l) && !chegou({ ...l, pe: false }, l));
  }
  assert.ok(semVaga < (lugares.buscar.length + lugares.entregar.length) * 0.02, `${semVaga} lugares sem onde encostar`);
  const V = VEICULOS.carro;
  let semCarro = 0;
  for (const l of lugares.embarcar) { // de carro se para na rua perto do passageiro, e ele espera fora dela
    assert.ok(livre(terreno, l.x, l.z, 0.35) && !(terreno.em(l.x, l.z) & RUA), 'passageiro em cima de obstáculo ou da rua');
    const n = malha[l.no], paradas = n.viz.flatMap(q => [0, 0.1, 0.2, 0.3, 0.4, 0.5].map(t => ({ x: n.x + (malha[q.no].x - n.x) * t, z: n.z + (malha[q.no].z - n.z) * t, h: Math.atan2(malha[q.no].x - n.x, malha[q.no].z - n.z), v: 0 })));
    if (!paradas.some(p => cabe(terreno, V, p) && parouPerto(terreno, p, l))) semCarro++;
  }
  assert.ok(semCarro < lugares.embarcar.length * 0.02, `${semCarro} de ${lugares.embarcar.length} passageiros aonde o carro não chega`);
  let eu = inicio; // 20 entregas seguidas pelas setas do jogo: cada trecho sai de um nó por uma ligação permitida
  for (let i = 0; i < 40; i++) {
    const destino = escolherLugar(lugares[i % 2 ? 'entregar' : 'buscar'], caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, sorte), rota = trajeto(malha, caminhosAte(malha, destino.no), eu.x, eu.z).map(p => noMaisPerto(malha, ...p));
    assert.equal(rota.at(-1), destino.no);
    for (let k = 1; k < rota.length; k++) assert.ok(rota[k] === rota[k - 1] || malha[rota[k - 1]].viz.some(v => v.no === rota[k] && v.livre), 'as setas entram na contramão');
    eu = malha[destino.no];
  }
  assert.ok(c.curiosidades.length >= 3, 'pelo menos 3 curiosidades');
  assert.equal(new Set(c.curiosidades.map(q => q.texto)).size, c.curiosidades.length, 'curiosidade repetida');
  for (const { texto, fonte, em } of c.curiosidades) {
    assert.ok(typeof texto === 'string' && texto.length >= 20 && texto.length <= 100, `curiosidade de 20 a 100 letras: ${texto}`);
    assert.equal(new URL(fonte).protocol, 'https:', texto);
    if (!em) continue;
    assert.ok(em.length === 2 && em.every(Number.isFinite), texto);
    const [x, z] = projecao(c.centro)(em);
    assert.ok(malha.some(n => n.viz.some(v => { const m = malha[v.no]; return [0, 0.25, 0.5, 0.75, 1].some(t => Math.hypot(n.x + (m.x - n.x) * t - x, n.z + (m.z - n.z) * t - z) < PERTO - 20); })), `nenhuma rua passa perto: ${texto}`);
  }
  for (const m of marcos) {
    assert.ok(m.nome && m.em.length === 2 && m.pecas.length, m.nome);
    for (const p of m.pecas) {
      assert.ok(FORMAS[p.forma], `${m.nome}: forma desconhecida "${p.forma}"`);
      assert.ok(p.tam.flat(2).every(Number.isFinite) && p.pos.length === 3 && (!p.brilho || p.brilho.length === 2 && p.brilho.every(v => v >= 0 && v <= 1)), m.nome);
      assert.match(p.cor, /^#[0-9a-f]{6}$/i);
    }
  }
});
