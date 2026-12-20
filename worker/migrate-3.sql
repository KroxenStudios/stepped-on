create table if not exists hoehe (
  wer text primary key,
  n text not null,
  m integer not null
);
create index if not exists hoehe_m on hoehe (m);
