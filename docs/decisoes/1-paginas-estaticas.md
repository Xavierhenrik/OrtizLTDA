# 1. Páginas estáticas renovadas na escrita

**Aceita em 23/12/2026**

## Contexto

A lista de projetos era buscada pelo navegador depois de carregar o JavaScript. A foto, que é o que o visitante quer ver, era a última a chegar. Os dados mudam poucas vezes por mês.

## Decisão

As páginas públicas são geradas no servidor e guardadas na CDN. Toda escrita do painel chama `revalidateProjectPages`, que marca as páginas afetadas para serem refeitas. A cada 24 horas elas também se renovam, para o caso de alguém alterar o banco à mão.

## Alternativas

- **Renderizar a cada visita:** sempre atual, mas toda visita esperaria o banco.
- **Manter a busca no navegador com cache:** a primeira visita continuaria lenta, e os buscadores receberiam uma página vazia.

## Consequências

- Se o banco cair, a última versão continua no ar. Por isso `queries.ts` lança erro em vez de devolver lista vazia.
- A exceção é logo após uma escrita: a página antiga foi descartada, e a visita seguinte depende do banco. Em troca, quem salva vê a mudança na primeira visita.
- O build depende do banco: com o Supabase pausado, o deploy falha.
- Uma rota de escrita nova precisa lembrar de renovar as páginas.
