create table public.items(user_id uuid not null default auth.uid() references auth.users on delete cascade, id text not null, data jsonb not null, updated bigint not null, primary key(user_id,id));
alter table public.items enable row level security;
create policy own on public.items for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
grant select,insert,update,delete on public.items to authenticated;
insert into storage.buckets(id,name,public) values('books','books',false);
create policy files on storage.objects for all to authenticated using (bucket_id='books' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='books' and (storage.foldername(name))[1]=auth.uid()::text);
