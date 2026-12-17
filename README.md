# Laboratório de Cache

Projeto pessoal de estudo sobre as decisões que aparecem quando um sistema guarda dado em cache: quanto tempo o dado pode viver, o que sai quando o espaço acaba e quando vale servir informação vencida enquanto a atualização acontece em segundo plano.

**Demonstração:** https://lowm1nt.github.io/cache-strategy-lab/

## O que tem aqui

- `src/cache.js`: lógica pura, sem dependências, com relógio injetável para teste.
  - Expiração por tempo (TTL), com tempo de vida padrão e tempo próprio por item.
  - Remoção do item menos usado recentemente (LRU) quando a capacidade acaba. Um acerto renova a posição da chave.
  - Estatísticas de acertos, falhas, expirações, remoções e taxa de acerto.
  - `decidirUso`: separa dado fresco, dado vencido dentro da tolerância (serve e atualiza em segundo plano) e dado vencido demais (busca na origem).
  - `montarChave`: chave previsível com o cliente na frente e parâmetros ordenados, para um cliente nunca receber dado guardado de outro.
  - `estimarEconomia`: quantas consultas à origem o cache evita por hora.
- `tests/cache.test.js`: 12 testes com o executor nativo do Node.
- `web/`: página interativa no padrão visual do meu portal pessoal, responsiva, com simulador de sequência de pedidos, decisão sobre dado vencido e estimativa de economia.
- `examples/uso.js`: exemplo executável da lógica, sem nenhuma credencial real.

## Como rodar

```bash
npm test
node examples/uso.js
```

Para ver a página localmente, sirva a pasta `web/` com qualquer servidor estático, por exemplo `npx serve web`.

## O que aprendi

- Cache não é só guardar: a parte difícil é decidir quando o dado guardado deixa de ser confiável. Tempo de vida é uma decisão de produto, não só de desempenho.
- A ordem de uso importa tanto quanto o tamanho. Remover o item menos usado recentemente protege justamente as chaves que o sistema pede toda hora.
- Servir dado vencido por uma janela curta, atualizando em segundo plano, troca um pouco de atualidade por resposta imediata. Fora da janela, esperar a origem sai mais barato que mostrar informação antiga.
- Em sistema com vários clientes, a chave precisa começar pelo cliente. É uma linha simples que evita o erro mais grave de cache: entregar dado de um cliente para outro.
- Invalidar na escrita evita esperar a expiração com informação antiga na tela.

Os valores da página são ilustrativos, para estudo. Este projeto não está em produção e não usa dado nem credencial de nenhum sistema real.
