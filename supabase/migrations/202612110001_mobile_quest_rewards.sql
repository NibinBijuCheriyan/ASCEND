-- Quest results are client supplied and remain pending until an authorized reviewer approves them.
-- This migration deliberately does not treat camera counts as cryptographic proof of exercise.

alter table public.profiles add column bonus_points bigint not null default 0 check (bonus_points >= 0);
alter table public.reward_draws drop constraint if exists reward_draws_attempt_id_key;
alter table public.reward_draws add column if not exists draw_number integer not null default 1 check (draw_number > 0);
create unique index if not exists reward_draws_attempt_number on public.reward_draws(attempt_id, draw_number);

create table if not exists public.level_milestones (
  user_id uuid not null references auth.users(id) on delete cascade,
  level integer not null check (level > 0 and level % 15 = 0),
  attempt_id uuid not null references public.quest_attempts(id),
  awarded_at timestamptz not null default now(),
  primary key (user_id, level)
);
alter table public.level_milestones enable row level security;
revoke all on public.level_milestones from anon, authenticated;
grant select on public.level_milestones to authenticated;
create policy "own milestone read" on public.level_milestones for select to authenticated using (user_id = auth.uid() or public.is_admin());

create or replace function public.level_for_xp(total_xp bigint) returns integer
language plpgsql immutable set search_path = public as $$
declare current_level integer := 1; remaining bigint := greatest(total_xp, 0);
begin
  while remaining >= 100 + current_level * 50 loop
    remaining := remaining - (100 + current_level * 50);
    current_level := current_level + 1;
  end loop;
  return current_level;
end $$;
revoke all on function public.level_for_xp(bigint) from public;

create or replace function public.claim_reward(p_reward_id text) returns public.redemptions
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); item public.rewards; balance bigint; result public.redemptions;
begin
  if me is null then raise exception 'Authentication required'; end if;
  select * into item from public.rewards where id = p_reward_id and active for update;
  if not found then raise exception 'Reward unavailable'; end if;
  select coalesce(sum(cd.points), 0) + coalesce((select bonus_points from public.profiles where id = me), 0)
    into balance from public.player_cards pc join public.card_definitions cd on cd.id = pc.card_id where pc.user_id = me;
  if balance < item.points_required then raise exception 'Not enough collection points'; end if;
  if item.inventory < 1 then raise exception 'Out of stock'; end if;
  update public.rewards set inventory = inventory - 1 where id = p_reward_id;
  insert into public.redemptions(user_id, reward_id) values(me, p_reward_id) returning * into result;
  return result;
end $$;
revoke all on function public.claim_reward(text) from public;
grant execute on function public.claim_reward(text) to authenticated;

create or replace function public.start_quest_attempt(p_quest_id text)
returns table(attempt_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); created_id uuid; started timestamptz := now();
begin
  if me is null then raise exception 'Authentication required'; end if;
  if not exists(select 1 from public.quests where id = p_quest_id and active) then raise exception 'Quest unavailable'; end if;
  update public.quest_attempts set status = 'expired', failure_reason = 'attempt_expired'
    where user_id = me and status = 'started' and started_at < started - interval '20 minutes';
  update public.quest_attempts set status = 'expired', failure_reason = 'submission_expired'
    where user_id = me and status = 'completed_pending_validation' and started_at < started - interval '24 hours';
  if (select count(*) from public.quest_attempts where user_id = me and started_at >= started - interval '24 hours') >= 20 then
    raise exception 'Daily attempt limit reached';
  end if;
  insert into public.quest_attempts(user_id, quest_id) values(me, p_quest_id) returning id into created_id;
  return query select created_id, started + interval '20 minutes';
end $$;

create or replace function public.submit_quest_attempt(p_attempt_id uuid, p_final_count integer, p_elapsed_seconds integer)
returns public.quest_attempts
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); attempt public.quest_attempts; item public.quests;
begin
  if me is null then raise exception 'Authentication required'; end if;
  if p_final_count < 0 or p_final_count > 1000 or p_elapsed_seconds < 0 then raise exception 'Invalid attempt result'; end if;
  select * into attempt from public.quest_attempts where id = p_attempt_id and user_id = me for update;
  if not found or attempt.status <> 'started' then raise exception 'Attempt unavailable'; end if;
  if attempt.started_at < now() - interval '20 minutes' then
    update public.quest_attempts set status = 'expired', failure_reason = 'attempt_expired' where id = p_attempt_id;
    raise exception 'Attempt expired';
  end if;
  select * into item from public.quests where id = attempt.quest_id and active;
  if not found or p_elapsed_seconds > item.time_limit_seconds then raise exception 'Invalid elapsed time'; end if;
  if p_final_count < item.target then raise exception 'Quest target not reached'; end if;
  if item.unit = 'sec' and p_elapsed_seconds < p_final_count then raise exception 'Elapsed time does not support the reported hold'; end if;
  update public.quest_attempts set status = 'completed_pending_validation', completed_at = now(), final_count = p_final_count,
    elapsed_seconds = p_elapsed_seconds, verification_method = 'client_report_pending_review'
    where id = p_attempt_id returning * into attempt;
  return attempt;
