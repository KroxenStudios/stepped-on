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
