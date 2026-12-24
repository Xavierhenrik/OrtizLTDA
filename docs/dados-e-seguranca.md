# Dados e segurança

## Modelo

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "gera ao cadastrar"
  AUTH_USERS {
    uuid id PK
    text email
  }
  PROFILES {
    uuid id PK, FK
    boolean is_admin "falso por padrão"
  }
  PROJECTS {
    uuid id PK
    text title
    text description
    text category
    jsonb image_urls "lista ordenada, a primeira é a capa"
    timestamptz created_at
    timestamptz updated_at "serve de versão"
  }
```

As fotos ficam no bucket `project-images`, em `projects/<id do projeto>/`. O banco guarda só as URLs.

## Quem pode o quê

|                                   | Visitante | Usuário comum | Administrador |
| --------------------------------- | --------- | ------------- | ------------- |
| Ler projetos e fotos              | sim       | sim           | sim           |
| Criar, alterar e excluir projetos | não       | não           | sim           |
| Enviar e apagar fotos             | não       | não           | sim           |
| Ler o próprio perfil              | não       | sim           | sim           |
| Alterar perfis pela API           | não       | não           | não           |

Projetos, perfis e envio de fotos têm teste em [`supabase/tests/rls.test.ts`](../supabase/tests/rls.test.ts), que aplica as migrations num Postgres real. A exclusão de fotos segue a mesma regra, mas não tem teste próprio.

## Camadas de proteção

```mermaid
flowchart LR
  R([Requisição]) --> P["proxy.ts<br/>esconde o painel"] --> A["adminRoute<br/>exige administrador"] --> Z["Zod<br/>valida os dados"] --> G["GRANT e RLS<br/>decidem no banco"]
  X([Chamada direta ao Supabase]) --> G
```

- **O banco decide por último.** A chave pública não é segredo por desenho do Supabase, e a versão anterior deste site a enviava ao navegador. Quem a tiver pode chamar o banco sem passar pela API.
- **RLS e GRANT fazem coisas diferentes.** RLS filtra linhas; GRANT define quais operações existem. O projeto usa os dois.
- **Sem chave de serviço.** A aplicação não usa `service_role`, que ignoraria a RLS.
- **Cookie `httpOnly` e `SameSite=Lax`.** Scripts não leem a sessão, e outros sites não a usam para escrever.
- **Privacidade.** Recomprimir a foto descarta os metadados, inclusive a localização gravada pelo celular. Vale para fotos enviadas a partir desta versão.

## O que não está coberto

- **CSP para scripts.** Exigiria um código único por requisição, e as páginas deixariam de ser estáticas. O script do VLibras vem de um domínio do governo e roda com acesso à página.
- **Limite de tentativas de login.** Vale o do próprio Supabase Auth.
- **Conteúdo real das fotos.** O bucket confere o tipo declarado e o tamanho, não os bytes. Só administradores enviam.

- **Foto excluída.** Some do site na hora, mas quem guardou o link direto da imagem pode abri-la por até uma semana, prazo do cache.

## Preparar um banco novo

1. No SQL Editor do Supabase, rode os arquivos de `supabase/migrations`, em ordem de nome.
2. Em Authentication, desligue **Allow new users to sign up**. O site não tem cadastro.
3. Crie o usuário administrador em Authentication e promova-o:

   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'pessoa@exemplo.com');
   ```

4. Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` em `.env.local` e na Vercel. Na Vercel, cadastre também `CRON_SECRET` e, se o endereço do site for outro, `NEXT_PUBLIC_SITE_URL`.

O build lê a lista de projetos, então falha se o banco estiver pausado ou sem as tabelas.

## Backup

Os dados do projeto, com o endereço de conexão de Settings, Database:

```bash
pg_dump "$SUPABASE_DB_URL" --data-only --table=public.projects --file=projetos.sql
```

As fotos não entram nesse arquivo. Baixe a pasta `projects` do bucket pelo painel do Supabase.

Para restaurar, rode `psql "$SUPABASE_DB_URL" --file=projetos.sql` com a tabela vazia e reenvie as fotos para os mesmos caminhos. Em outro projeto Supabase, aplique antes as migrations e, no fim, troque o endereço das fotos:

```sql
update public.projects set image_urls =
  replace(image_urls::text, 'https://ANTIGO.supabase.co', 'https://NOVO.supabase.co')::jsonb;
```

**Este procedimento ainda não foi ensaiado:** teste num projeto separado antes de precisar dele.
