create extension if not exists pgcrypto;

create type public.app_role as enum ('player','admin');
create type public.attempt_status as enum ('started','completed_pending_validation','approved','rejected','expired','cancelled');
create type public.rarity as enum ('Common','Rare','Epic','Legendary','Mythic');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-zA-Z0-9_]{3,20}$'),
  display_name text not null default 'Hunter', avatar_key text not null default 'astronaut',
  leaderboard_visible boolean not null default true, xp_total bigint not null default 0 check (xp_total >= 0),
  coin_balance bigint not null default 0 check (coin_balance >= 0), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index profiles_username_lower on public.profiles (lower(username));
create table public.user_roles (user_id uuid primary key references auth.users(id) on delete cascade, role public.app_role not null default 'player', granted_at timestamptz not null default now());
create table public.events (id uuid primary key default gen_random_uuid(), name text not null, starts_at timestamptz, ends_at timestamptz, active boolean not null default false, created_at timestamptz not null default now());
create table public.quests (
 id text primary key, event_id uuid references public.events(id), title text not null, category text not null, exercise text not null check (exercise in ('squat','pushup','plank','fist','curl')),
 target integer not null check(target>0), unit text not null check(unit in ('reps','sec')), time_limit_seconds integer not null check(time_limit_seconds>0),
 xp_reward integer not null check(xp_reward>=0), coin_reward integer not null check(coin_reward>=0), card_eligible boolean not null default true,
 difficulty text not null, description text not null, beginner_alternative text not null, active boolean not null default true, created_at timestamptz not null default now()
);
create table public.quest_attempts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, quest_id text not null references public.quests(id),
 status public.attempt_status not null default 'started', started_at timestamptz not null default now(), completed_at timestamptz,
 final_count integer, elapsed_seconds integer, verification_method text not null default 'camera_assisted_client', detector_version text,
 session_nonce_hash text not null default encode(gen_random_bytes(32),'hex'), failure_reason text, rewarded_at timestamptz,
 check(final_count is null or final_count>=0), check(elapsed_seconds is null or elapsed_seconds>=0)
);
create index quest_attempts_user_time on public.quest_attempts(user_id,started_at desc);
create table public.xp_transactions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,amount integer not null,source text not null,attempt_id uuid unique references public.quest_attempts(id),created_at timestamptz not null default now());
create table public.coin_transactions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,amount integer not null,source text not null,attempt_id uuid unique references public.quest_attempts(id),created_at timestamptz not null default now());
create table public.card_definitions(id text primary key,name text not null,description text not null,rarity public.rarity not null,points integer not null check(points>0),set_name text not null,icon text not null,active boolean not null default true);
create table public.rarity_config(rarity public.rarity primary key,weight_bps integer not null check(weight_bps between 0 and 10000),active boolean not null default true);
create table public.reward_draws(id uuid primary key default gen_random_uuid(),attempt_id uuid not null unique references public.quest_attempts(id),user_id uuid not null references auth.users(id) on delete cascade,card_id text not null references public.card_definitions(id),created_at timestamptz not null default now());
create table public.player_cards(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,card_id text not null references public.card_definitions(id),draw_id uuid not null unique references public.reward_draws(id),created_at timestamptz not null default now());
create index player_cards_user on public.player_cards(user_id,card_id);
create table public.rewards(id text primary key,title text not null,description text not null,points_required integer not null check(points_required>=0),inventory integer not null check(inventory>=0),active boolean not null default true);
create table public.redemptions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,reward_id text not null references public.rewards(id),status text not null default 'reserved' check(status in ('reserved','fulfilled','cancelled')),reference text not null unique default upper(substr(encode(gen_random_bytes(8),'hex'),1,10)),created_at timestamptz not null default now(),fulfilled_at timestamptz);
create table public.admin_audit_logs(id uuid primary key default gen_random_uuid(),actor_id uuid not null references auth.users(id),action text not null,target_type text not null,target_id text,metadata jsonb not null default '{}',created_at timestamptz not null default now());

create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin') $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare alias_name text;
begin
 alias_name := coalesce(nullif(new.raw_user_meta_data->>'username',''), 'hunter_'||substr(new.id::text,1,8));
 insert into public.profiles(id,username,display_name) values(new.id,alias_name,coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Hunter'));
 insert into public.user_roles(user_id,role) values(new.id,'player');
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create function public.claim_reward(p_reward_id text) returns public.redemptions language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); item public.rewards; balance integer; result public.redemptions;
begin
 if me is null then raise exception 'Authentication required'; end if;
 select * into item from public.rewards where id=p_reward_id and active for update;
 if not found then raise exception 'Reward unavailable'; end if;
 select coalesce(sum(cd.points),0) into balance from public.player_cards pc join public.card_definitions cd on cd.id=pc.card_id where pc.user_id=me;
 if balance < item.points_required then raise exception 'Not enough collection points'; end if;
 if item.inventory < 1 then raise exception 'Out of stock'; end if;
 update public.rewards set inventory=inventory-1 where id=p_reward_id;
 insert into public.redemptions(user_id,reward_id) values(me,p_reward_id) returning * into result;
 return result;
