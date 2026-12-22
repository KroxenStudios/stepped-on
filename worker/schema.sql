create table if not exists koerper (
  id integer primary key,
  tag text not null,
  x real not null,
  y real not null,
  n text not null,
  h integer not null,
  t integer not null,
  wer text not null,
  s integer not null default 0
);
create index if not exists koerper_tag_t on koerper (tag, t);
create index if not exists koerper_wer_t on koerper (wer, t);
create index if not exists koerper_t on koerper (t);

create table if not exists ziel (
  periode integer not null,
  konto text not null,
  t integer not null,
  primary key (periode, konto)
);
create table if not exists lauf (
  wer text not null,
  tag text not null,
  start integer not null,
  fails integer not null,
  primary key (wer, tag)
);
create table if not exists best (
  tag text not null,
  wer text not null,
  n text not null,
  ms integer not null,
  wenig integer not null,
  wenig_ms integer not null,
  primary key (tag, wer)
);
create index if not exists best_ms on best (tag, ms);
create index if not exists best_wenig on best (tag, wenig, wenig_ms);
create table if not exists hoehe (
  wer text primary key,
  n text not null,
  m integer not null
);
create index if not exists hoehe_m on hoehe (m);
create table if not exists tickets (
  n text primary key,
  bis integer not null
);
create table if not exists gesperrt (
  konto text primary key,
  bis integer not null
);
