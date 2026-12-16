CREATE TABLE storefront_activity (
  month          TEXT NOT NULL,
  stage          TEXT NOT NULL CHECK (stage IN ('showcase', 'design', 'preview', 'checkout')),
  design_slug    TEXT NOT NULL DEFAULT '',
  visitor_hash   TEXT NOT NULL,
  PRIMARY KEY (month, stage, design_slug, visitor_hash)
) WITHOUT ROWID;

CREATE TABLE monthly_sales_costs (
  month          TEXT PRIMARY KEY,
  refunds_idr    INTEGER CHECK (refunds_idr >= 0),
  fees_idr       INTEGER CHECK (fees_idr >= 0),
  operations_idr INTEGER CHECK (operations_idr >= 0)
);

CREATE INDEX idx_checkouts_paid_at ON checkouts(paid_at) WHERE status = 'paid';
CREATE INDEX idx_checkouts_created_at ON checkouts(created_at);
CREATE INDEX idx_guest_sessions_created_at ON guest_sessions(created_at);
