-- One small picture next to each video, in the same private bucket.
--
-- Only adds. Safe to run twice.

update storage.buckets
set allowed_mime_types = allowed_mime_types || 'image/jpeg'::text
where id = 'videos' and not ('image/jpeg' = any (allowed_mime_types));