end $$;

create or replace function public.grant_attempt_card(p_attempt_id uuid, p_user_id uuid, p_draw_number integer)
returns void language plpgsql security definer set search_path = public as $$
declare chosen_rarity public.rarity; chosen_card public.card_definitions; draw_id uuid;
begin
  select rarity into chosen_rarity from public.rarity_config where active and weight_bps > 0
    order by -ln(greatest(random(), 0.000001)) / weight_bps limit 1;
  if chosen_rarity is null then raise exception 'Card odds are not configured'; end if;
  select * into chosen_card from public.card_definitions where active and rarity = chosen_rarity order by random() limit 1;
  if not found then raise exception 'No active card for selected rarity'; end if;
  insert into public.reward_draws(attempt_id, user_id, card_id, draw_number)
    values(p_attempt_id, p_user_id, chosen_card.id, p_draw_number) returning id into draw_id;
  insert into public.player_cards(user_id, card_id, draw_id) values(p_user_id, chosen_card.id, draw_id);
end $$;

create or replace function public.approve_quest_attempt(p_attempt_id uuid)
returns public.quest_attempts
language plpgsql security definer set search_path = public as $$
declare attempt public.quest_attempts; item public.quests; prior_xp bigint; next_xp bigint; old_level integer; new_level integer; milestone integer; draw_number integer := 1;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select * into attempt from public.quest_attempts where id = p_attempt_id for update;
  if not found then raise exception 'Attempt not found'; end if;
  if attempt.status = 'approved' and attempt.rewarded_at is not null then return attempt; end if;
  if attempt.status <> 'completed_pending_validation' or attempt.completed_at < now() - interval '24 hours' then raise exception 'Attempt is not eligible for review'; end if;
  select * into item from public.quests where id = attempt.quest_id;
  select xp_total into prior_xp from public.profiles where id = attempt.user_id for update;
  if prior_xp is null then raise exception 'Player profile not found'; end if;
  next_xp := prior_xp + item.xp_reward; old_level := public.level_for_xp(prior_xp); new_level := public.level_for_xp(next_xp);

  update public.quest_attempts set status = 'approved', rewarded_at = now() where id = p_attempt_id returning * into attempt;
  insert into public.xp_transactions(user_id, amount, source, attempt_id) values(attempt.user_id, item.xp_reward, 'quest', p_attempt_id);
  insert into public.coin_transactions(user_id, amount, source, attempt_id) values(attempt.user_id, item.coin_reward, 'quest', p_attempt_id);
  update public.profiles set xp_total = next_xp, coin_balance = coin_balance + item.coin_reward, updated_at = now() where id = attempt.user_id;

  if item.card_eligible then
    perform public.grant_attempt_card(p_attempt_id, attempt.user_id, draw_number);
    draw_number := draw_number + 1;
  end if;
  for milestone in (old_level + 1)..new_level loop
    if milestone % 15 = 0 then
      insert into public.level_milestones(user_id, level, attempt_id) values(attempt.user_id, milestone, p_attempt_id) on conflict do nothing;
      if found then
        update public.profiles set bonus_points = bonus_points + 200 where id = attempt.user_id;
        perform public.grant_attempt_card(p_attempt_id, attempt.user_id, draw_number);
        draw_number := draw_number + 1;
      end if;
    end if;
  end loop;
  return attempt;
end $$;

revoke all on function public.start_quest_attempt(text) from public;
revoke all on function public.submit_quest_attempt(uuid, integer, integer) from public;
revoke all on function public.grant_attempt_card(uuid, uuid, integer) from public;
revoke all on function public.approve_quest_attempt(uuid) from public;
grant execute on function public.start_quest_attempt(text) to authenticated;
grant execute on function public.submit_quest_attempt(uuid, integer, integer) to authenticated;
grant execute on function public.approve_quest_attempt(uuid) to authenticated;
revoke insert on public.quest_attempts from authenticated;
