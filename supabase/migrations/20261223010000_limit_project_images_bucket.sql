-- O painel recomprime toda foto para WebP (ou JPEG) antes do envio, com teto de 4 MB por arquivo.
-- O limite no bucket vale para qualquer caminho de escrita, não só para a tela.
-- Confere o tipo DECLARADO no envio, não os bytes. Arquivos já gravados não são afetados.

update storage.buckets
set
  file_size_limit = 4194304,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id = 'project-images';
