import { test } from "node:test";
import assert from "node:assert/strict";
import { criarCache, decidirUso, montarChave, estimarEconomia, simularSequencia } from "../src/cache.js";

function relogioFalso(inicio = 0) {
  let atual = inicio;
  return { agora: () => atual, avancar: (ms) => { atual += ms; } };
}

test("guarda e devolve valor válido com tempo restante", () => {
  const relogio = relogioFalso(1000);
  const cache = criarCache({ ttlPadraoMs: 5000, agora: relogio.agora });
  cache.guardar("produto:1", { nome: "Teclado" });
  relogio.avancar(2000);
  const resultado = cache.buscar("produto:1");
  assert.equal(resultado.encontrado, true);
  assert.equal(resultado.valor.nome, "Teclado");
  assert.equal(resultado.restanteMs, 3000);
});

test("item expirado conta como falha e sai do cache", () => {
  const relogio = relogioFalso();
  const cache = criarCache({ ttlPadraoMs: 1000, agora: relogio.agora });
  cache.guardar("a", 1);
  relogio.avancar(1000);
  const resultado = cache.buscar("a");
  assert.deepEqual([resultado.encontrado, resultado.estado], [false, "expirado"]);
  assert.equal(cache.estatisticas().expirados, 1);
  assert.equal(cache.estatisticas().tamanho, 0);
});

test("capacidade remove o item menos usado recentemente", () => {
  const cache = criarCache({ capacidade: 2 });
  cache.guardar("a", 1);
  cache.guardar("b", 2);
  cache.buscar("a"); // a vira o mais recente, b vira o menos usado
  cache.guardar("c", 3);
  assert.deepEqual(cache.chavesDaMaisAntigaParaMaisRecente(), ["a", "c"]);
  assert.equal(cache.estatisticas().removidosPorCapacidade, 1);
});

test("guardar a mesma chave atualiza valor sem duplicar", () => {
  const cache = criarCache({ capacidade: 2 });
  cache.guardar("a", 1);
  cache.guardar("a", 2);
  assert.equal(cache.estatisticas().tamanho, 1);
  assert.equal(cache.buscar("a").valor, 2);
});

test("ttl próprio por item vence o padrão", () => {
  const relogio = relogioFalso();
  const cache = criarCache({ ttlPadraoMs: 60000, agora: relogio.agora });
  cache.guardar("curto", 1, 500);
  relogio.avancar(600);
  assert.equal(cache.buscar("curto").estado, "expirado");
});

test("invalidar remove só a chave pedida", () => {
  const cache = criarCache();
  cache.guardar("a", 1);
  cache.guardar("b", 2);
  assert.equal(cache.invalidar("a"), true);
  assert.equal(cache.invalidar("a"), false);
  assert.equal(cache.buscar("b").encontrado, true);
});

test("taxa de acerto considera acertos e falhas", () => {
  const cache = criarCache();
  cache.guardar("a", 1);
  cache.buscar("a");
  cache.buscar("a");
  cache.buscar("b");
  assert.equal(cache.estatisticas().taxaDeAcerto, 2 / 3);
});

test("decidirUso separa fresco, vencido tolerável e vencido demais", () => {
  const base = { ttlMs: 10000, janelaVencidoMs: 5000 };
  assert.equal(decidirUso({ ...base, idadeMs: 3000 }).acao, "servir");
  const vencido = decidirUso({ ...base, idadeMs: 12000 });
  assert.equal(vencido.acao, "servir-vencido");
  assert.equal(vencido.atualizarEmSegundoPlano, true);
  assert.equal(decidirUso({ ...base, idadeMs: 20000 }).acao, "buscar-na-origem");
});

test("montarChave ordena parâmetros e separa clientes", () => {
  const um = montarChave({ cliente: "loja-a", recurso: "produtos", parametros: { pagina: 2, busca: "mouse" } });
  const dois = montarChave({ cliente: "loja-a", recurso: "produtos", parametros: { busca: "mouse", pagina: 2 } });
  assert.equal(um, dois);
  assert.notEqual(um, montarChave({ cliente: "loja-b", recurso: "produtos", parametros: { busca: "mouse", pagina: 2 } }));
});

test("estimarEconomia calcula consultas evitadas por hora", () => {
  const economia = estimarEconomia({ requisicoesPorMinuto: 100, taxaDeAcerto: 0.8, custoOrigemMs: 50 });
  assert.equal(economia.evitadasPorMinuto, 80);
  assert.equal(economia.evitadasPorHora, 4800);
  assert.equal(economia.tempoDeOrigemEvitadoMsPorHora, 240000);
});

test("simularSequencia mostra acertos na repetição de chaves", () => {
  const { passos, estatisticas } = simularSequencia(["a", "b", "a", "c", "a"], { capacidade: 3 });
  assert.deepEqual(passos.map((p) => p.acerto), [false, false, true, false, true]);
  assert.equal(estatisticas.acertos, 2);
});

test("configuração inválida é recusada", () => {
  assert.throws(() => criarCache({ capacidade: 0 }));
  assert.throws(() => criarCache({ ttlPadraoMs: 0 }));
  assert.throws(() => montarChave({ recurso: "produtos" }));
});
