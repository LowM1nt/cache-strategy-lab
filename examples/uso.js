// Exemplo de uso da lógica do laboratório, sem nenhuma credencial real.
// Rode com: node examples/uso.js
import { criarCache, montarChave, decidirUso } from "../src/cache.js";

const cache = criarCache({ capacidade: 3, ttlPadraoMs: 30000 });
const chave = montarChave({ cliente: "loja-a", recurso: "produtos", parametros: { pagina: 1 } });

console.log("chave montada:", chave);
console.log("primeira busca:", cache.buscar(chave).estado);
cache.guardar(chave, [{ nome: "Teclado" }, { nome: "Mouse" }]);
console.log("segunda busca:", cache.buscar(chave).estado);
console.log("estatísticas:", cache.estatisticas());
console.log("dado com 12 segundos e tempo de vida de 10:", decidirUso({ idadeMs: 12000, ttlMs: 10000, janelaVencidoMs: 5000 }));
