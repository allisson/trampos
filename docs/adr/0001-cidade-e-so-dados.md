# Uma cidade é só dados, nunca código

Cidades chegam por pull request de qualquer pessoa, e quem joga são crianças. Por isso uma cidade contém apenas arquivos JSON, e os marcos são descritos por peças simples (caixa, cilindro, esfera) em vez de um script. Assim, o que vem de fora não executa nada no navegador, e a revisão se concentra em nomes, textos e aparência.

## Considered Options

- **Um arquivo `.js` por cidade**: daria liberdade total no visual, mas cada pull request exigiria auditoria de segurança.
- **Modelos 3D prontos (`.glb`)**: mais detalhe, porém arquivos pesados, direitos autorais difíceis de conferir e diferenças que não aparecem na revisão.
