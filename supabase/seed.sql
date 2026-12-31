-- First register an account in the app, confirm its email, then put that email below.
insert into equb_groups(name,description,contribution_amount,contribution_frequency,max_members,organizer_id,start_date)
select 'ቦሌ ቤተሰብ እቁብ','Monthly family savings',2000,'monthly',10,id,'2027-01-01' from auth.users where email='you@example.com';
insert into contributions(group_id,member_id,contribution_period,recorded_by)
select m.group_id,m.id,1,m.user_id from equb_members m join auth.users u on u.id=m.user_id where u.email='you@example.com' and m.role='organizer';
