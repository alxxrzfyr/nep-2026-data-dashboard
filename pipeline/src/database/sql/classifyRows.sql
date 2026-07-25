-- Classify rows based on field-presence pattern.
-- summary: org IS NULL AND region IS NULL AND funding IS NULL AND object IS NULL
-- detail: funding IS NOT NULL AND object IS NOT NULL
-- invalid: everything else (unknown pattern)

-- Add classification column
ALTER TABLE staging ADD COLUMN row_class VARCHAR;

UPDATE staging SET row_class = CASE
  WHEN org_uacs_code IS NULL
    AND region_code IS NULL
    AND funding_uacs_code IS NULL
    AND object_uacs_code IS NULL
  THEN 'summary'
  WHEN funding_uacs_code IS NOT NULL
    AND object_uacs_code IS NOT NULL
  THEN 'detail'
  ELSE 'invalid'
END;

-- Report classification counts
SELECT
  row_class,
  COUNT(*)::INTEGER AS row_count
FROM staging
GROUP BY row_class
ORDER BY row_class;
