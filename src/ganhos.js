import { TRABALHOS } from './ofertas.js';
import { VEICULOS } from './veiculos.js';

// O Dinheiro e o progresso salvo. Sem tela. Valores sempre em reais inteiros.
export const pagamento = (app, metros) => TRABALHOS[app].fixo + Math.floor(metros / 100) * TRABALHOS[app].por100m;
export const gorjeta = estrelas => estrelas; // R$ 1 por Estrela

// A Garagem: o que cada Melhoria custa em cada Veículo, em reais, e as cores à venda
export const PRECOS = { velocidade: { moto: 60, carro: 120 }, espaco: { moto: 60, carro: 120 }, cor: { moto: 10, carro: 10 } };
export const CORES = { '#d8322a': 'vermelho', '#f07f1a': 'laranja', '#2f9e44': 'verde', '#2a62d8': 'azul', '#7b3fb5': 'roxo', '#e85d9a': 'rosa', '#f4f1ea': 'branco', '#2b2d33': 'preto' };
export const velocidadeMaxima = (veiculo, melhorias) => VEICULOS[veiculo].max * (melhorias.velocidade ? 1.2 : 1);

// Desconta e aplica a Melhoria em `progresso`. Sem dinheiro, ou se o veículo já tem, não muda nada e devolve false.
export function comprar(progresso, veiculo, item, valor = true) {
  const meu = progresso.veiculos[veiculo], preco = PRECOS[item][veiculo];
  if (meu[item] === valor || progresso.dinheiro < preco) return false;
  progresso.dinheiro -= preco; meu[item] = valor;
  return true;
}

export const progressoInicial = () => ({
  versao: 1, dinheiro: 0, trabalhos: 0, estrelas: 0, camera: 1,
  veiculos: Object.fromEntries(Object.keys(VEICULOS).map(v => [v, { velocidade: false, espaco: false, cor: '#d8322a' }])),
});

const conta = n => Number.isSafeInteger(n) && n >= 0;
const camera = n => [0, 1, 2].includes(n);
const veiculo = v => typeof v?.velocidade === 'boolean' && typeof v.espaco === 'boolean' && /^#[0-9a-f]{6}$/i.test(v.cor);
const valido = p => p?.versao === 1 && [p.dinheiro, p.trabalhos, p.estrelas].every(conta) && camera(p.camera)
  && Object.keys(p.veiculos ?? {}).sort().join() === Object.keys(VEICULOS).sort().join() && Object.values(p.veiculos).every(veiculo);

// Recebe o texto guardado no aparelho. Qualquer dado inválido volta tudo ao início.
export function lerProgresso(texto) {
  let p = null;
  try { p = JSON.parse(texto); } catch { /* corrompido */ }
  if (valido(p)) return p;
  // Antes do Dinheiro, o formato não tinha versão: dele só fica a câmera
  return { ...progressoInicial(), ...(p && p.versao === undefined && camera(p.camera) && { camera: p.camera }) };
}
