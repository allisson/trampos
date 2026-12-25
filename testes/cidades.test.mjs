// Confere cada cidade enviada por pull request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { criarMalha, deCarro, idaEVolta, caminhosDe, caminhosAte } from '../src/rotas.js';
import { criarTerreno, casasDoMapa, SOLIDO } from '../src/terreno.js';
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
  assert.ok(c.comidas.length >= 3 && c.lanchonetes.length >= 3 && c.falas.length >= 3);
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
  if (mapa.casas) { // construções reais: ligadas a uma rua que existe e sem tapar nenhuma
    assert.match(mapa.fonte, /Overture/);
    const terreno = criarTerreno(mapa, c.raio), eixo = [], tapados = () => eixo.filter(q => terreno.em(...q) & SOLIDO).length;
    for (const r of mapa.ruas) if (deCarro(r)) for (let i = 2; i < r.p.length; i += 2) for (let k = 1; k < 10; k++) eixo.push([r.p[i - 2] + (r.p[i] - r.p[i - 2]) * k / 10, r.p[i - 1] + (r.p[i + 1] - r.p[i - 1]) * k / 10]);
    const antes = tapados();
    for (const k of casasDoMapa(mapa, terreno)) assert.ok(k.p.length === 8 && k.h > 0 && deCarro(k.rua) && k.fora.every(Number.isFinite));
    assert.equal(tapados(), antes, 'casa em cima da rua');
    assert.ok(antes < eixo.length * 0.005, `${antes} de ${eixo.length} pontos de rua tapados por prédio`);
  }
  for (const m of marcos) {
    assert.ok(m.nome && m.em.length === 2 && m.pecas.length, m.nome);
    for (const p of m.pecas) {
      assert.ok(FORMAS[p.forma], `${m.nome}: forma desconhecida "${p.forma}"`);
      assert.ok(p.tam.every(Number.isFinite) && p.pos.length === 3, m.nome);
      assert.match(p.cor, /^#[0-9a-f]{6}$/i);
    }
  }
});
