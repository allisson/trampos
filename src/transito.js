// Trânsito: quanto movimento tem cada rua, semáforos, preferência e como os carros andam. Sem tela.
import { pistas } from './rotas.js';

// Limites do Código de Trânsito para rua sem placa, em km/h; `service` e `living_street` são escolha nossa.
const LIMITE = { motorway: 80, trunk: 80, primary: 60, secondary: 60, tertiary: 40, residential: 30, unclassified: 30, living_street: 20, service: 20 };
// Mais devagar que na vida real, para a moto (15 m/s) sempre passar os carros.
export const velocidade = rua => Math.min(12, (rua.v ?? LIMITE[rua.c] ?? 30) / 3.6 * 0.7);
// Carros por quilômetro de rua.
const FLUXO = { motorway: 16, trunk: 16, primary: 14, secondary: 11, tertiary: 6, residential: 1.2, unclassified: 1.2, living_street: 0.6 };
export const fluxo = rua => FLUXO[rua.c] ?? 0;
const NIVEL = { motorway: 6, trunk: 5, primary: 4, secondary: 3, tertiary: 2, residential: 1, unclassified: 1, living_street: 0.5 };
const nivel = rua => rua.r ? 10 : NIVEL[rua.c] ?? 0; // quem está na rotatória tem a preferência

const VERDE = 9, AMARELO = 3, FASE = 13.5; // no fim de cada fase, um instante todo vermelho esvazia o cruzamento
export function corDoSinal({ grupo, fase }, t) {
  const c = (t + grupo * 7.3) % (FASE * 2), r = c % FASE;
  return (c < FASE ? 0 : 1) !== fase || r >= VERDE + AMARELO ? 'vermelho' : r < VERDE ? 'verde' : 'amarelo';
}

