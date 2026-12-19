-- Snapshot the paid order independently of later package or theme changes.
ALTER TABLE events ADD COLUMN external_channel TEXT;
ALTER TABLE events ADD COLUMN external_paid_at TEXT;
ALTER TABLE events ADD COLUMN external_amount INTEGER;
ALTER TABLE events ADD COLUMN external_fee INTEGER;
ALTER TABLE events ADD COLUMN external_design TEXT;
ALTER TABLE events ADD COLUMN external_package TEXT;
CREATE INDEX events_external_paid ON events(external_paid_at) WHERE external_paid_at IS NOT NULL;

CREATE VIEW reported_sales AS
SELECT id, 'Website' AS channel, paid_at, package_code, COALESCE(design_slug, theme) AS design_slug,
       amount_idr, price_idr, discount_idr, 0 AS platform_fee
FROM checkouts WHERE status = 'paid' AND payment_type IS NOT 'simulasi'
UNION ALL
SELECT id, external_channel, external_paid_at, external_package, external_design,
       external_amount, external_amount, 0, external_fee
FROM events WHERE external_paid_at IS NOT NULL;
