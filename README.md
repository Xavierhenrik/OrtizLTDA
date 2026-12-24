# Ortiz Ltda

[![CI](https://github.com/Xavierhenrik/OrtizLTDA/actions/workflows/ci.yml/badge.svg)](https://github.com/Xavierhenrik/OrtizLTDA/actions/workflows/ci.yml)

Site de uma construtora de Lages (SC) especializada em madeira, com painel para a própria empresa publicar suas obras. Em produção: **https://ortiz-ltda.vercel.app**

> **In English:** production website and admin panel for a Brazilian construction company. Next.js 16, React 19, TypeScript and Supabase (Postgres with row-level security, Auth, Storage), deployed on Vercel. Public pages are static and revalidated on write, photos are compressed in the browser, and access rules are tested against a real Postgres engine.

![Página inicial do site](docs/imagens/inicio.jpg)

## Como funciona

```mermaid
flowchart LR
  V([Visitante]) --> CDN["Páginas estáticas<br/>CDN da Vercel"]
  A([Administrador]) --> P["Painel /admin"]
  P --> API["Rotas /api<br/>autenticam e validam"]
  API --> DB[("Postgres com RLS")]
  API --> ST[("Storage de fotos")]
  API -. "ao salvar, renova as páginas" .-> CDN
  CDN -. "gera a partir de" .-> DB
```

O visitante recebe páginas prontas, refeitas quando o painel altera algo e uma vez por dia. Se o banco cair, a última versão continua no ar, salvo logo após uma alteração.

## Rodar localmente

Precisa só de Node 22 ou mais novo. Sem conta e sem Docker, com um Supabase falso em memória:

```bash
npm ci
npm run dev:fake
```

Abra http://localhost:3000, clique em **Admin** e entre com `admin@example.test` / `senha-de-teste`.

Para usar um Supabase de verdade, copie `.env.example` para `.env.local`, preencha as duas variáveis e siga [Preparar um banco novo](docs/dados-e-seguranca.md#preparar-um-banco-novo). Depois, `npm run dev`.

## Testes

| Comando            | O que garante                                                                 |
| ------------------ | ----------------------------------------------------------------------------- |
| `npm test`         | Regras isoladas e as permissões do banco, num Postgres real embutido (PGlite) |
| `npm run test:e2e` | Site e painel num navegador, com o build de produção                          |
| `npm run check`    | Formatação, lint, tipos e `npm test`, como no CI                              |

Na primeira vez, o e2e pede `npx playwright install chromium`. Encerre o `dev:fake` antes: os dois usam a mesma porta.

## Decisões que valem a leitura

| Decisão                                                                        | Por quê                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| [Páginas estáticas renovadas na escrita](docs/decisoes/1-paginas-estaticas.md) | A lista muda poucas vezes por mês e é lida o tempo todo                   |
| [Permissão no banco, não só na API](docs/decisoes/2-permissao-no-banco.md)     | A chave pública do Supabase permite falar com o banco sem passar pela API |
| [Foto comprimida no navegador](docs/decisoes/3-compressao-no-navegador.md)     | A Vercel recusa envios acima de 4,5 MB                                    |
| [Aviso de conflito entre abas](docs/decisoes/4-conflito-entre-abas.md)         | Uma aba antiga apagaria fotos recém-enviadas                              |
| [Supabase falso nos testes](docs/decisoes/5-supabase-falso.md)                 | Qualquer pessoa roda tudo com dois comandos                               |

## Evolução

O projeto nasceu em 2025 com Express, MongoDB e HTML estático, e migrou para Next.js e Supabase em 2026. A revisão mais recente trocou a busca no navegador por páginas prontas. Medido em `/projetos`, sem contar as fotos e o widget de Libras:

|                             | Antes                       | Depois     |
| --------------------------- | --------------------------- | ---------- |
| Caminho até a primeira foto | HTML, JavaScript, API, foto | HTML, foto |
| Fontes e CSS                | 367 KB                      | 90 KB      |
| JavaScript                  | 177 KB                      | 155 KB     |

"Antes" é o site em produção em 23/12/2026; "depois" é o build local. São bytes transferidos, não tempo.

## Limitações conhecidas

- O painel é para computador: em telas estreitas ele pede para trocar de aparelho.
- Não há tela para criar administradores. A promoção é feita por SQL, de propósito.
- Exclusão é definitiva, e as fotos não têm backup automático.
- A política de segurança de conteúdo (CSP) não restringe scripts ([motivo](docs/dados-e-seguranca.md#o-que-não-está-coberto)).

## Documentação

- [Arquitetura](docs/arquitetura.md): camadas, fluxos de login e envio, rotas
- [Dados e segurança](docs/dados-e-seguranca.md): modelo, permissões, operação do banco
- [Guia de estudo](docs/guia-de-estudo.md): JavaScript e TypeScript a partir deste código, para quem vem do Java

## Contribuir

Crie um branch, rode `npm run check` e `npm run test:e2e`, e abra um PR. Mudança no banco entra como arquivo novo em `supabase/migrations`, nunca editando um antigo.

O nome, a marca e as fotos pertencem à Construtora Ortiz e não podem ser reutilizados.
