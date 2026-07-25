-- Build the canonical detail relation from classified staging rows.
-- Only detail rows (funding and object codes present) are included.
-- Amount scale constant: 1000 (one raw unit = PHP 1,000)

CREATE TABLE clean_detail AS
SELECT
  TRIM(id) AS id,
  CAST(regexp_extract(source_file, 'batch_(\d+)', 1) AS UTINYINT) AS source_batch,
  TRIM(budget_type) AS budget_type,
  CAST(fiscal_year AS SMALLINT) AS fiscal_year,
  amount AS amount_raw,
  amount * 1000 AS amount_php,
  CASE
    WHEN amount > 0 THEN 'positive'
    WHEN amount = 0 THEN 'zero'
    ELSE 'negative'
  END AS amount_class,
  CASE
    WHEN description IS NULL OR TRIM(description) = '' THEN 'No description provided'
    ELSE TRIM(description)
  END AS description,
  CASE
    WHEN description IS NULL OR TRIM(description) = '' THEN TRUE
    ELSE FALSE
  END AS description_was_missing,
  TRIM(prexc_fpap_id) AS prexc_fpap_id,
  org_uacs_code,
  CASE
    WHEN org_uacs_code IS NOT NULL THEN 'attributed'
    ELSE 'not_attributed'
  END AS organization_attribution,
  region_code,
  CASE
    WHEN region_code IS NOT NULL THEN 'attributed'
    ELSE 'not_attributed'
  END AS region_attribution,
  TRIM(funding_uacs_code) AS funding_uacs_code,
  TRIM(funding_conversion_type) AS funding_conversion_type,
  TRIM(object_uacs_code) AS object_uacs_code
FROM staging
WHERE row_class = 'detail';
