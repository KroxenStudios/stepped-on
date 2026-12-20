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