end $$;
revoke all on function public.claim_reward(text) from public;
grant execute on function public.claim_reward(text) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.events enable row level security;
alter table public.quests enable row level security;
alter table public.quest_attempts enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.card_definitions enable row level security;
alter table public.rarity_config enable row level security;
alter table public.reward_draws enable row level security;
alter table public.player_cards enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Supabase grants table access by default in many projects. Explicitly remove broad write grants.
revoke all on public.profiles,public.user_roles,public.events,public.quests,public.quest_attempts,public.xp_transactions,public.coin_transactions,public.card_definitions,public.rarity_config,public.reward_draws,public.player_cards,public.rewards,public.redemptions,public.admin_audit_logs from anon,authenticated;
grant select on public.profiles,public.user_roles,public.events,public.quests,public.quest_attempts,public.xp_transactions,public.coin_transactions,public.card_definitions,public.rarity_config,public.reward_draws,public.player_cards,public.rewards,public.redemptions,public.admin_audit_logs to authenticated;
grant update(username,display_name,avatar_key,leaderboard_visible,updated_at) on public.profiles to authenticated;
grant insert(user_id,quest_id) on public.quest_attempts to authenticated;
grant execute on function public.claim_reward(text) to authenticated;

create policy "profiles public aliases" on public.profiles for select to authenticated using (leaderboard_visible or id=auth.uid() or public.is_admin());
create policy "profiles update own" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "roles self read" on public.user_roles for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "active events read" on public.events for select to authenticated using(active or public.is_admin());
create policy "active quests read" on public.quests for select to authenticated using(active or public.is_admin());
create policy "attempts own read" on public.quest_attempts for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "attempts own insert" on public.quest_attempts for insert to authenticated with check(user_id=auth.uid() and status='started');
create policy "cards catalog read" on public.card_definitions for select to authenticated using(active or public.is_admin());
create policy "rarity odds read" on public.rarity_config for select to authenticated using(active or public.is_admin());
create policy "own draws read" on public.reward_draws for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "own cards read" on public.player_cards for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "active rewards read" on public.rewards for select to authenticated using(active or public.is_admin());
create policy "own redemptions read" on public.redemptions for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "admin audit read" on public.admin_audit_logs for select to authenticated using(public.is_admin());
create policy "admin audit insert" on public.admin_audit_logs for insert to authenticated with check(public.is_admin() and actor_id=auth.uid());
create policy "xp own read" on public.xp_transactions for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "coins own read" on public.coin_transactions for select to authenticated using(user_id=auth.uid() or public.is_admin());