// Acha onde cada carro para antes do cruzamento e por quê. Marca as ligações da malha com `entra` (quem chega ao cruzamento)
// e `parada` (a linha de retenção) e devolve a lista de linhas.
export function criarParadas(nos, mapa) {
  const vias = i => nos[i].viz.filter(v => v.rua.c !== 'service'), cruz = i => vias(i).length > 2;
  const chegadas = i => vias(i).flatMap(v => { const e = nos[v.no].viz.find(w => w.no === i && w.rua === v.rua && w.livre); return e ? [{ de: v.no, v: e }] : []; });
  const rumo = ({ de, v }) => [(nos[v.no].x - nos[de].x) / v.d, (nos[v.no].z - nos[de].z) / v.d];
  // Ligações que levam até esta, de trás para a frente, até o cruzamento anterior
  const recuar = (e, max) => {
    const l = [e];
    for (let m = e.v.d; m < max && !cruz(l.at(-1).de);) {
      const { de, v } = l.at(-1), antes = chegadas(de).filter(q => q.de !== v.no);
      if (antes.length !== 1) break;
      l.push(antes[0]); m += antes[0].v.d;
    }
    return l;
  };
  // Primeiro cruzamento à frente de um ponto no meio da rua, em qualquer sentido permitido
  const adiante = i => {
    let melhor = null;
    for (const v0 of vias(i).filter(v => v.livre)) for (let de = i, v = v0, m = v.d; v && m < 40;) {
      if (cruz(v.no)) { if (!melhor || m < melhor.m) melhor = { no: v.no, v, m }; break; }
      const a = de; de = v.no; v = vias(de).find(w => w.livre && w.no !== a); m += v?.d ?? 0;
    }
    return melhor;
  };
  const chave = (x, z) => `${x.toFixed(1)},${z.toFixed(1)}`, porLugar = new Map(nos.map((n, i) => [chave(n.x, n.z), i]));

  // Placas valem para uma chegada; semáforo, para o cruzamento inteiro
  const placas = new Map(), comSemaforo = new Set();
  for (const { t, p } of mapa.sinais ?? []) {
    const i = porLugar.get(chave(...p));
    if (i === undefined) continue;
    const frente = cruz(i) ? null : adiante(i);
    if (t === 'semaforo') comSemaforo.add(frente?.no ?? i); // sem cruzamento perto, é semáforo de pedestre
    else if (frente) placas.set(frente.v, t);
    else if (cruz(i)) { const l = chegadas(i), menor = Math.min(...l.map(e => nivel(e.v.rua))); for (const e of l) if (nivel(e.v.rua) === menor) placas.set(e.v, t); }
  }
  // Cruzamentos vizinhos com semáforo, como os dos dois lados de um canteiro, abrem e fecham juntos
  const grupos = [], perto = (a, b, d) => Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z) < d;
  for (const i of comSemaforo) {
    const juntos = grupos.filter(g => [...g].some(k => perto(i, k, 32)));
    for (const g of juntos) grupos.splice(grupos.indexOf(g), 1);
    grupos.push(new Set([i, ...juntos.flatMap(g => [...g])]));
  }
  for (const g of grupos) for (const i of [...g]) for (const e of chegadas(i)) { const l = recuar(e, 18), k = l.at(-1).de; if (cruz(k) && l.reduce((s, q) => s + q.v.d, 0) < 18) g.add(k); }
  const grupoDe = new Map(grupos.flatMap((g, n) => [...g].map(i => [i, n])));
  const eixos = grupos.map(g => rumo([...g].flatMap(chegadas).sort((a, b) => nivel(b.v.rua) - nivel(a.v.rua))[0]));

  const faixas = [], paradas = [];
  for (let i = 0; i < (mapa.faixas ?? []).length; i += 2) faixas.push([mapa.faixas[i], mapa.faixas[i + 1]]);
  for (let no = 0; no < nos.length; no++) {
    const grupo = grupoDe.get(no);
    if (!cruz(no) && grupo === undefined) continue;
    const entradas = chegadas(no);
    for (const e of entradas) { const [ux, uz] = rumo(e), t = placas.get(e.v); e.v.entra = { ux, uz, nivel: t ? -1 : nivel(e.v.rua) }; }
    for (const e of entradas) {
      const { ux, uz, nivel: meu } = e.v.entra, cadeia = recuar(e, 45), total = cadeia.reduce((s, q) => s + q.v.d, 0);
      const p = { no, tipo: placas.get(e.v), nivel: meu, ux, uz, rua: e.v.rua };
      if (grupo !== undefined) {
        const origem = cadeia.at(-1).de;
        if (origem !== no && grupoDe.get(origem) === grupo && total < 40) continue; // já passou pelo sinal na entrada do cruzamento
        const [ex, ez] = eixos[grupo];
        Object.assign(p, { tipo: 'semaforo', grupo, fase: Math.abs(ux * ex + uz * ez) > 0.7 ? 0 : 1 });
      } else if (!p.tipo) {
        const outras = entradas.filter(q => q !== e).map(q => q.v.entra), cruza = o => o.nivel === 10 || Math.abs(ux * o.uz - uz * o.ux) > 0.4;
        if (outras.some(o => o.nivel > meu && cruza(o))) p.tipo = 'cede';
        else if (meu < 10 && outras.some(o => o.nivel === meu && daDireita(p, o))) p.tipo = 'direita';
        else continue;
      }
      // A linha fica antes da rua que cruza e antes da faixa de pedestre
      let recuo = Math.max(2, ...vias(no).filter(v => { const b = nos[v.no]; return Math.abs((b.x - nos[no].x) * uz - (b.z - nos[no].z) * ux) / v.d > 0.4; }).map(v => v.rua.l / 2)) + 1.5, m = 0;
      const base = recuo;
      for (const { de, v } of cadeia) {
        const [a, b] = [nos[de], nos[v.no]], x = (a.x - b.x) / v.d, z = (a.z - b.z) / v.d;
        for (const f of faixas) { const s = (f[0] - b.x) * x + (f[1] - b.z) * z; if (s >= 0 && s <= v.d && Math.hypot(b.x + x * s - f[0], b.z + z * s - f[1]) < 2 && m + s < base + 9) recuo = Math.max(recuo, m + s + 2.4); }
        m += v.d;
      }
      if (p.tipo !== 'semaforo' && total < recuo + 6) continue; // sem espaço para esperar entre dois cruzamentos
      m = 0;
      for (const [k, { de, v }] of cadeia.entries()) {
        if (m + v.d < recuo && k < cadeia.length - 1) { m += v.d; continue; }
        const [cx, cz] = rumo({ de, v });
        p.s = Math.max(0.5, v.d - (recuo - m));
        Object.assign(p, { x: nos[de].x + cx * p.s, z: nos[de].z + cz * p.s, cx, cz });
        v.parada = p; paradas.push(p);
        break;
      }
    }
  }
  return paradas;
}
// `o` vem da direita de quem anda no rumo `e`?
const daDireita = (e, o) => o.ux * -e.uz + o.uz * e.ux < -0.5;

