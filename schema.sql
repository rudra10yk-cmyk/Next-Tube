create table profiles(id uuid primary key references auth.users on delete cascade, username text unique not null check(char_length(username) between 3 and 30), bio text default '' check(char_length(bio)<=300), is_admin boolean not null default false, banned boolean not null default false);
create table channels(id uuid primary key default gen_random_uuid(), owner uuid unique not null default auth.uid() references profiles on delete cascade, name text not null check(char_length(name) between 3 and 50), about text default '');
create table videos(id uuid primary key default gen_random_uuid(), channel_id uuid not null references channels on delete cascade, title text not null check(char_length(title) between 1 and 100), description text default '', path text not null, views int not null default 0, hidden boolean not null default false, created_at timestamptz not null default now());
create table likes(user_id uuid default auth.uid() references profiles on delete cascade, video_id uuid references videos on delete cascade, primary key(user_id,video_id));
create table comments(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references profiles on delete cascade, video_id uuid not null references videos on delete cascade, body text not null check(char_length(body) between 1 and 1000), created_at timestamptz default now());
create table subscriptions(user_id uuid default auth.uid() references profiles on delete cascade, channel_id uuid references channels on delete cascade, primary key(user_id,channel_id));
create table reports(id uuid primary key default gen_random_uuid(), user_id uuid default auth.uid() references profiles on delete cascade, video_id uuid not null references videos on delete cascade, reason text not null check(char_length(reason) between 3 and 500), resolved boolean not null default false, created_at timestamptz default now());

create function is_admin() returns boolean language sql security definer set search_path=public as $$select exists(select 1 from profiles where id=auth.uid() and is_admin and not banned)$$;
create function ok() returns boolean language sql security definer set search_path=public as $$select exists(select 1 from profiles where id=auth.uid() and not banned)$$;
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id,username) values(new.id,'user_'||substr(replace(new.id::text,'-',''),1,12)); return new; end$$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
create function add_view(v uuid) returns void language sql security definer set search_path=public as $$update videos set views=views+1 where id=v and not hidden$$;
create function sub_count(c uuid) returns bigint language sql security definer set search_path=public as $$select count(*) from subscriptions where channel_id=c$$;
create function moderate(kind text, target uuid, val boolean) returns void language plpgsql security definer set search_path=public as $$begin
 if not is_admin() then raise exception 'Admins only'; end if;
 if kind='video' then update videos set hidden=val where id=target;
 elsif kind='user' then update profiles set banned=val where id=target and not is_admin;
 elsif kind='report' then update reports set resolved=val where id=target; end if; end$$;

alter table profiles enable row level security; alter table channels enable row level security; alter table videos enable row level security; alter table likes enable row level security; alter table comments enable row level security; alter table subscriptions enable row level security; alter table reports enable row level security;
revoke all on profiles,channels,videos,likes,comments,subscriptions,reports from anon,authenticated;
grant select on profiles,channels,videos,likes,comments to anon,authenticated;
grant select on subscriptions,reports to authenticated;
grant update(username,bio) on profiles to authenticated;
grant insert(name,about), update(name,about) on channels to authenticated;
grant insert(channel_id,title,description,path), delete on videos to authenticated;
grant insert(video_id), delete on likes to authenticated;
grant insert(video_id,body), delete on comments to authenticated;
grant insert(channel_id), delete on subscriptions to authenticated;
grant insert(video_id,reason) on reports to authenticated;

create policy a on profiles for select using(true);
create policy b on profiles for update using(id=auth.uid() and ok());
create policy a on channels for select using(true);
create policy b on channels for insert with check(owner=auth.uid() and ok());
create policy c on channels for update using(owner=auth.uid() and ok());
create policy a on videos for select using(not hidden or is_admin() or exists(select 1 from channels c where c.id=channel_id and c.owner=auth.uid()));
create policy b on videos for insert with check(ok() and path like auth.uid()::text||'/%' and exists(select 1 from channels c where c.id=channel_id and c.owner=auth.uid()));
create policy c on videos for delete using(is_admin() or exists(select 1 from channels c where c.id=channel_id and c.owner=auth.uid()));
create policy a on likes for select using(true);
create policy b on likes for insert with check(user_id=auth.uid() and ok());
create policy c on likes for delete using(user_id=auth.uid());
create policy a on comments for select using(exists(select 1 from videos v where v.id=video_id));
create policy b on comments for insert with check(user_id=auth.uid() and ok());
create policy c on comments for delete using(user_id=auth.uid() or is_admin());
create policy a on subscriptions for select using(user_id=auth.uid());
create policy b on subscriptions for insert with check(user_id=auth.uid() and ok());
create policy c on subscriptions for delete using(user_id=auth.uid());
create policy a on reports for select using(is_admin());
create policy b on reports for insert with check(user_id=auth.uid() and ok());

create view feed with (security_invoker=true) as select v.*, c.name channel, (select count(*) from likes l where l.video_id=v.id) likes,
 (v.views + 5*(select count(*) from likes l where l.video_id=v.id) + 10*(select count(*) from comments m where m.video_id=v.id)) / power(extract(epoch from now()-v.created_at)/3600+2, 1.3) score
 from videos v join channels c on c.id=v.channel_id;
grant select on feed to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('videos','videos',true,52428800,array['video/mp4','video/webm']);
create policy up on storage.objects for insert to authenticated with check(bucket_id='videos' and (storage.foldername(name))[1]=auth.uid()::text and ok());
create policy see on storage.objects for select to authenticated using(bucket_id='videos' and ((storage.foldername(name))[1]=auth.uid()::text or is_admin()));
create policy del on storage.objects for delete to authenticated using(bucket_id='videos' and ((storage.foldername(name))[1]=auth.uid()::text or is_admin()));
