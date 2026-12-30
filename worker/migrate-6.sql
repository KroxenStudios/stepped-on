create table if not exists tritt (
  wer text not null,
  auf text not null,
  koerper integer not null,
  tag text not null,
  krone integer not null default 0,
  t integer not null,
  primary key (auf, koerper)
);
create index if not exists tritt_wer_t on tritt (wer, t);
create index if not exists tritt_auf_tag on tritt (auf, tag);
create table if not exists ruhm (
  wer text primary key,
  punkte integer not null default 0,
  gesehen integer not null default 0,
  zier text not null default '',
  spruch integer not null default 0
);
create table if not exists geist (
  id text primary key,
  tag text not null,
  wer text not null,
  n text not null,
  h integer not null,
  ms integer not null,
  m integer not null,
  oben integer not null,
  uhr integer not null,
  spur text not null,
  t integer not null
);
create index if not exists geist_wer_t on geist (wer, t);
create table if not exists duell (
  geist text not null,
  wer text not null,
  n text not null,
  ms integer not null,
  m integer not null,
  besser integer not null,
  t integer not null,
  primary key (geist, wer)
);
create table if not exists werk (
  id text primary key,
  wer text not null,
  n text not null,
  name text not null,
  bau text not null,
  spiele integer not null default 0,
  kronen integer not null default 0,
  t integer not null
);
create index if not exists werk_t on werk (t);
create index if not exists werk_spiele on werk (spiele);
create table if not exists werk_gast (
  werk text not null,
  wer text not null,
  oben integer not null default 0,
  primary key (werk, wer)
);
create table if not exists dabei (
  wer text not null,
  slot integer not null,
  primary key (wer, slot)
);
