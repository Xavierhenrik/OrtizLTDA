# Arquitetura

Uma aplicação Next.js só, sem servidor próprio. A leitura pública e a escrita do painel seguem caminhos separados.

## Camadas

```mermaid
flowchart TD
  subgraph Navegador
    ADM["components/admin<br/>telas do painel"] --> CLI["lib/projects/api-client<br/>chamadas e lotes"]
    CLI --> CMP["batch-files"]
    ADM --> IMG["compress-image"]
  end
  subgraph Servidor
    RT["app/api<br/>rotas"] --> HTTP["lib/http<br/>sessão e erros"]
    RT --> SCH["schema<br/>validação"]
    RT --> SRV["service<br/>regras de escrita"]
    SRV --> STO["image-storage"]
    PG["app/(site)<br/>páginas públicas"] --> Q["queries<br/>leitura"]
  end
  CLI -->|JSON e multipart| RT
  SRV --> SB[(Supabase)]
  STO --> SB
  Q --> SB
```

| Camada                    | Pode                                         | Não pode                |
| ------------------------- | -------------------------------------------- | ----------------------- |
| `components/`             | Mostrar estado, chamar o `api-client`        | Falar com o Supabase    |
| `app/api/`                | Validar, chamar o `service`, renovar páginas | Conter regra de negócio |
| `lib/projects/service.ts` | Decidir o que gravar e em que ordem          | Conhecer HTTP ou React  |
| `lib/projects/queries.ts` | Ler                                          | Escrever                |

Para acrescentar um campo ao projeto, o caminho é: migration, `project.ts`, `schema.ts`, formulário.

## Envio de fotos

```mermaid
sequenceDiagram
  actor A as Administrador
  participant N as Navegador
  participant R as Rotas /api
  participant D as Postgres
  participant S as Storage

  A->>N: Salvar
  N->>N: reduz cada foto (2000 px, WebP)
  N->>R: grava os textos
  R->>D: insert, ou update se a versão for a mesma
  D-->>N: projeto e nova versão
  loop lotes de até 8 fotos ou 4 MB
    N->>R: envia o lote
    R->>S: grava os arquivos
    R->>D: acrescenta as URLs
    alt o projeto mudou (conflito)
      R->>S: apaga os arquivos do lote
    end
  end
  R-->>N: projeto atualizado
```

Se a API recusar um lote, os anteriores ficam salvos e **Salvar** envia só o que falta. Se a resposta se perder, não dá para saber o que foi gravado: o painel bloqueia **Salvar** e pede para reabrir o projeto.

**Ordem das escritas:** primeiro o banco, depois apagar arquivos. Uma falha no meio deixa um arquivo sem uso, nunca um projeto apontando para uma foto inexistente.

## Login

```mermaid
sequenceDiagram
  actor A as Administrador
  participant N as Navegador
  participant L as /api/auth/admin-login
  participant S as Supabase Auth
  participant P as proxy.ts

  A->>N: e-mail e senha
  N->>L: POST
  L->>S: confere a senha
  L->>L: é administrador?
  alt sim
    L-->>N: cookie de sessão httpOnly
    N->>P: abre /admin
    P->>S: confere a sessão e renova o token se preciso
    P-->>N: painel
  else não
    L->>S: encerra a sessão
    L-->>N: 401 ou 403
  end
```

O `proxy.ts` só evita mostrar o painel a quem não entrou. Quem protege os dados são as rotas e o banco.

## Rotas

| Rota                                | Tipo                                        | Quem acessa                      |
| ----------------------------------- | ------------------------------------------- | -------------------------------- |
| `/`                                 | Estática, renovada a cada 24 h              | Todos                            |
| `/projetos`, `/projetos/[id]`       | Estática, renovada na escrita e a cada 24 h | Todos                            |
| `/sitemap.xml`, `/robots.txt`       | Geradas                                     | Todos                            |
| `/admin`                            | Dinâmica                                    | Administrador                    |
| `POST /admin/logout`                | Dinâmica                                    | Todos                            |
| `GET /api/auth/session`             | Dinâmica                                    | Todos, responde só `{ isAdmin }` |
| `POST /api/auth/admin-login`        | Dinâmica                                    | Todos                            |
| `POST /api/projects`                | Dinâmica                                    | Administrador                    |
| `PUT` e `DELETE /api/projects/[id]` | Dinâmica                                    | Administrador                    |
| `POST /api/projects/[id]/images`    | Dinâmica                                    | Administrador                    |
| `GET /api/cron/keep-alive`          | Dinâmica, uma vez por dia                   | Agendador da Vercel              |

O `keep-alive` existe porque o plano gratuito do Supabase pausa projetos sem uso.

**Erros** das rotas do painel e do login têm o formato `{ "message": "..." }`:

| Código | Significado                                       |
| ------ | ------------------------------------------------- |
| 400    | Dados inválidos                                   |
| 401    | Sem sessão, ou senha errada                       |
| 403    | Sessão sem permissão                              |
| 404    | Projeto não existe                                |
| 409    | O projeto mudou desde que o formulário foi aberto |
| 429    | Tentativas demais de login                        |
| 500    | Falha inesperada; o detalhe fica só no log        |

O `keep-alive` é a exceção: responde 503 com `{ "ok": false }` se o banco não atender.
