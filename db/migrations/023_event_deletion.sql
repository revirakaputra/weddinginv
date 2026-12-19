-- Preserve only the financial snapshot when a manual event is deleted.
CREATE TABLE removed_event_sales (
  id TEXT PRIMARY KEY, channel TEXT NOT NULL, paid_at TEXT NOT NULL,
  package_code TEXT NOT NULL, design_slug TEXT NOT NULL,
  amount_idr INTEGER NOT NULL, platform_fee INTEGER NOT NULL
);
CREATE TRIGGER preserve_event_sales BEFORE DELETE ON events
BEGIN
  UPDATE checkouts SET event_id = NULL WHERE event_id = OLD.id;
  INSERT INTO removed_event_sales
    SELECT OLD.id, OLD.external_channel, OLD.external_paid_at, OLD.external_package,
           OLD.external_design, OLD.external_amount, OLD.external_fee
    WHERE OLD.external_paid_at IS NOT NULL;
END;
CREATE VIEW all_reported_sales AS
SELECT * FROM reported_sales
UNION ALL
SELECT id, channel, paid_at, package_code, design_slug, amount_idr, amount_idr, 0, platform_fee
FROM removed_event_sales;
