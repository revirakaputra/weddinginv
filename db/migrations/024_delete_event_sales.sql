-- A seller deletion corrects an order entry, including the associated sale.
DROP TRIGGER preserve_event_sales;
CREATE TRIGGER delete_event_checkout BEFORE DELETE ON events
BEGIN
  DELETE FROM checkouts WHERE event_id = OLD.id;
END;
CREATE TRIGGER release_checkout_discount AFTER DELETE ON checkouts
WHEN OLD.status = 'paid' AND OLD.discount_code IS NOT NULL
BEGIN
  UPDATE discount_codes SET used_count = MAX(0, used_count - 1) WHERE code = OLD.discount_code;
END;
