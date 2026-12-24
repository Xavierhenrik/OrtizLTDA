# 2. Permissão no banco, não só na API

**Aceita em 23/12/2026**

## Contexto

O Supabase expõe o Postgres por HTTP, e a chave pública não é tratada como segredo: a versão anterior deste site a enviava ao navegador. Uma verificação feita só na API pode ser contornada chamando o banco direto.

## Decisão

A regra de quem escreve vive no Postgres, com RLS e GRANT. A API repete a verificação para responder com uma mensagem clara, e não como única barreira. O servidor usa a sessão do próprio administrador, nunca a chave de serviço.

## Alternativas

- **Chave de serviço no servidor, com regra só na API:** mais simples de escrever, mas um único descuido numa rota abriria o banco inteiro.
- **Só RLS:** seguro, mas o usuário veria erros crus do Postgres.

## Consequências

- A regra existe em dois lugares e precisa mudar nos dois.
- O teste de permissão tem de rodar em Postgres de verdade: um banco simulado não executa RLS.
