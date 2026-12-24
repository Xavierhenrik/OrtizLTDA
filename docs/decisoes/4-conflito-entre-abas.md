# 4. Aviso de conflito entre abas

**Aceita em 23/12/2026**

## Contexto

O formulário envia a lista completa de fotos que devem ficar, e o servidor apaga as outras. Uma aba aberta de manhã e salva à tarde apagaria as fotos enviadas no meio do dia.

## Decisão

Concorrência otimista. O formulário devolve o `updated_at` que carregou, e o `UPDATE` só vale se o registro ainda tiver esse valor. Se não tiver, a resposta é 409 e nada é alterado.

## Alternativas

- **Bloquear o projeto durante a edição:** exigiria expirar bloqueios de abas abandonadas.
- **Última escrita vence:** era o comportamento anterior, e perdia fotos.

## Consequências

- Quem recebe o aviso precisa recarregar e refazer a edição. Não há mesclagem automática.
- `updated_at` é tratado como texto. Convertê-lo para `Date` cortaria os microssegundos que o `now()` do Postgres grava na criação, e a primeira edição de cada projeto daria conflito falso.
