// O Celular: que aplicativo toca, a Oferta da vez e o Trabalho aceito. Sem tela.
import { escolherLugar } from './entrega.js';
import { caminhosDe, noMaisPerto } from './rotas.js';

// O veículo em uso define o aplicativo.
export const APPS = {
  entregas: { nome: 'Entregas', icone: '🥡', veiculos: ['bicicleta', 'moto'], falta: 'Precisa de uma bicicleta ou moto' },
  corridas: { nome: 'Corridas', icone: '🚗', veiculos: ['carro'], falta: 'Precisa de um carro' },
};
export const appDe = veiculo => Object.keys(APPS).find(k => APPS[k].veiculos.includes(veiculo));

const um = (l, aleatorio) => l[Math.floor(aleatorio() * l.length)];
// Sorteia uma Entrega a partir de onde o jogador está. A comida, o cliente e o destino mudam em relação à `anterior`.
export function sortearEntrega({ malha, lugares, comidas, clientes, eu, anterior, aleatorio = Math.random }) {
  const origem = escolherLugar(lugares.buscar, caminhosDe(malha, noMaisPerto(malha, eu.x, eu.z)).custo, aleatorio), { custo, dist } = caminhosDe(malha, origem.no);
  const destino = escolherLugar(lugares.entregar.filter(l => l !== anterior?.destino), custo, aleatorio);
  return { app: 'entregas', origem, destino, metros: dist[destino.no], comida: um(comidas.filter(c => c !== anterior?.comida), aleatorio), cliente: um(clientes.filter(c => c !== anterior?.cliente), aleatorio) };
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
