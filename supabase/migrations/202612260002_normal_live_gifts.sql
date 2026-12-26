-- Normál LIVE ajándékok (Ákos jóváhagyásával, 2026-12-26).
-- Csak LIVE adásban küldhetők a meglévő send_gift RPC-n keresztül;
-- a név és az ár a felületen az ajándék képe alatt szerepel.
insert into public.gifts(id,name,emoji,coin_cost,active,sort_order,rarity) values
  ('neon-rozsa','Neon Rózsa','🌹',5,true,-80,'basic'),
  ('csillagpor-kave','Csillagpor Kávé','☕',10,true,-70,'basic'),
  ('holdfeny-lufi','Holdfény Lufi','🌙',15,true,-60,'basic'),
  ('szivfeny','Szívfény','💜',20,true,-50,'basic'),
  ('tapsvihar','Tapsvihar','👏',25,true,-40,'basic'),
  ('konfetti-agyu','Konfetti Ágyú','🎉',30,true,-30,'basic'),
  ('neon-mikrofon','Neon Mikrofon','🎤',40,true,-20,'basic'),
  ('fenykorona','Fénykorona','👑',50,true,-10,'basic')
on conflict (id) do update set
  name=excluded.name, emoji=excluded.emoji, coin_cost=excluded.coin_cost,
  active=true, sort_order=excluded.sort_order, rarity=excluded.rarity;
