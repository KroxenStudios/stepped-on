create table if not exists tickets (
  n text primary key,
  bis integer not null
);
create table if not exists gesperrt (
  konto text primary key,
  bis integer not null
);