const VISTA = 30; // metros de caminho que cada carro conhece à frente
export function criarTransito(nos, mapa, sorte = Math.random) {
  const paradas = criarParadas(nos, mapa), porLugar = new Map(nos.map((n, i) => [`${n.x.toFixed(1)},${n.z.toFixed(1)}`, i]));
  const carga = nos.map(n => n.viz.reduce((s, v) => s + (v.livre ? v.d * fluxo(v.rua) / (v.rua.m ? 1000 : 2000) : 0), 0));

  const proibidas = new Map();
  for (const { so, p } of mapa.proibidas ?? []) {
    const via = porLugar.get(`${p[2].toFixed(1)},${p[3].toFixed(1)}`);
    if (via === undefined) continue;
    const n = nos[via], para = (x, z) => { const l = Math.hypot(x - n.x, z - n.z) || 1; return n.viz.map(v => [((nos[v.no].x - n.x) * (x - n.x) + (nos[v.no].z - n.z) * (z - n.z)) / v.d / l, v.no]).sort((a, b) => b[0] - a[0])[0][1]; };
    proibidas.set(via, [...proibidas.get(via) ?? [], { so, de: para(p[0], p[1]), para: para(p[4], p[5]) }]);
  }
  const podeVirar = (de, via, para) => (proibidas.get(via) ?? []).every(r => r.de !== de || (r.so ? r.para === para : r.para !== para));

  // Próxima rua: quem está numa avenida costuma seguir nela
  function escolher(de, via) {
    const n = nos[via.no], ux = (n.x - nos[de].x) / via.d, uz = (n.z - nos[de].z) / via.d, abertas = n.viz.filter(v => v.livre && v.no !== de);
    const l = abertas.filter(v => podeVirar(de, via.no, v.no)), op = l.length ? l : abertas.length ? abertas : n.viz.filter(v => v.livre);
    const pesos = op.map(v => (0.05 + fluxo(v.rua)) * (((nos[v.no].x - n.x) * ux + (nos[v.no].z - n.z) * uz) / v.d > 0.8 ? 3 : 1));
    let k = sorte() * pesos.reduce((a, b) => a + b, 0);
    return op[Math.max(0, pesos.findIndex(p => (k -= p) <= 0))];
  }
  function planejar(a) {
    let de = a.vias.length > 1 ? a.vias.at(-2).no : a.de, m = a.vias.reduce((s, v) => s + v.d, 0);
    while (m < VISTA + a.vias[0].d) { const v = escolher(de, a.vias.at(-1)); if (!v) return; de = a.vias.at(-1).no; a.vias.push(v); m += v.d; }
  }
  const faixa = (a, rua) => { const { mao } = pistas(rua); return mao[Math.floor(a.faixa * mao.length)]; };

  function nascer(a, todos, eu) {
    a.fora = true; a.x = 1e6;
    for (let i = 0; i < 150; i++) {
      const no = Math.floor(sorte() * nos.length), n = nos[no], d = Math.hypot(n.x - eu.x, n.z - eu.z);
      if (d < 70 || d > 330) continue;
      const l = n.viz.filter(v => v.livre), v = l[Math.floor(sorte() * l.length)];
      if (!v || sorte() * 16 > fluxo(v.rua)) continue;
      const ux = (nos[v.no].x - n.x) / v.d, uz = (nos[v.no].z - n.z) / v.d, o = faixa(a, v.rua), x = n.x - uz * o, z = n.z + ux * o;
      if (todos.some(q => q !== a && Math.hypot(q.x - x, q.z - z) < 9)) continue;
      Object.assign(a, { fora: false, de: no, vias: [v], x, z, h: Math.atan2(ux, uz), v: velocidade(v.rua) * 0.6, espera: 0, aguarda: 0, ignora: 0, parado: 0, vai: null });
      planejar(a);
      return;
    }
  }
  // Quantos carros cabem no movimento das ruas em volta
  const lotacao = eu => Math.round(nos.reduce((s, n, i) => s + (Math.abs(n.x - eu.x) < 330 && Math.abs(n.z - eu.z) < 330 && Math.hypot(n.x - eu.x, n.z - eu.z) < 330 ? carga[i] : 0), 0));

  const noAte = (o, no) => { // quanto falta para o carro chegar ao nó, e por qual ligação
    let m = -avanco(o);
    for (const v of o.vias) { m += v.d; if (v.no === no) return { m, v }; if (m > VISTA) break; }
    return null;
  };
  const avanco = a => { const n = nos[a.de], v = a.vias[0], b = nos[v.no]; return ((a.x - n.x) * (b.x - n.x) + (a.z - n.z) * (b.z - n.z)) / v.d; };
  const saidaDe = (a, no) => a.vias[a.vias.findIndex(v => v.no === no) + 1];
  const vira = (a, p) => { const s = saidaDe(a, p.no); if (!s) return 0; const n = nos[p.no], b = nos[s.no]; return ((b.x - n.x) * -p.uz + (b.z - n.z) * p.ux) / s.d; }; // negativo: esquerda

  // Vem alguém com a preferência?
  function temGente(a, p, todos, eu) {
    const esquerda = vira(a, p) < -0.5, n = nos[p.no];
    const dx = n.x - eu.x, dz = n.z - eu.z, d = Math.hypot(dx, dz), sx = Math.sin(eu.h), sz = Math.cos(eu.h);
    if (p.tipo !== 'semaforo' && eu.v > 2 && d < 18 && (dx * sx + dz * sz) / (d || 1) > 0.5 && Math.abs(p.ux * sz - p.uz * sx) > 0.4) return true;
    return todos.some(o => {
      if (o === a || o.pe || o.fora) return false;
      const c = noAte(o, p.no);
      if (!c?.v.entra || c.m > 5 + o.v * 2.5 || (o.v < 0.4 && c.m > 5)) return false;
      const e = c.v.entra;
      if (e.ux * p.ux + e.uz * p.uz < -0.7) return esquerda && vira(o, { ...e, no: p.no }) > -0.5;
      if (p.tipo === 'semaforo') return false;
      return e.nivel > p.nivel && (e.nivel === 10 || Math.abs(p.ux * e.uz - p.uz * e.ux) > 0.4) || p.tipo === 'direita' && e.nivel === p.nivel && daDireita(p, e);
    });
  }
  function fechado(a, p, d, t, todos, eu) {
    if (p.tipo === 'semaforo') {
      const cor = corDoSinal(p, t);
      if (cor === 'vermelho') return true;
      if (cor === 'amarelo') return d > (a.v < 3 ? -0.5 : a.v * a.v / 10);
    }
    if (a.vai === p) return false;
    if (p.tipo === 'pare' && a.parado < 0.8) return true;
    const s = saidaDe(a, p.no), cheio = s && todos.some(o => o !== a && !o.pe && !o.fora && o.vias[0] === s && o.v < 0.8 && avanco(o) < 10); // não entra para ficar parado no meio
    if (a.parado < 7 && (cheio || temGente(a, p, todos, eu))) return true;
    if (d < 6) a.vai = p;
    return false;
  }

  function andar(a, dt, t, todos, eu) {
    if (avanco(a) > a.vias[0].d - 1.5) {
      if (a.vias.length < 2) return nascer(a, todos, eu); // a rua acabou na borda do mapa
      const v = a.vias.shift();
      if (v.parada && v.parada === a.vai) a.vai = null;
      a.de = v.no; a.parado = 0;
      planejar(a);
    }
    const via = a.vias[0], A = nos[a.de], B = nos[via.no], ux = (B.x - A.x) / via.d, uz = (B.z - A.z) / via.d, s = avanco(a), o = faixa(a, via.rua);
    const mx = A.x + ux * (s + 5) - uz * o, mz = A.z + uz * (s + 5) + ux * o, alvo = Math.atan2(mx - a.x, mz - a.z), dif = Math.atan2(Math.sin(alvo - a.h), Math.cos(alvo - a.h));
    a.h += dif * Math.min(1, dt * 5);

    // A velocidade é a maior que ainda deixa frear a tempo de tudo que vem à frente
    let v = velocidade(via.rua) * a.ritmo;
    const frear = (d, chega = 0) => { v = Math.min(v, Math.sqrt(chega * chega + 8 * Math.max(0, d))); };
    if (Math.abs(dif) > 0.6) v = Math.min(v, 4.5);
    let m = -s, naLinha = false;
    a.aguarda = 0;
    for (const [k, w] of a.vias.entries()) {
      const p = w.parada;
      if (p) {
        const d = m + p.s - 2.6;
        if (d > -1 && d < VISTA && !(k && naLinha)) {
          if ((p.tipo === 'cede' || p.tipo === 'direita') && d > 10) frear(d - 6, 5);
          else if (fechado(a, p, d, t, todos, eu)) { frear(d); naLinha = d < 1.5; a.aguarda = 1; }
        }
      }
      m += w.d;
      if (m > VISTA) break;
      const q = a.vias[k + 1];
      if (q) { const n = nos[w.no], de = k ? nos[a.vias[k - 1].no] : A, b = nos[q.no], c = ((n.x - de.x) * (b.x - n.x) + (n.z - de.z) * (b.z - n.z)) / w.d / q.d; if (c < 0.94) frear(m, c < 0.7 ? 4.5 : 7.5); }
    }
    a.parado = naLinha && a.v < 0.4 ? a.parado + dt : a.v > 1 ? 0 : a.parado;

    const sx = Math.sin(a.h), sz = Math.cos(a.h);
    let trava = false;
    const ver = (q, folga, sempre, larg = 1.7) => {
      const x = q.x - a.x, z = q.z - a.z, f = x * sx + z * sz;
      if (f <= 0 || f > 10 + a.v * 1.6 || Math.abs(x * sz - z * sx) > larg) return;
      const junto = Math.max(0, q.v * (Math.sin(q.h) * sx + Math.cos(q.h) * sz));
      frear(f - folga - junto * 0.5, junto);
      if (f - folga > 2 || junto > 1) return;
      if (sempre) a.aguarda = 1; else if (q.aguarda && q.aguarda < 12) a.aguarda ||= q.aguarda + 1; else trava = true;
    };
    ver(eu, 4.2 + (eu.pe ? 0 : eu.sobra ?? 0), true, eu.pe ? 2.3 : 1.7); // `sobra`: o carro do jogador é mais comprido que a moto; a pé, param já quando o jogador pisa na rua
    a.ignora -= dt;
    for (const q of todos) if (q !== a && !q.fora) { if (q.pe) ver(q, 3.4, true); else if (a.ignora <= 0 && Math.cos(q.h - a.h) > -0.2) ver(q, 5.4); }
    // Dois carros travados um no outro, sem sinal fechado: depois de um tempo um deles segue
    a.espera = trava && a.v < 0.3 && !a.aguarda ? a.espera + dt : 0;
    if (a.espera > 5) { a.espera = 0; a.ignora = 2.5; }

    a.v = v < a.v ? Math.max(v, a.v - 10 * dt) : Math.min(v, a.v + 2.8 * dt);
    const h = Math.abs(dif) < 0.9 ? alvo : a.h; // quase alinhado vai direto, para não rodar em volta do ponto
    a.x += Math.sin(h) * a.v * dt; a.z += Math.cos(h) * a.v * dt;
  }
  return { paradas, nascer, andar, lotacao, podeVirar };
}
