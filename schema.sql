-- Matches SENTINA_ERD.png. Run in Supabase > SQL Editor ONLY in a NEW TEST project.
-- (Your friend's real project should already have these tables. Don't run this there.)

create table if not exists labs (
  id serial primary key,
  name varchar(50) unique not null
);
insert into labs (name) values ('Medical Lab'), ('Computer Lab'), ('Culinary Lab') on conflict (name) do nothing;

create table if not exists users (
  id serial primary key,
  user_code varchar(30) unique not null,
  full_name varchar(100) not null,
  email varchar(100) unique not null,
  password varchar(255),
  security_pin varchar(255),
  role varchar(20) not null,
  lab_id int not null references labs(id),
  department varchar(100)
);

create table if not exists equipment (
  id serial primary key,
  model_code varchar(30) unique not null,
  name varchar(100) not null,
  lab_id int not null references labs(id),
  category varchar(50),
  status varchar(20) default 'Available',
  availability_override boolean,
  condition_status varchar(50) default 'Good / Ready',
  total_stock int not null,
  available_stock int not null,
  borrowed_stock int default 0,
  broken_stock int default 0,
  location varchar(100),
  image_path varchar(255),
  safety_note text,
  specifications json,
  description text
);

create table if not exists borrow_records (
  id serial primary key,
  borrower_id int not null references users(id),
  professor_id int references users(id),
  professor_confirmed_by int references users(id),
  equipment_id int not null references equipment(id),
  lab_id int not null references labs(id),
  quantity int not null,
  returned_quantity int default 0,
  pending_return_quantity int default 0,
  borrow_date timestamptz not null,
  due_date timestamptz not null,
  return_date timestamptz,
  return_condition varchar(100),
  tech_note text,
  purpose text,
  request_mode varchar(20),
  waiver_status varchar(30),
  lab_permitted boolean default false,
  status varchar(30),
  payment_waiver_status varchar(30) default 'None',
  payment_note text,
  payment_waiver_updated_at timestamptz
);

create table if not exists waitlist_entries (
  id serial primary key,
  user_id int not null references users(id),
  equipment_id int not null references equipment(id),
  lab_id int not null references labs(id),
  requested_quantity int default 1,
  notified boolean default false,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id serial primary key,
  actor_id int references users(id),
  lab_id int not null references labs(id),
  action_type varchar(30),
  summary text,
  created_at timestamptz default now()
);

create table if not exists notifications (
  id serial primary key,
  target_user_id int references users(id),
  target_role varchar(20),
  lab_id int not null references labs(id),
  title varchar(150),
  message text,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- TEST-PROJECT security: the app logs in through the users table (not Supabase Auth),
-- so it uses the anon key. These policies let the app read/write. Fine for testing only.
do $$
declare t text;
begin
  foreach t in array array['labs','users','equipment','borrow_records','waitlist_entries','audit_logs','notifications'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "app access" on %I', t);
    execute format('create policy "app access" on %I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;
