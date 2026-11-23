CREATE TABLE vinoryx_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issuer text NOT NULL,
  subject text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'member')),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (issuer, subject)
);

ALTER TABLE vinoryx_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE vinoryx_members FORCE ROW LEVEL SECURITY;

CREATE POLICY vinoryx_members_scoped_read
  ON vinoryx_members
  FOR SELECT
  USING (
    issuer = current_setting('vinoryx.issuer', true)
    AND (
      subject = current_setting('vinoryx.subject', true)
      OR current_setting('vinoryx.is_owner', true) = 'true'
    )
  );

CREATE POLICY vinoryx_members_owner_invite
  ON vinoryx_members
  FOR INSERT
  WITH CHECK (
    issuer = current_setting('vinoryx.issuer', true)
    AND role = 'member'
    AND active = false
    AND current_setting('vinoryx.is_owner', true) = 'true'
  );

CREATE POLICY vinoryx_members_owner_manage
  ON vinoryx_members
  FOR UPDATE
  USING (
    issuer = current_setting('vinoryx.issuer', true)
    AND role = 'member'
    AND current_setting('vinoryx.is_owner', true) = 'true'
  )
  WITH CHECK (
    issuer = current_setting('vinoryx.issuer', true)
    AND role = 'member'
    AND current_setting('vinoryx.is_owner', true) = 'true'
  );

CREATE TABLE vinoryx_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES vinoryx_members(id) ON DELETE RESTRICT,
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX vinoryx_deals_member_updated_idx
  ON vinoryx_deals (member_id, updated_at DESC, id);

ALTER TABLE vinoryx_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE vinoryx_deals FORCE ROW LEVEL SECURITY;

CREATE POLICY vinoryx_deals_member_isolation
  ON vinoryx_deals
  USING (
    EXISTS (
      SELECT 1
      FROM vinoryx_members m
      WHERE m.id = member_id
        AND m.issuer = current_setting('vinoryx.issuer', true)
        AND m.subject = current_setting('vinoryx.subject', true)
        AND m.active
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM vinoryx_members m
      WHERE m.id = member_id
        AND m.issuer = current_setting('vinoryx.issuer', true)
        AND m.subject = current_setting('vinoryx.subject', true)
        AND m.active
    )
  );
