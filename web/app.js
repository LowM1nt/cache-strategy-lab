// Mesma regra de src/cache.js, adaptada para a página estática.
const $ = (id) => document.getElementById(id);

function simular(chaves, capacidade) {
  const ordem = []; // da menos usada para a mais usada
  let acertos = 0, removidos = 0;
  const passos = chaves.map((chave) => {
    const posicao = ordem.indexOf(chave);
    if (posicao >= 0) {
      ordem.splice(posicao, 1);
      ordem.push(chave);
      acertos += 1;
      return { chave, acerto: true };
    }
    ordem.push(chave);
    if (ordem.length > capacidade) { ordem.shift(); removidos += 1; }
    return { chave, acerto: false };
  });
  return { passos, acertos, removidos, ordem };
}

function atualizarSequencia() {
  const chaves = $("sequencia").value.split(",").map((c) => c.trim()).filter(Boolean);
  const capacidade = Number($("capacidade").value);
  $("capacidade-valor").textContent = `${capacidade} ${capacidade === 1 ? "item" : "itens"}`;
  if (chaves.length === 0) {
    $("passos").innerHTML = "";
    $("resumo-sequencia").textContent = "Informe ao menos uma chave para simular.";
    return;
  }
  const { passos, acertos, removidos, ordem } = simular(chaves, capacidade);
  $("passos").innerHTML = passos.map((p) =>
    `<div class="linha-log ${p.acerto ? "ok" : "bloqueada"}"><span class="ponto"></span>${p.chave}: ${p.acerto ? "acerto, servido do cache" : "falha, buscado na origem e guardado"}</div>`
  ).join("");
  const taxa = Math.round((acertos / chaves.length) * 100);
  $("resumo-sequencia").innerHTML =
    `Taxa de acerto de <strong>${taxa}%</strong> em ${chaves.length} pedidos, com ${removidos} ${removidos === 1 ? "remoção" : "remoções"} por capacidade. No cache ao final, da menos usada para a mais usada: <strong>${ordem.join(", ")}</strong>.`;
}

function atualizarDecisao() {
  const idade = Number($("idade").value);
  const ttl = Number($("ttl").value);
  const janela = Number($("janela").value);
  $("idade-valor").textContent = `${idade} segundos`;
  $("ttl-valor").textContent = `${ttl} segundos`;
  $("janela-valor").textContent = `${janela} segundos`;
  let texto;
  if (idade < ttl) texto = "Dado fresco: serve direto do cache, sem tocar na origem.";
  else if (idade < ttl + janela) texto = "Dado vencido dentro da tolerância: serve o que está guardado e atualiza em segundo plano, sem fazer o usuário esperar.";
  else texto = "Dado vencido além da tolerância: busca na origem antes de responder, porque servir informação antiga demais custa mais caro que esperar.";
  $("decisao").innerHTML = `<strong>Decisão:</strong> ${texto}`;
}

function atualizarEconomia() {
  const pedidos = Number($("pedidos").value);
  const taxa = Number($("taxa").value) / 100;
  const custo = Number($("custo").value);
  $("pedidos-valor").textContent = pedidos;
  $("taxa-valor").textContent = `${Math.round(taxa * 100)}%`;
  $("custo-valor").textContent = `${custo} milissegundos`;
  const evitadasHora = Math.round(pedidos * taxa * 60);
  const segundos = Math.round((evitadasHora * custo) / 1000);
  $("economia").innerHTML =
    `Com essa taxa, o cache evita <strong>${evitadasHora.toLocaleString("pt-BR")} consultas por hora</strong> à origem, cerca de <strong>${segundos.toLocaleString("pt-BR")} segundos</strong> de trabalho de origem por hora.`;
}

for (const id of ["sequencia", "capacidade"]) $(id).addEventListener("input", atualizarSequencia);
for (const id of ["idade", "ttl", "janela"]) $(id).addEventListener("input", atualizarDecisao);
for (const id of ["pedidos", "taxa", "custo"]) $(id).addEventListener("input", atualizarEconomia);
atualizarSequencia();
atualizarDecisao();
atualizarEconomia();
