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
create table if not exists beweis (
  wer text not null,
  tag text not null,
  y real not null,
  t integer not null,
  stuerze integer not null,
  primary key (wer, tag)
);
create table if not exists live (
  tag text not null,
  nr integer not null,
  spielen integer not null,
  schauen integer not null,
  t integer not null,
  primary key (tag, nr)
);
create table if not exists werte (
  wer text primary key,
  n text not null,
  tode integer not null,
  oben integer not null,
  seit integer not null
);
create index if not exists werte_tode on werte (tode);
create table if not exists einstellung (
  name text primary key,
  wert text not null
);
create table if not exists erreicht (
  periode integer primary key,
  t integer not null
);
create table if not exists abzeichen (
  konto text not null,
  periode integer not null,
  primary key (konto, periode)
);
