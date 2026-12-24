-- Perfis passam a ser somente leitura pela API. A promoção de admin continua sendo feita
-- pelo SQL Editor, e a criação do perfil pelo trigger handle_new_user (security definer).
--
-- RLS filtra LINHAS; quem limita operação e coluna é GRANT/REVOKE. Por isso os dois aparecem aqui.

drop policy if exists "profiles_update_own" on public.profiles;

revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

-- Projetos Supabase recentes não expõem tabelas novas à API sem GRANT explícito.
-- As policies de RLS continuam decidindo quem pode escrever.
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
