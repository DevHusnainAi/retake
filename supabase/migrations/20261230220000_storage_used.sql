-- How much room someone's videos and pictures take. Only adds one function that reads. No table and no row changes.
--
-- It counts the files that are really there, in the folder of whoever made the bug, so deleting a bug makes room
-- at once. An upload address works for two hours. A file that still has no recording three hours after it was last
-- written comes from an upload that was never finished: it is not counted, because its owner cannot see or delete it.

create function public.storage_used(for_user uuid) returns bigint
  language sql stable set search_path = ''
  as $$
    select coalesce(sum((o.metadata ->> 'size')::bigint), 0)::bigint
    from storage.objects o
    where o.bucket_id = 'videos'
      and o.name like for_user::text || '/%'
      and (
        greatest(o.created_at, o.updated_at) >= now() - interval '3 hours'
        -- A picture has the name of its video and ".jpg".
        or exists (
          select 1 from public.recordings r
          where r.storage_path = regexp_replace(o.name, '\.jpg$', '')
        )
      )
  $$;

-- Only the server may ask.
revoke all on function public.storage_used(uuid) from public, anon, authenticated;
grant execute on function public.storage_used(uuid) to service_role;
