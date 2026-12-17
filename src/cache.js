// Laboratório de cache: expiração por tempo (TTL), remoção do item
// menos usado recentemente (LRU) e decisão de servir dado vencido
// enquanto atualiza em segundo plano (stale-while-revalidate).
// Lógica pura, sem dependências, com relógio injetável para testes.

export function criarCache({ capacidade = 100, ttlPadraoMs = 60000, agora = () => Date.now() } = {}) {
  if (!Number.isInteger(capacidade) || capacidade < 1) {
    throw new Error("capacidade precisa ser um inteiro maior que zero");
  }
  if (!(ttlPadraoMs > 0)) throw new Error("ttlPadraoMs precisa ser maior que zero");

  // Map preserva a ordem de inserção: o primeiro item é o menos usado.
  const itens = new Map();
  const stats = { acertos: 0, falhas: 0, removidosPorCapacidade: 0, expirados: 0 };

  function guardar(chave, valor, ttlMs = ttlPadraoMs) {
    if (!(ttlMs > 0)) throw new Error("ttlMs precisa ser maior que zero");
    itens.delete(chave);
    itens.set(chave, { valor, expiraEm: agora() + ttlMs, ttlMs });
    while (itens.size > capacidade) {
      const menosUsada = itens.keys().next().value;
      itens.delete(menosUsada);
      stats.removidosPorCapacidade += 1;
    }
  }

  function buscar(chave) {
    const item = itens.get(chave);
    if (!item) {
      stats.falhas += 1;
      return { encontrado: false, estado: "ausente" };
    }
    const restanteMs = item.expiraEm - agora();
    if (restanteMs <= 0) {
      itens.delete(chave);
      stats.falhas += 1;
      stats.expirados += 1;
      return { encontrado: false, estado: "expirado" };
    }
    // Acerto renova a posição: a chave vira a mais usada recentemente.
    itens.delete(chave);
    itens.set(chave, item);
    stats.acertos += 1;
    return { encontrado: true, estado: "valido", valor: item.valor, restanteMs };
  }

  function invalidar(chave) {
    return itens.delete(chave);
  }

  function limpar() {
    itens.clear();
  }

  function chavesDaMaisAntigaParaMaisRecente() {
    return [...itens.keys()];
  }

  function estatisticas() {
    const total = stats.acertos + stats.falhas;
    return {
      ...stats,
      tamanho: itens.size,
      capacidade,
      taxaDeAcerto: total === 0 ? 0 : stats.acertos / total,
    };
  }

  return { guardar, buscar, invalidar, limpar, chavesDaMaisAntigaParaMaisRecente, estatisticas };
}

// Decide o que fazer com um item conforme a idade dele:
// fresco serve direto; vencido dentro da janela serve e atualiza em
// segundo plano; vencido além da janela obriga buscar na origem.
export function decidirUso({ idadeMs, ttlMs, janelaVencidoMs = 0 }) {
  if (idadeMs < 0 || ttlMs <= 0 || janelaVencidoMs < 0) {
    throw new Error("idadeMs, ttlMs e janelaVencidoMs precisam ser válidos");
  }
  if (idadeMs < ttlMs) return { acao: "servir", atualizarEmSegundoPlano: false };
  if (idadeMs < ttlMs + janelaVencidoMs) return { acao: "servir-vencido", atualizarEmSegundoPlano: true };
  return { acao: "buscar-na-origem", atualizarEmSegundoPlano: false };
}

// Chave de cache previsível e sem colisão entre clientes: prefixo do
// cliente primeiro, depois o recurso e os parâmetros ordenados.
export function montarChave({ cliente, recurso, parametros = {} }) {
  if (!cliente || !recurso) throw new Error("cliente e recurso são obrigatórios");
  const ordenados = Object.keys(parametros).sort()
    .map((nome) => `${nome}=${String(parametros[nome])}`)
    .join("&");
  return ordenados ? `${cliente}:${recurso}:${ordenados}` : `${cliente}:${recurso}`;
}

// Estima quantas consultas à origem o cache evita em um período.
export function estimarEconomia({ requisicoesPorMinuto, taxaDeAcerto, custoOrigemMs }) {
  if (requisicoesPorMinuto < 0 || taxaDeAcerto < 0 || taxaDeAcerto > 1 || custoOrigemMs < 0) {
    throw new Error("valores de estimativa inválidos");
  }
  const evitadasPorMinuto = requisicoesPorMinuto * taxaDeAcerto;
  return {
    evitadasPorMinuto,
    evitadasPorHora: evitadasPorMinuto * 60,
    tempoDeOrigemEvitadoMsPorHora: evitadasPorMinuto * 60 * custoOrigemMs,
  };
}

// Simula uma sequência de chaves pedidas e devolve o passo a passo.
export function simularSequencia(chaves, opcoes = {}) {
  const cache = criarCache(opcoes);
  const passos = chaves.map((chave) => {
    const resultado = cache.buscar(chave);
    if (!resultado.encontrado) cache.guardar(chave, `valor de ${chave}`);
    return { chave, acerto: resultado.encontrado, estado: resultado.estado };
  });
  return { passos, estatisticas: cache.estatisticas(), ordem: cache.chavesDaMaisAntigaParaMaisRecente() };
}