-- Only this migration owner / trusted admin bootstrap can grant roles. Never expose this table for player updates.
insert into public.events(id,name,active) values('11111111-1111-4111-8111-111111111111','First Light Season',true);
insert into public.quests(id,event_id,title,category,exercise,target,unit,time_limit_seconds,xp_reward,coin_reward,card_eligible,difficulty,description,beginner_alternative) values
('first-steps','11111111-1111-4111-8111-111111111111','First Steps','Strength','squat',10,'reps',60,150,35,true,'Beginner','Build a steady rhythm with ten controlled squats.','Use a chair for support and squat only as far as comfortable.'),
('iron-arms','11111111-1111-4111-8111-111111111111','Iron Arms','Strength','pushup',8,'reps',90,180,40,true,'Beginner','Complete eight push-ups at a controlled pace.','Wall or elevated push-ups are an accessible variation.'),
('core-trial','11111111-1111-4111-8111-111111111111','Core Trial','Endurance','plank',20,'sec',45,160,35,true,'Beginner','Hold a comfortable plank for twenty seconds.','Knee plank is a supported option.'),
('warrior-trial','11111111-1111-4111-8111-111111111111','Warrior Trial','Strength','squat',15,'reps',75,220,50,true,'Standard','Complete fifteen controlled squats.','Choose a supported squat and rest if needed.'),
('endurance-trial','11111111-1111-4111-8111-111111111111','Endurance Trial','Endurance','plank',30,'sec',60,240,55,true,'Standard','Hold a steady plank for thirty seconds.','Break early if needed; the quest can be retried.'),
('steady-climber','11111111-1111-4111-8111-111111111111','Steady Climber','Consistency','squat',8,'reps',60,130,30,true,'Beginner','A short movement break with eight smooth squats.','Use a chair for balance or reduce depth.'),
('spark-session','11111111-1111-4111-8111-111111111111','Spark Session','Cardio','squat',12,'reps',70,190,45,true,'Standard','Keep a comfortable pace through twelve squats.','Pause between repetitions as needed.'),
('mobility-window','11111111-1111-4111-8111-111111111111','Mobility Window','Flexibility','plank',15,'sec',40,120,25,false,'Beginner','Practice a short, supported core hold.','Knee plank or standing wall brace.'),
('silver-line','11111111-1111-4111-8111-111111111111','Silver Line','Strength','pushup',5,'reps',75,170,38,true,'Beginner','Complete five deliberate push-ups in any approved variation.','Wall, counter, or knee push-ups.'),
('daily-awakening','11111111-1111-4111-8111-111111111111','Daily Awakening','Consistency','squat',6,'reps',50,100,20,false,'Beginner','Start with six easy bodyweight squats.','Supported sit-to-stands.'),
('blue-hour','11111111-1111-4111-8111-111111111111','Blue Hour','Special','plank',25,'sec',55,210,48,true,'Standard','A calm twenty-five second core challenge.','Use a supported knee plank.'),
('return-to-form','11111111-1111-4111-8111-111111111111','Return to Form','Strength','pushup',6,'reps',85,160,35,true,'Beginner','Move through six controlled push-ups.','Wall or elevated push-ups.'),
('fist-of-first-light','11111111-1111-4111-8111-111111111111','Fist of First Light','Mobility','fist',10,'reps',60,130,28,true,'Beginner','Open one hand wide, gently close it into a fist, then open it again. Repeat ten times at a comfortable pace.','Pause between repetitions and keep the movement gentle. Do not force your fingers.'),
('arms-of-ascension','11111111-1111-4111-8111-111111111111','Arms of Ascension','Strength','curl',10,'reps',60,150,32,true,'Beginner','Complete ten slow bicep curls. Keep your upper arm steady and turn slightly sideways so your shoulder, elbow, and wrist stay visible.','Try seated curls without weights, using a small comfortable range of motion.');
insert into public.rarity_config values ('Common',5500,true),('Rare',2500,true),('Epic',1300,true),('Legendary',600,true),('Mythic',100,true);
insert into public.card_definitions(id,name,description,rarity,points,set_name,icon) values
('card-1','Dawn Sentinel','A small sign of steady effort.','Common',1,'First Light','✦'),('card-2','Azure Warden','A dependable companion for the next climb.','Common',1,'First Light','◈'),('card-3','Cinder Scout','A small sign of steady effort.','Common',1,'First Light','❖'),('card-4','Moonlit Runner','A small sign of steady effort.','Common',1,'First Light','✧'),('card-5','Ironwood Guardian','A small sign of steady effort.','Common',1,'First Light','☼'),('card-6','Storm Herald','A small sign of steady effort.','Common',1,'First Light','⬡'),('card-7','Quiet Current','A small sign of steady effort.','Common',1,'First Light','✦'),('card-8','Ember Keeper','A small sign of steady effort.','Common',1,'First Light','◈'),('card-9','Frostbound Guide','A small sign of steady effort.','Common',1,'First Light','❖'),('card-10','Solar Wayfinder','A small sign of steady effort.','Common',1,'First Light','✧'),('card-11','Nightglass Archer','A rare spark from the first expedition.','Rare',3,'First Light','☼'),('card-12','Verdant Pilgrim','A rare spark from the first expedition.','Rare',3,'First Light','⬡'),('card-13','Crystal Vanguard','A rare spark from the first expedition.','Rare',3,'First Light','✦'),('card-14','Dusk Cartographer','A rare spark from the first expedition.','Rare',3,'First Light','◈'),('card-15','Thunder Bloom','A rare spark from the first expedition.','Rare',3,'First Light','❖'),('card-16','Starforged Aid','A rare expedition keepsake.','Epic',7,'First Light','✧'),('card-17','Mistral Adept','A rare expedition keepsake.','Epic',7,'First Light','☼'),('card-18','Golden Compass','A rare expedition keepsake.','Epic',7,'First Light','⬡'),('card-19','Echo of Spring','A remarkable-run keepsake.','Legendary',15,'First Light','✦'),('card-20','Astral Beacon','A mythic symbol of persistence.','Mythic',30,'First Light','◈');
insert into public.rewards(id,title,description,points_required,inventory) values('bronze-kit','Bronze Event Kit','Small event keepsake.',20,14),('bottle','Trail Water Bottle','Reusable event water bottle.',50,8),('gold-pass','Gold Milestone Pack','Premium event pack.',100,4),('legendary','Legendary Hunter Pin','Limited collector pin.',200,2),('sticker','Ascend Sticker Set','Original event sticker set.',10,25);
