-- Audit: check for duplicate IDs
SELECT COUNT(*) - COUNT(DISTINCT id) AS duplicate_count FROM staging;

-- Audit: check for NULL or empty IDs
SELECT COUNT(*)::INTEGER AS null_id_count FROM staging WHERE id IS NULL OR TRIM(id) = '';

-- Audit: check amount validity (non-finite or non-integral handled by BIGINT cast at staging)
-- If staging succeeded, amounts are valid integers. Check for nulls.
SELECT COUNT(*)::INTEGER AS null_amount_count FROM staging WHERE amount IS NULL;

-- Audit: source amount classes
SELECT
  COUNT(CASE WHEN amount > 0 THEN 1 END)::INTEGER AS positive_rows,
  COUNT(CASE WHEN amount = 0 THEN 1 END)::INTEGER AS zero_rows,
  COUNT(CASE WHEN amount < 0 THEN 1 END)::INTEGER AS negative_rows
FROM staging;

-- Audit: missingness by field
SELECT
  COUNT(CASE WHEN id IS NULL THEN 1 END)::INTEGER AS id_missing,
  COUNT(CASE WHEN budget_type IS NULL THEN 1 END)::INTEGER AS budget_type_missing,
  COUNT(CASE WHEN fiscal_year IS NULL THEN 1 END)::INTEGER AS fiscal_year_missing,
  COUNT(CASE WHEN amount IS NULL THEN 1 END)::INTEGER AS amount_missing,
  COUNT(CASE WHEN description IS NULL OR TRIM(description) = '' THEN 1 END)::INTEGER AS description_missing,
  COUNT(CASE WHEN prexc_fpap_id IS NULL THEN 1 END)::INTEGER AS prexc_fpap_id_missing,
  COUNT(CASE WHEN org_uacs_code IS NULL THEN 1 END)::INTEGER AS org_uacs_code_missing,
  COUNT(CASE WHEN region_code IS NULL THEN 1 END)::INTEGER AS region_code_missing,
  COUNT(CASE WHEN funding_uacs_code IS NULL THEN 1 END)::INTEGER AS funding_uacs_code_missing,
  COUNT(CASE WHEN funding_conversion_type IS NULL THEN 1 END)::INTEGER AS funding_conversion_type_missing,
  COUNT(CASE WHEN object_uacs_code IS NULL THEN 1 END)::INTEGER AS object_uacs_code_missing
FROM staging;
