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
