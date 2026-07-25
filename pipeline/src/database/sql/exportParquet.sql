-- Export the clean_detail table to Parquet with SNAPPY compression.
-- Column order matches the PRD output contract exactly.
COPY (
  SELECT
    id,
    source_batch,
    budget_type,
    fiscal_year,
    amount_raw,
    amount_php,
    amount_class,
    description,
    description_was_missing,
    prexc_fpap_id,
    org_uacs_code,
    organization_attribution,
    region_code,
    region_attribution,
    funding_uacs_code,
    funding_conversion_type,
    object_uacs_code
  FROM clean_detail
) TO 'OUTPUT_PATH' (FORMAT PARQUET, COMPRESSION SNAPPY);
