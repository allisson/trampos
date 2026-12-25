// O Celular: que aplicativo toca, a Oferta da vez e o Trabalho aceito. Sem tela.
import { escolherLugar } from './entrega.js';
import { caminhosDe, noMaisPerto } from './rotas.js';

// O jogador escolhe um no início, e ele define o veículo. `parada`: segundos parado que cada trabalho pede. `fixo` e `por100m`: pagamento em reais.
export const TRABALHOS = {
  entregas: { nome: 'Entregas', icone: '🥡', veiculo: 'moto', parada: 20, fixo: 5, por100m: 1 },
  corridas: { nome: 'Corridas', icone: '🙋', veiculo: 'carro', parada: 8, fixo: 8, por100m: 2 },
};

const um = (l, aleatorio) => l[Math.floor(aleatorio() * l.length)];
// Sorteia uma Entrega a partir de onde o jogador está. A comida, o cliente e o destino mudam em relação à `anterior`.
export function sortearEntrega({ malha, lugares, comidas, clientes, eu, anterior, aleatorio = Math.random }) {
  const origem = escolherLugar(lugares.buscar, caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, aleatorio), { custo, dist } = caminhosDe(malha, origem.no);
  const destino = escolherLugar(lugares.entregar.filter(l => l !== anterior?.destino), custo, aleatorio);
  return { app: 'entregas', origem, destino, metros: dist[destino.no], comida: um(comidas.filter(c => c !== anterior?.comida), aleatorio), cliente: um(clientes.filter(c => c !== anterior?.cliente), aleatorio) };
}

// O Passageiro também muda, e o destino nunca é onde ele está.
export function sortearCorrida({ malha, lugares, clientes, eu, anterior, aleatorio = Math.random }) {
  const origem = escolherLugar(lugares.embarcar.filter(l => l !== anterior?.origem), caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, aleatorio), { custo, dist } = caminhosDe(malha, origem.no);
  const destino = escolherLugar(lugares.embarcar.filter(l => l.no !== origem.no && l !== anterior?.destino), custo, aleatorio);
  return { app: 'corridas', origem, destino, metros: dist[destino.no], cliente: um(clientes.filter(c => c !== anterior?.cliente), aleatorio) };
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
