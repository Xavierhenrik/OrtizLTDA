# 3. Foto comprimida no navegador

**Aceita em 23/12/2026**

## Contexto

Uma foto de celular passa facilmente de 4 MB, e a Vercel recusa requisições acima de 4,5 MB antes de o código rodar. O site nunca mostra uma foto com mais de 2000 px.

## Decisão

O painel reduz cada foto para no máximo 2000 px em WebP e só então envia, em lotes de até 8 fotos ou 4 MB.

## Alternativas

- **Enviar direto do navegador para o Storage, com URL assinada:** elimina o limite, mas guardaria originais enormes e criaria uma segunda etapa para registrar as URLs. É o caminho se um dia o original precisar ser preservado.
- **Comprimir no servidor:** o limite de 4,5 MB vem antes.

## Consequências

- O original não é guardado.
- Foto que o navegador não decodifica (HEIC fora do Safari, por exemplo) é recusada com uma mensagem que diz qual é.
- Os metadados somem, inclusive a localização.
