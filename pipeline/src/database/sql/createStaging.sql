-- Load all batch JSON files into a staging table.
-- DuckDB reads JSON arrays directly. The filename column preserves batch origin.
CREATE TABLE staging AS
SELECT
  id::VARCHAR AS id,
  budget_type::VARCHAR AS budget_type,
  fiscal_year::VARCHAR AS fiscal_year,
  amount::BIGINT AS amount,
  description::VARCHAR AS description,
  prexc_fpap_id::VARCHAR AS prexc_fpap_id,
  org_uacs_code::VARCHAR AS org_uacs_code,
  region_code::VARCHAR AS region_code,
  funding_uacs_code::VARCHAR AS funding_uacs_code,
  funding_conversion_type::VARCHAR AS funding_conversion_type,
  object_uacs_code::VARCHAR AS object_uacs_code,
  filename AS source_file
FROM read_json_auto('WORKING_DIR/items/nep_2026_batch_*.json', filename=true);
