-- A reply can be about the whole bug: without a step and without seconds. Only loosens, no row changes.
alter table public.replies alter column seconds drop not null;

-- When a retake got its result. Only adds: for results from before this the time is not known.
alter table public.recordings add column verdict_at timestamptz;
