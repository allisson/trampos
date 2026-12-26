// O que o Passageiro conta durante a Corrida: qual Curiosidade, quando e por quanto tempo. Sem tela.
export const PERTO = 90; // metros até o lugar da Curiosidade
const RESPIRO = 3, SILENCIO = 10; // segundos calado antes de falar de um lugar e antes de puxar outro assunto

// Quem está aprendendo a ler lê devagar, e com o jogo andando.
export const tempoDeLer = texto => 3 + texto.split(/\s+/).length * 0.6;

// Cada Curiosidade: `texto` e, se for de um lugar, `x` e `z`. A que foi contada vai para o fim da fila, para variar entre as Corridas.
export function criarConversa(curiosidades) {
  const fila = [...curiosidades], contadas = new Set();
  let atual = null, resta = 0, calado = 0;
  return {
    calar() { atual = null; calado = 0; },
    embarcar() { this.calar(); contadas.clear(); },
    // O texto na tela agora, ou null. `chegando`: não há tempo de ler outro assunto até o destino, mas o que se vê da janela ainda vale.
    passar(dt, eu, chegando) {
      if (atual && (resta -= dt) <= 0) this.calar();
      if (atual) return atual.texto;
      if ((calado += dt) < RESPIRO) return null;
      const longe = c => Math.hypot(c.x - eu.x, c.z - eu.z), novas = fila.filter(c => !contadas.has(c));
      atual = (novas.filter(c => c.x !== undefined && longe(c) < PERTO).sort((a, b) => longe(a) - longe(b))[0]
        ?? (calado >= SILENCIO && !chegando ? novas.find(c => c.x === undefined) : null)) ?? null;
      if (!atual) return null;
      contadas.add(atual); fila.push(...fila.splice(fila.indexOf(atual), 1)); resta = tempoDeLer(atual.texto);
      return atual.texto;
    },
  };
}
