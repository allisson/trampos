// O jogador a pé: quando desce e sobe, onde o veículo encosta e para onde ir. Sem tela.
import { ruaEm } from './rotas.js';
import { RUA } from './terreno.js';

export const ANDAR = 4; // metros por segundo
const PERTO = 2.4, A_PE = 60;

export function livre(terreno, x, z, raio) {
  for (let i = 0; i < 8; i++) if (terreno.barrado(x + Math.cos(i * 0.785) * raio, z + Math.sin(i * 0.785) * raio)) return false;
  return true;
}
const longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Dá para ir em linha reta de um ponto ao outro?
export function caminhoLivre(terreno, a, b) {
  const n = Math.ceil(longe(a, b) / 0.4);
  for (let i = 0; i <= n; i++) if (terreno.barrado(a.x + (b.x - a.x) * i / (n || 1), a.z + (b.z - a.z) * i / (n || 1))) return false;
  return true;
}

// Onde o veículo encosta: na beira da rua, virado para a mão dela, fora do caminho do trânsito e de `evita`.
// Fora da rua ele fica onde está. Sem beira livre por perto, como numa ponte, devolve null e não se desce.
export function encostar(nos, terreno, eu, evita = []) {
  const ruas = ruaEm(nos, eu.x, eu.z), sx = Math.sin(eu.h), sz = Math.cos(eu.h);
  const q = ruas.filter(r => r.d < ruas[0].d + 0.5).sort((a, b) => b.ux * sx + b.uz * sz - a.ux * sx - a.uz * sz)[0];
  const serve = p => livre(terreno, p.x, p.z, 0.6) && evita.every(e => longe(e, p) > 1.8);
  if (!q || q.d > q.v.rua.l / 2 + 2.5) return serve(eu) ? { x: eu.x, z: eu.z, h: eu.h } : null;
  const { ux, uz, px, pz, v } = q, lado = (eu.x - px) * -uz + (eu.z - pz) * ux < -0.3 ? -1 : 1; // à direita, se não estiver mais para a esquerda
  for (let d = 0; d <= 15; d += 1.5) for (const s of [lado, -lado]) for (const k of d ? [d, -d] : [0]) {
    const em = o => ({ x: px + ux * k - uz * s * o, z: pz + uz * k + ux * s * o }), p = em(v.rua.l / 2 + 0.4), c = em(v.rua.l / 2 + 1.3);
    if (serve(p) && livre(terreno, c.x, c.z, 0.35) && !(terreno.em(c.x, c.z) & RUA)) return { ...p, h: Math.atan2(ux, uz) };
  }
  return null;
}

export const podeDescer = (eu, vaga) => !eu.pe && Math.abs(eu.v) < 1 && !!vaga;
// Só existe `veiculo` do próprio jogador: em carro dos outros não há como subir.
export const podeSubir = (eu, veiculo) => !!eu.pe && longe(eu, veiculo) < PERTO;

// Onde o jogador pisa ao descer: ao lado do veículo, de preferência na calçada.
export function desembarque(terreno, veiculo, carros = []) {
  const { x, z, h } = veiculo, pontos = [90, -90, 180, 0, 135, -135].map(g => ({ x: x + Math.sin(h + g * Math.PI / 180) * 1, z: z + Math.cos(h + g * Math.PI / 180) * 1 }))
    .filter(p => livre(terreno, p.x, p.z, 0.35) && carros.every(c => longe(c, p) > 2.2));
  return pontos.find(p => !(terreno.em(p.x, p.z) & RUA)) ?? pontos[0] ?? { x, z };
}

// Pegar e entregar, só a pé.
export const chegou = (eu, lugar) => !!eu.pe && longe(eu, lugar) < PERTO;
// Quem está a pé e longe do lugar volta para o veículo, a menos que o lugar esteja mais perto.
export const voltaAoVeiculo = (eu, lugar, veiculo) => !!eu.pe && longe(eu, lugar) > A_PE && longe(eu, veiculo) < longe(eu, lugar);
