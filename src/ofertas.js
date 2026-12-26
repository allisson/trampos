// O Celular: que aplicativo toca, a Oferta da vez e o Trabalho aceito. Sem tela.
import { escolherLugar } from './entrega.js';
import { caminhosAte, caminhosDe, noMaisPerto } from './rotas.js';

// O jogador escolhe um no início, e ele define o veículo. `parada`: segundos parado que cada trabalho pede. `fixo` e `por100m`: pagamento em reais.
export const TRABALHOS = {
  entregas: { nome: 'Entregas', icone: '🥡', veiculo: 'moto', parada: 20, fixo: 5, por100m: 1 },
  corridas: { nome: 'Corridas', icone: '🙋', veiculo: 'carro', parada: 8, fixo: 8, por100m: 2 },
};

const um = (l, aleatorio) => l[Math.floor(aleatorio() * l.length)];
const outro = (l, usados, aleatorio) => { const novos = l.filter(x => !usados.includes(x)); return um(novos.length ? novos : l, aleatorio); };
// Uma leva por destino, na ordem das paradas: a própria Oferta e, com Espaço, `segundo`
export const levas = o => !o ? [] : o.segundo ? [o, o.segundo] : [o];
// `percurso`: metros desde a retirada passando pelas paradas anteriores. O destino mais próximo da retirada vem primeiro.
function comSegundo(oferta, leva, { malha, destinos, custo, dist, aleatorio }) {
  const { app, origem, ...a } = oferta, livres = destinos.filter(l => l.no !== a.destino.no);
  if (!livres.length) return oferta;
  // Quando dá, nem colados nem longe um do outro, no sentido em que serão percorridos: com mão única, ida e volta diferem
  const ida = caminhosDe(malha, a.destino.no).custo, volta = caminhosAte(malha, a.destino.no).custo, entre = l => (dist[l.no] < a.metros ? volta : ida)[l.no];
  const juntos = livres.filter(l => entre(l) >= 80 && entre(l) <= 520);
  const destino = escolherLugar(juntos.length ? juntos : livres, custo, aleatorio), b = { ...leva, destino, metros: dist[destino.no] }, [p, s] = b.metros < a.metros ? [b, a] : [a, b];
  return { app, origem, ...p, percurso: p.metros, segundo: { ...s, percurso: p.metros + caminhosDe(malha, p.destino.no).dist[s.destino.no] } };
}
// Sorteia uma Entrega a partir de onde o jogador está. A comida, o cliente e o destino mudam em relação à `anterior`. Com `espaco`, são dois Pedidos.
export function sortearEntrega({ malha, lugares, comidas, clientes, eu, anterior, espaco, aleatorio = Math.random }) {
  const origem = escolherLugar(lugares.buscar, caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, aleatorio), { custo, dist } = caminhosDe(malha, origem.no);
  const antes = levas(anterior), destinos = lugares.entregar.filter(l => !antes.some(a => a.destino === l)), destino = escolherLugar(destinos, custo, aleatorio), metros = dist[destino.no];
  const comida = outro(comidas, antes.map(a => a.comida), aleatorio), cliente = outro(clientes, antes.map(a => a.cliente), aleatorio);
  const oferta = { app: 'entregas', origem, destino, metros, percurso: metros, comida, cliente };
  if (!espaco) return oferta;
  return comSegundo(oferta, { comida: outro(comidas, [comida], aleatorio), cliente: outro(clientes, [cliente, ...antes.map(a => a.cliente)], aleatorio) }, { malha, destinos, custo, dist, aleatorio });
}

// O Passageiro também muda, e o destino nunca é onde ele está. Com `espaco`, são dois Passageiros.
export function sortearCorrida({ malha, lugares, clientes, eu, anterior, espaco, aleatorio = Math.random }) {
  const origem = escolherLugar(lugares.embarcar.filter(l => l !== anterior?.origem), caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, aleatorio), { custo, dist } = caminhosDe(malha, origem.no);
  const antes = levas(anterior), destinos = lugares.embarcar.filter(l => l.no !== origem.no && !antes.some(a => a.destino === l)), destino = escolherLugar(destinos, custo, aleatorio), metros = dist[destino.no];
  const cliente = outro(clientes, antes.map(a => a.cliente), aleatorio), oferta = { app: 'corridas', origem, destino, metros, percurso: metros, cliente };
  return espaco ? comSegundo(oferta, { cliente: outro(clientes, [cliente, ...antes.map(a => a.cliente)], aleatorio) }, { malha, destinos, custo, dist, aleatorio }) : oferta;
}

// Uma Oferta por vez, e nenhuma enquanto há Trabalho. `sortear` recebe a Oferta anterior.
export function criarCelular(sortear) {
  return {
    oferta: null, trabalho: null,
    tocar() { if (!this.trabalho) this.oferta ??= sortear(null); return this.oferta; },
    outra() { if (this.oferta) this.oferta = sortear(this.oferta); return this.oferta; },
    aceitar() { if (this.oferta) { this.trabalho = this.oferta; this.oferta = null; } return this.trabalho; },
    concluir() { this.trabalho = null; },
  };
}
// Ninguém usa o Celular dirigindo.
export const podeAbrir = eu => !!eu.pe || Math.abs(eu.v) < 1;
