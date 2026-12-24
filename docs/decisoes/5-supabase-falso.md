# 5. Supabase falso nos testes de ponta a ponta

**Aceita em 23/12/2026**

## Contexto

Testar o painel exige login, banco e storage. Usar o Supabase de produção é inaceitável, e o ambiente local oficial depende de Docker.

## Decisão

Dois níveis, cada um com a ferramenta que reproduz o que importa ali:

| O que se testa      | Com o quê                                                     |
| ------------------- | ------------------------------------------------------------- |
| Fluxos no navegador | `e2e/support/fake-supabase.mjs`, um servidor HTTP em memória  |
| Permissões          | As migrations reais aplicadas no PGlite, um Postgres embutido |

O mesmo servidor falso atende `npm run dev:fake`.

## Alternativas

- **Supabase local com Docker:** mais fiel, porém lento no CI e uma barreira para quem só quer ver o projeto rodar.
- **Um projeto Supabase de testes:** exigiria segredo no CI e internet, e testes simultâneos se atrapalhariam.

## Consequências

- O servidor falso **não** aplica RLS. Um teste e2e verde não prova permissão.
- Se o app passar a usar um recurso novo do Supabase, o servidor falso precisa aprender a responder.
