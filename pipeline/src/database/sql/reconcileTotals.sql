-- Reconcile summary and detail raw totals.
-- Both must independently equal the expected canonical raw total.

-- Summary raw total
SELECT SUM(amount)::BIGINT AS summary_raw_total
FROM staging
WHERE row_class = 'summary';

-- Detail raw total (from staging)
SELECT SUM(amount)::BIGINT AS detail_raw_total
FROM staging
WHERE row_class = 'detail';

-- Detail PHP total (from clean_detail)
SELECT SUM(amount_php)::BIGINT AS detail_php_total
FROM clean_detail;

-- Organization attribution coverage (amount-based)
SELECT
  SUM(CASE WHEN organization_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS org_attributed_amount,
  SUM(amount_php)::BIGINT AS total_amount
FROM clean_detail;

-- Region attribution coverage (amount-based)
SELECT
  SUM(CASE WHEN region_attribution = 'attributed' THEN amount_php ELSE 0 END)::BIGINT AS region_attributed_amount,
  SUM(amount_php)::BIGINT AS total_amount
FROM clean_detail;
