-- Run after 001. Closes direct writes and adds the payout cycle.
revoke insert,update,delete on payouts,transactions,equb_members from anon,authenticated;
drop policy o_write on payouts;
revoke insert,update,delete on contributions from anon,authenticated;
grant insert(group_id,member_id,contribution_period,recorded_by,notes) on contributions to authenticated;
revoke update on profiles,equb_groups from anon,authenticated;
grant update(full_name,phone_number,preferred_language) on profiles to authenticated;
grant update(name,description) on equb_groups to authenticated;
alter table contributions add check(payment_status in('pending','verified'));
alter table payouts add check(payout_status in('scheduled','completed')), add check(payout_position>0);
create index on transactions(group_id,created_at desc);

create function touch() returns trigger language plpgsql set search_path=public as $$begin new.updated_at=now();return new;end$$;
create trigger touch_profile before update on profiles for each row execute function touch();
create trigger touch_group before update on equb_groups for each row execute function touch();

create function lock_roster() returns trigger language plpgsql security definer set search_path=public as $$begin
perform 1 from equb_groups where id=new.group_id for update;
if exists(select 1 from payouts where group_id=new.group_id) then raise exception 'rotation already set';end if;return new;end$$;
create trigger roster_lock before insert on equb_members for each row execute function lock_roster();

create function schedule_payouts(p_group uuid) returns void language plpgsql security definer set search_path=public as $$
declare g equb_groups; n int;
begin
if not has_role(p_group,'{organizer}') then raise exception 'not allowed';end if;
select * into g from equb_groups where id=p_group for update;
select count(*) into n from equb_members where group_id=p_group;
if n<2 then raise exception 'need two members';end if;
insert into payouts(group_id,recipient_id,payout_amount,payout_position,scheduled_date)
select p_group,id,g.contribution_amount*n,pos,
 (g.start_date+(pos-1)*case g.contribution_frequency when 'weekly' then interval '1 week' else interval '1 month' end)::date
from (select id,row_number() over(order by joined_at,id)::int pos from equb_members where group_id=p_group) m;
end$$;

create function mark_paid(p_payout uuid) returns void language plpgsql security definer set search_path=public as $$
declare p payouts;
begin
select * into p from payouts where id=p_payout for update;
if p.id is null or not has_role(p.group_id,'{organizer}') or p.payout_status<>'scheduled' then raise exception 'not allowed';end if;
if (select count(*) from contributions where group_id=p.group_id and contribution_period=p.payout_position and payment_status='verified')
 < (select count(*) from equb_members where group_id=p.group_id) then raise exception 'contributions missing';end if;
update payouts set payout_status='completed',actual_date=current_date where id=p.id;
insert into transactions(group_id,transaction_type,amount,reference_id) values(p.group_id,'payout',p.payout_amount,p.id);
end$$;

revoke execute on function new_user(),new_group(),set_amount(),log_contribution(),touch(),lock_roster() from public,anon,authenticated;
revoke execute on function has_role(uuid,text[]),add_member(uuid,text,text),schedule_payouts(uuid),mark_paid(uuid) from public,anon;
grant execute on function has_role(uuid,text[]),add_member(uuid,text,text),schedule_payouts(uuid),mark_paid(uuid) to authenticated;
