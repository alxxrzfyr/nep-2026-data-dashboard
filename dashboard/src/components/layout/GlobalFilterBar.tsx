import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Filter, ChevronDown, RotateCcw } from 'lucide-react';
import { useFilters } from '../../state/filters/FilterProvider.js';
import { hasActiveFilters, NOT_ATTRIBUTED } from '../../state/filters/filterTypes.js';
import type { AmountClass } from '../../state/filters/filterTypes.js';
import type { DimensionOption } from '../../types/analytics.js';
import { useAnalytics } from '../../app/providers.js';
import { useNavDrawerOpen } from './AppShell.js';
import './GlobalFilterBar.css';

/** Global filter toolbar, rendered by each filterable page below its header (DESIGN.md 7.4). */
export function GlobalFilterBar() {
  const { filters, dispatch } = useFilters();
  const { engine } = useAnalytics();
  const active = hasActiveFilters(filters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const disabled = useNavDrawerOpen();

  // Dimension options loaded from engine
  const [regionOptions, setRegionOptions] = useState<DimensionOption[]>([]);
  const [orgOptions, setOrgOptions] = useState<DimensionOption[]>([]);
  const [fundingOptions, setFundingOptions] = useState<DimensionOption[]>([]);
  const [objectOptions, setObjectOptions] = useState<DimensionOption[]>([]);

  useEffect(() => {
    engine.getDimensionOptions('region').then(setRegionOptions);
    engine.getDimensionOptions('organization').then(setOrgOptions);
    engine.getDimensionOptions('fundingSource').then(setFundingOptions);
    engine.getDimensionOptions('objectCode').then(setObjectOptions);
  }, [engine]);

  // Close sheet if disabled (nav drawer opened)
  useEffect(() => {
    if (disabled && sheetOpen) setSheetOpen(false);
  }, [disabled, sheetOpen]);

  const openSheet = useCallback(() => {
    if (!disabled) setSheetOpen(true);
  }, [disabled]);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <>
      <section className="filter-bar" aria-label="Global filters">
        <div className="filter-bar-controls filter-bar-desktop">
          <DimensionSelect
            label="Region"
            value={filters.regionCode ?? ''}
            options={regionOptions}
            includeNotAttributed
            onChange={(v) => {
              if (v === '__NOT_ATTRIBUTED__') {
                dispatch({ type: 'setRegion', value: NOT_ATTRIBUTED });
              } else {
                dispatch({ type: 'setRegion', value: v || null });
              }
            }}
          />
          <DimensionSelect
            label="Organization"
            value={filters.organizationCode ?? ''}
            options={orgOptions}
            includeNotAttributed
            onChange={(v) => {
              if (v === '__NOT_ATTRIBUTED__') {
                dispatch({ type: 'setOrganization', value: NOT_ATTRIBUTED });
              } else {
                dispatch({ type: 'setOrganization', value: v || null });
              }
            }}
          />
          <DimensionSelect
            label="Funding source"
            value={filters.fundingSourceCode ?? ''}
            options={fundingOptions}
            onChange={(v) => dispatch({ type: 'setFundingSource', value: v || null })}
          />
          <DimensionSelect
            label="Object code"
            value={filters.objectCode ?? ''}
            options={objectOptions}
            onChange={(v) => dispatch({ type: 'setObjectCode', value: v || null })}
          />
          <FilterSelect
            label="Amount class"
            value={filters.amountClass ?? ''}
            options={[
              { value: '', label: 'All amounts' },
              { value: 'positive', label: 'Positive' },
              { value: 'zero', label: 'Zero' },
              { value: 'negative', label: 'Negative' },
            ]}
            onChange={(v) =>
              dispatch({ type: 'setAmountClass', value: (v || null) as AmountClass | null })
            }
          />
        </div>

        {/* Mobile filter trigger */}
        <button
          className="filter-bar-mobile-trigger"
          onClick={openSheet}
          aria-label="Open filters"
          disabled={disabled}
        >
          <Filter size={16} aria-hidden="true" />
          <span>Filters{active ? ` (${countActive(filters)})` : ''}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>

        {/* Active filter chips */}
        {active && (
          <div className="filter-chips">
            <span className="filter-chips-label">Active</span>
            {filters.regionCode && (
              <Chip
                label={`Region: ${filters.regionCode === '__NOT_ATTRIBUTED__' ? 'Not attributed' : chipLabel(filters.regionCode, regionOptions)}`}
                onRemove={() => dispatch({ type: 'setRegion', value: null })}
              />
            )}
            {filters.organizationCode && (
              <Chip
                label={`Org: ${filters.organizationCode === '__NOT_ATTRIBUTED__' ? 'Not attributed' : chipLabel(filters.organizationCode, orgOptions)}`}
                onRemove={() => dispatch({ type: 'setOrganization', value: null })}
              />
            )}
            {filters.fundingSourceCode && (
              <Chip
                label={`Funding: ${chipLabel(filters.fundingSourceCode, fundingOptions)}`}
                onRemove={() => dispatch({ type: 'setFundingSource', value: null })}
              />
            )}
            {filters.objectCode && (
              <Chip
                label={`Object: ${chipLabel(filters.objectCode, objectOptions)}`}
                onRemove={() => dispatch({ type: 'setObjectCode', value: null })}
              />
            )}
            {filters.amountClass && (
              <Chip
                label={`Amount: ${AMOUNT_CLASS_LABELS[filters.amountClass]}`}
                onRemove={() => dispatch({ type: 'setAmountClass', value: null })}
              />
            )}
            <button className="filter-reset" onClick={() => dispatch({ type: 'reset' })}>
              <RotateCcw size={13} aria-hidden="true" />
              Reset all
            </button>
          </div>
        )}

        <div aria-live="polite" aria-atomic="true" className="visually-hidden">
          {active ? 'Filters active. Results updating.' : ''}
        </div>
      </section>

      {/* Mobile filter sheet */}
      {sheetOpen && (
        <MobileFilterSheet
          filters={filters}
          dispatch={dispatch}
          regionOptions={regionOptions}
          orgOptions={orgOptions}
          fundingOptions={fundingOptions}
          objectOptions={objectOptions}
          onClose={closeSheet}
        />
      )}
    </>
  );
}

