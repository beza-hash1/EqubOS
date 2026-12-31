create table profiles(id uuid primary key references auth.users on delete cascade,full_name text not null,phone_number text,avatar_url text,preferred_language text not null default 'en' check(preferred_language in('en','am')),created_at timestamptz default now(),updated_at timestamptz default now());
create table equb_groups(id uuid primary key default gen_random_uuid(),name text not null,description text not null default '',contribution_amount numeric(12,2) not null check(contribution_amount>0),currency text not null default 'ETB',contribution_frequency text not null check(contribution_frequency in('weekly','monthly')),max_members int not null check(max_members>1),organizer_id uuid not null references profiles,start_date date not null,status text not null default 'active',created_at timestamptz default now(),updated_at timestamptz default now());
create table equb_members(id uuid primary key default gen_random_uuid(),group_id uuid not null references equb_groups on delete cascade,user_id uuid not null references profiles,role text not null default 'member' check(role in('organizer','treasurer','member')),membership_status text not null default 'active',joined_at timestamptz default now(),unique(group_id,user_id),unique(id,group_id));
create table contributions(id uuid primary key default gen_random_uuid(),group_id uuid not null,member_id uuid not null,amount numeric(12,2) not null,contribution_period int not null check(contribution_period>0),contribution_date date default current_date,payment_status text not null default 'verified',recorded_by uuid not null references profiles,notes text,created_at timestamptz default now(),unique(member_id,contribution_period),foreign key(member_id,group_id) references equb_members(id,group_id));
create table payouts(id uuid primary key default gen_random_uuid(),group_id uuid not null references equb_groups,recipient_id uuid not null,payout_amount numeric(14,2) not null check(payout_amount>0),payout_position int not null,scheduled_date date not null,actual_date date,payout_status text not null default 'scheduled',created_at timestamptz default now(),unique(group_id,payout_position),unique(group_id,recipient_id),foreign key(recipient_id,group_id) references equb_members(id,group_id));
create table transactions(id uuid primary key default gen_random_uuid(),group_id uuid not null references equb_groups,transaction_type text not null check(transaction_type in('contribution','payout')),amount numeric(14,2) not null,description text,reference_id uuid unique,created_at timestamptz default now());
create table notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles,title text not null,message text not null,notification_type text not null,is_read boolean not null default false,created_at timestamptz default now());
create table group_announcements(id uuid primary key default gen_random_uuid(),group_id uuid not null references equb_groups,author_id uuid not null references profiles,title text not null,content text not null,created_at timestamptz default now());
create index on equb_members(user_id);
create index on contributions(group_id);

-- security definer avoids RLS recursion when a policy reads equb_members
create function has_role(g uuid,roles text[] default '{organizer,treasurer,member}') returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from equb_members where group_id=g and user_id=auth.uid() and role=any(roles) and membership_status='active')$$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin
insert into profiles(id,full_name,phone_number,preferred_language) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.raw_user_meta_data->>'phone_number',coalesce(new.raw_user_meta_data->>'preferred_language','en'));return new;end$$;
create trigger on_user after insert on auth.users for each row execute function new_user();

create function new_group() returns trigger language plpgsql security definer set search_path=public as $$begin
insert into equb_members(group_id,user_id,role) values(new.id,new.organizer_id,'organizer');return new;end$$;
create trigger on_group after insert on equb_groups for each row execute function new_group();

create function add_member(p_group uuid,p_email text,p_role text) returns void language plpgsql security definer set search_path=public as $$
declare u uuid; cap int;
begin
if not has_role(p_group,'{organizer}') or p_role not in('member','treasurer') then raise exception 'not allowed';end if;
select max_members into cap from equb_groups where id=p_group for update;
if (select count(*) from equb_members where group_id=p_group)>=cap then raise exception 'group full';end if;
select id into u from auth.users where lower(email)=lower(p_email) and email_confirmed_at is not null;
if u is null then raise exception 'no such user';end if;
insert into equb_members(group_id,user_id,role) values(p_group,u,p_role);
end$$;

create function set_amount() returns trigger language plpgsql security definer set search_path=public as $$begin
select contribution_amount into new.amount from equb_groups where id=new.group_id;return new;end$$;
create trigger before_contribution before insert on contributions for each row execute function set_amount();
create function log_contribution() returns trigger language plpgsql security definer set search_path=public as $$begin
insert into transactions(group_id,transaction_type,amount,reference_id) values(new.group_id,'contribution',new.amount,new.id);return new;end$$;
create trigger after_contribution after insert on contributions for each row execute function log_contribution();

do $$declare t text;begin foreach t in array array['profiles','equb_groups','equb_members','contributions','payouts','transactions','notifications','group_announcements'] loop execute format('alter table %I enable row level security',t);end loop;end$$;
create policy p_read on profiles for select using(id=auth.uid() or exists(select 1 from equb_members m where m.user_id=profiles.id and has_role(m.group_id)));
create policy p_upd on profiles for update using(id=auth.uid()) with check(id=auth.uid());
create policy g_read on equb_groups for select using(organizer_id=auth.uid() or has_role(id));
create policy g_ins on equb_groups for insert with check(organizer_id=auth.uid());
create policy g_upd on equb_groups for update using(organizer_id=auth.uid()) with check(organizer_id=auth.uid());
-- no write policies on equb_members: roles change only through add_member
create policy m_read on equb_members for select using(has_role(group_id));
create policy c_read on contributions for select using(has_role(group_id,'{organizer,treasurer}') or exists(select 1 from equb_members m where m.id=member_id and m.user_id=auth.uid()));
create policy c_ins on contributions for insert with check(has_role(group_id,'{organizer,treasurer}') and recorded_by=auth.uid());
create policy o_read on payouts for select using(has_role(group_id));
create policy o_write on payouts for all using(has_role(group_id,'{organizer}')) with check(has_role(group_id,'{organizer}'));
create policy t_read on transactions for select using(has_role(group_id,'{organizer,treasurer}'));
create policy n_read on notifications for select using(user_id=auth.uid());
create policy n_upd on notifications for update using(user_id=auth.uid());
revoke update on notifications from authenticated;
grant update(is_read) on notifications to authenticated;
create policy a_read on group_announcements for select using(has_role(group_id));
create policy a_ins on group_announcements for insert with check(has_role(group_id,'{organizer}') and author_id=auth.uid());
