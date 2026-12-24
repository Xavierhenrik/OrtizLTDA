# Guia de estudo

JavaScript, TypeScript e React a partir deste código, para quem já programa em Java. Cada parada aponta o arquivo, a ponte com o Java e um exercício. Os exercícios não têm gabarito: o teste ou o comportamento da tela diz se deu certo.

```mermaid
flowchart LR
  A["1. Funções e listas"] --> B["2. Tipos"] --> C["3. Assíncrono"] --> D["4. Servidor"] --> E["5. React"] --> F["6. Testes"]
```

Antes de começar: `npm ci`, `npm run dev:fake` num terminal e `npm run test:watch` em outro. Encerre o `dev:fake` antes de rodar `build:fake` ou `test:e2e`, porque usam a mesma porta.

## 1. Funções e listas

| Leia                                                                     | Observe                                        | No Java                 |
| ------------------------------------------------------------------------ | ---------------------------------------------- | ----------------------- |
| [`batch-files.ts`](../lib/projects/batch-files.ts)                       | Parâmetros com valor padrão, `at(-1)`          | Sobrecarga de método    |
| [`image-files.ts`](../lib/projects/image-files.ts), `groupFilesByFolder` | `Map` que preserva a ordem de inserção         | `LinkedHashMap`         |
| [`saved-images.tsx`](../components/admin/saved-images.tsx), `swap`       | Copia a lista antes de trocar, com `[...urls]` | `new ArrayList<>(urls)` |

**Exercício.** Faça `batchFiles` equilibrar os lotes por tamanho em vez de seguir a ordem. Qual teste quebra, e por que a ordem importa para quem usa o painel?

## 2. Tipos

| Leia                                                                        | Observe                                                     | No Java                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------- |
| [`project.ts`](../lib/projects/project.ts)                                  | `ProjectRow` e `Project`; `image_urls` chega como `unknown` | Entidade e DTO                |
| [`schema.ts`](../lib/projects/schema.ts)                                    | O tipo nasce da validação, com `z.infer`                    | Bean Validation, ao contrário |
| [`admin-dashboard.tsx`](../components/admin/admin-dashboard.tsx), `editing` | `Project \| 'new' \| null`                                  | `sealed interface`            |

A diferença que mais engana: **os tipos somem ao executar.** Um `as Project` não converte nem confere nada. É por isso que dado de fora passa pelo Zod.

O TypeScript também compara tipos pela **forma**, não pelo nome: qualquer objeto com os campos certos serve, sem `implements`.

**Exercício.** Acrescente o campo opcional `city` ao projeto, da migration ao formulário. Anote em que ponto o compilador avisou o que faltava e em que ponto ele ficou calado.

## 3. Assíncrono

| Leia                                                                                  | Observe                                                       | No Java                      |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------- |
| [`api-client.ts`](../lib/projects/api-client.ts), `uploadImages`                      | `await` dentro do laço: um lote depois do outro, de propósito | `future.join()` a cada volta |
| [`project-form-modal.tsx`](../components/admin/project-form-modal.tsx), `compressAll` | Sequencial para não esgotar a memória                         | Pool com uma thread          |
| [`compress-image.ts`](../lib/projects/compress-image.ts)                              | Liberar o recurso no `finally`                                | `try-with-resources`         |

O código roda numa thread só. `await` não a bloqueia: devolve o controle, e a função continua depois.

**Exercício.** Troque o laço de `uploadImages` por `Promise.all`. Os lotes disputam a mesma linha do banco: preveja o que acontece com `updateIfUnchanged` antes de testar com 20 fotos.

## 4. Servidor

| Leia                                                            | Observe                                                                 | No Java                                              |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------- |
| [`http.ts`](../lib/http.ts), `adminRoute`                       | Função que recebe uma função e devolve outra, com segurança em volta    | `@PreAuthorize` e `@ControllerAdvice`                |
| [`service.ts`](../lib/projects/service.ts), `updateIfUnchanged` | Versão no `WHERE`                                                       | `@Version` do JPA                                    |
| [`service.ts`](../lib/projects/service.ts), `addProjectImages`  | Desfaz o envio só no conflito: em outra falha, o banco pode ter gravado | Transação não alcança o storage, então é compensação |
| [`queries.ts`](../lib/projects/queries.ts), `getProject`        | `cache` vale por uma requisição                                         | Cache de primeiro nível do Hibernate                 |

**Exercício.** Hoje, se o processo cair entre gravar a foto e registrar a URL, sobra um arquivo sem uso. Desenhe como encontrá-los sem apagar uma foto que está sendo enviada agora.

## 5. React

| Leia                                                                   | Observe                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [`projetos/page.tsx`](<../app/(site)/projetos/page.tsx>)               | Componente assíncrono que roda no servidor: não vai para o navegador      |
| [`project-gallery.tsx`](../components/project-gallery.tsx)             | `useState`; a tela é função do estado, e nada altera o HTML à mão         |
| [`project-form-modal.tsx`](../components/admin/project-form-modal.tsx) | `isDirty` é calculado, não guardado                                       |
| [`modal.tsx`](../components/modal.tsx)                                 | `useEffect` com limpeza: o que foi ligado é desligado na função devolvida |
| [`accessibility.ts`](../lib/accessibility.ts)                          | Estado fora do React, com assinantes: o padrão Observer                   |

`'use client'` no topo marca a fronteira: dali para baixo, o código também vai para o navegador.

**Exercício.** Faça a galeria abrir na foto indicada pelo endereço, como `?foto=3`. Decida onde ler o parâmetro sem que a página deixe de ser estática, e confira na saída do `npm run build:fake`.

## 6. Testes

| Leia                                                       | Observe                                                   | No Java        |
| ---------------------------------------------------------- | --------------------------------------------------------- | -------------- |
| [`api-client.test.ts`](../lib/projects/api-client.test.ts) | `vi.stubGlobal` troca o `fetch`                           | Mockito        |
| [`rls.test.ts`](../supabase/tests/rls.test.ts)             | As migrations reais num Postgres embutido                 | Testcontainers |
| [`admin.spec.ts`](../e2e/admin.spec.ts)                    | Busca elementos pelo papel e nome, como um leitor de tela | Selenium       |

**Exercício.** Remova a condição `.eq('updated_at', version)` do `service.ts`. Qual teste acusa? Se mais de um caminho dependia dela, escreva o teste que falta.

## Perguntas para se fazer antes de uma entrevista

1. Por que a API confere a permissão se o banco já confere?
2. O que acontece com o visitante se o Supabase cair agora? E se alguém fizer um deploy nesse momento?
3. Por que `updated_at` não pode virar `Date`?
4. O que um teste e2e verde **não** prova neste projeto?
5. Qual decisão você mudaria se fossem 10 mil projetos em vez de alguns?