const AMOUNT_CLASS_LABELS: Record<AmountClass, string> = {
  positive: 'Positive',
  zero: 'Zero',
  negative: 'Negative',
};

function countActive(filters: {
  regionCode: string | null;
  organizationCode: string | null;
  fundingSourceCode: string | null;
  objectCode: string | null;
  amountClass: string | null;
}): number {
  return [
    filters.regionCode,
    filters.organizationCode,
    filters.fundingSourceCode,
    filters.objectCode,
    filters.amountClass,
  ].filter(Boolean).length;
}

function chipLabel(code: string, options: DimensionOption[]): string {
  const found = options.find((o) => o.code === code);
  return found ? found.label : code;
}

// Mobile filter sheet (bottom sheet with focus trap)
function MobileFilterSheet({
  filters,
  dispatch,
  regionOptions,
  orgOptions,
  fundingOptions,
  objectOptions,
  onClose,
}: {
  filters: ReturnType<typeof useFilters>['filters'];
  dispatch: ReturnType<typeof useFilters>['dispatch'];
  regionOptions: DimensionOption[];
  orgOptions: DimensionOption[];
  fundingOptions: DimensionOption[];
  objectOptions: DimensionOption[];
  onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const first = sheet.querySelector<HTMLElement>('select, button');
    first?.focus();

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <>
      <div className="filter-sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        className="filter-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Filter options"
      >
        <div className="filter-sheet-header">
          <span className="filter-sheet-title">Filters</span>
          <button onClick={onClose} aria-label="Close filters">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="filter-sheet-body">
          <DimensionSelect
            label="Region"
            value={filters.regionCode ?? ''}
            options={regionOptions}
            includeNotAttributed
            onChange={(v) => {
              if (v === '__NOT_ATTRIBUTED__') {
                dispatch({ type: 'setRegion', value: NOT_ATTRIBUTED });
              } else {
                dispatch({ type: 'setRegion', value: v || null });
              }
            }}
          />
          <DimensionSelect
            label="Organization"
            value={filters.organizationCode ?? ''}
            options={orgOptions}
            includeNotAttributed
            onChange={(v) => {
              if (v === '__NOT_ATTRIBUTED__') {
                dispatch({ type: 'setOrganization', value: NOT_ATTRIBUTED });
              } else {
                dispatch({ type: 'setOrganization', value: v || null });
              }
            }}
          />
          <DimensionSelect
            label="Funding source"
            value={filters.fundingSourceCode ?? ''}
            options={fundingOptions}
            onChange={(v) => dispatch({ type: 'setFundingSource', value: v || null })}
          />
          <DimensionSelect
            label="Object code"
            value={filters.objectCode ?? ''}
            options={objectOptions}
            onChange={(v) => dispatch({ type: 'setObjectCode', value: v || null })}
          />
          <FilterSelect
            label="Amount class"
            value={filters.amountClass ?? ''}
            options={[
              { value: '', label: 'All amounts' },
              { value: 'positive', label: 'Positive' },
              { value: 'zero', label: 'Zero' },
              { value: 'negative', label: 'Negative' },
            ]}
            onChange={(v) =>
              dispatch({ type: 'setAmountClass', value: (v || null) as AmountClass | null })
            }
          />
        </div>
        <div className="filter-sheet-footer">
          <button className="filter-reset" onClick={() => dispatch({ type: 'reset' })}>
            Reset all
          </button>
          <button className="filter-sheet-done" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </>
  );
}

// Dimension select with search support
interface DimensionSelectProps {
  label: string;
  value: string;
  options: DimensionOption[];
  includeNotAttributed?: boolean;
  onChange: (value: string) => void;
}

function DimensionSelect({
  label,
  value,
  options,
  includeNotAttributed,
  onChange,
}: DimensionSelectProps) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="filter-select">
      <label className="filter-select-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {includeNotAttributed && <option value="__NOT_ATTRIBUTED__">Not attributed</option>}
        {options.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="filter-select">
      <label className="filter-select-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ChipProps {
  label: string;
  onRemove: () => void;
}

function Chip({ label, onRemove }: ChipProps) {
  return (
    <span className="filter-chip">
      <span className="filter-chip-label" title={label}>
        {label}
      </span>
      <button
        className="filter-chip-remove"
        onClick={onRemove}
        aria-label={`Remove filter: ${label}`}
      >
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}
