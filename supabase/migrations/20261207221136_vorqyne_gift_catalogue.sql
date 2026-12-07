-- VORQYNE core gift catalogue: original names and rarity groups.
alter table public.gifts
  add column if not exists rarity text not null default 'basic';

alter table public.gifts
  drop constraint if exists gifts_rarity_check;
alter table public.gifts
  add constraint gifts_rarity_check
  check (rarity in ('basic','premium','epic','legendary','mythic'));

-- Retire the borrowed/placeholder catalogue, including Galaxy.
update public.gifts set active = false
where id in ('rose','heart','crystal','car','rocket','castle','phoenix','galaxy');

insert into public.gifts(id,name,emoji,coin_cost,active,sort_order,rarity) values
  ('aether','AETHER','🔮',120,true,1,'premium'),
  ('prisma','PRISMA','💠',250,true,2,'premium'),
  ('ignis','IGNIS','🔥',900,true,3,'epic'),
  ('velocity','VELOCITY','✦',1800,true,4,'epic'),
  ('noctis','NOCTIS','🐺',5000,true,5,'legendary'),
  ('nexus','NEXUS','◈',9000,true,6,'legendary')
on conflict (id) do update set
  name=excluded.name, emoji=excluded.emoji, coin_cost=excluded.coin_cost,
  active=true, sort_order=excluded.sort_order, rarity=excluded.rarity;
