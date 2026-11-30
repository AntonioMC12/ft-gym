-- Images belong to center notices, never to the author's personal training media.
ALTER TABLE centers.community_notices ADD COLUMN image text;
ALTER TABLE centers.community_notices ADD COLUMN image_key text;
ALTER TABLE centers.community_notices ADD CONSTRAINT community_notice_image_size CHECK(image IS NULL OR octet_length(image)<=524288);
ALTER TABLE centers.community_notices ADD CONSTRAINT community_notice_image_pair CHECK((image IS NULL)=(image_key IS NULL));
CREATE UNIQUE INDEX community_notice_image_key ON centers.community_notices(image_key) WHERE image_key IS NOT NULL;
GRANT UPDATE(image,image_key) ON centers.community_notices TO centers_app;

-- A random bearer URL lets the OS fetch a published image without browser cookies.
-- Drafts, archived/expired notices and replaced images are never served this way.
CREATE POLICY community_notice_image_owner ON centers.community_notices FOR SELECT TO centers_migrator USING(true);
CREATE FUNCTION centers.community_push_image(token text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT n.image FROM centers.community_notices n JOIN centers.centers c ON c.id=n.center_id
 WHERE n.image_key=token AND c.state='active' AND n.state='published'
 AND n.starts_on<=(statement_timestamp() AT TIME ZONE c.timezone)::date
 AND (n.ends_on IS NULL OR n.ends_on>=(statement_timestamp() AT TIME ZONE c.timezone)::date)
$$;
REVOKE ALL ON FUNCTION centers.community_push_image(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION centers.community_push_image(text) TO centers_app;

-- Transactional outbox: saving a community command and queuing its push are atomic.
CREATE TABLE centers.community_push_events(
 id text PRIMARY KEY,center_id text NOT NULL REFERENCES centers.centers(id),actor_uid text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('notice','thread','publication','congratulation')),
 target_id text NOT NULL,revision integer NOT NULL CHECK(revision>0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 available_at timestamptz NOT NULL DEFAULT clock_timestamp(),claimed_until timestamptz,claim_token text,
 completed_at timestamptz,attempts integer NOT NULL DEFAULT 0,
 UNIQUE(kind,target_id,revision)
);
CREATE INDEX community_push_due ON centers.community_push_events(available_at) WHERE completed_at IS NULL;
ALTER TABLE centers.community_push_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE centers.community_push_events FORCE ROW LEVEL SECURITY;
CREATE POLICY community_push_events_platform ON centers.community_push_events FOR ALL TO centers_app
 USING(centers.is_platform()) WITH CHECK(centers.is_platform());
CREATE POLICY community_push_events_insert ON centers.community_push_events FOR INSERT TO centers_app
 WITH CHECK(center_id=centers.selected_center() AND actor_uid=centers.actor_uid() AND centers.community_access(center_id));
GRANT SELECT,INSERT,UPDATE ON centers.community_push_events TO centers_app;
CREATE TABLE centers.community_push_deliveries(
 event_id text NOT NULL REFERENCES centers.community_push_events(id),account_uid text NOT NULL,
 delivered_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(event_id,account_uid)
);
ALTER TABLE centers.community_push_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE centers.community_push_deliveries FORCE ROW LEVEL SECURITY;
CREATE POLICY community_push_deliveries_platform ON centers.community_push_deliveries FOR ALL TO centers_app
 USING(centers.is_platform()) WITH CHECK(centers.is_platform());
GRANT SELECT,INSERT ON centers.community_push_deliveries TO centers_app;
