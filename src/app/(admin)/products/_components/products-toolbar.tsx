'use client';

import { RotateCcw } from 'lucide-react';

import { Button, FilterSelect, SearchInput } from '@/components/ui';
import type { CatalogOption } from '@/lib/types';

import { DEFAULT_VIEW, FILTER_KEYS, type ProductView } from '../_lib/use-products-query';

export function ProductsToolbar({
  view,
  setView,
  search,
  setSearch,
  categories,
}: {
  view: ProductView;
  setView: (patch: Partial<ProductView>) => void;
  search: string;
  setSearch: (v: string) => void;
  categories: CatalogOption[];
}) {
  const filtered = FILTER_KEYS.some((k) => view[k] !== DEFAULT_VIEW[k]);

  return (
    <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search name, category or barcode"
        className="lg:max-w-sm lg:flex-1"
      />
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          label="Source"
          value={view.source}
          onChange={(source) => setView({ source })}
          options={[
            { value: '', label: 'Any' },
            { value: 'upstream', label: 'Third-party database' },
            { value: 'shop', label: 'Shop typed' },
            { value: 'admin', label: 'Admin' },
            { value: 'import', label: 'Import' },
          ]}
        />
        <FilterSelect
          label="Category"
          value={view.category}
          onChange={(category) => setView({ category })}
          options={[
            { value: '', label: 'Any' },
            ...categories.map((c) => ({ value: c.value, label: c.labelEnglish })),
          ]}
        />
        <FilterSelect
          label="Barcode"
          value={view.barcode}
          onChange={(barcode) => setView({ barcode })}
          options={[
            { value: '', label: 'Any' },
            { value: 'yes', label: 'Has a barcode' },
            { value: 'no', label: 'No barcode' },
          ]}
        />
        <FilterSelect
          label="Photo"
          value={view.photo}
          onChange={(photo) => setView({ photo })}
          options={[
            { value: '', label: 'Any' },
            { value: 'yes', label: 'Has a photo' },
            { value: 'no', label: 'No photo' },
          ]}
        />
        <FilterSelect
          label="Show"
          value={view.archived}
          onChange={(archived) => setView({ archived })}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'archived', label: 'Archived only' },
            { value: 'all', label: 'Active + archived' },
          ]}
        />
        {filtered ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setView({
                q: '',
                source: '',
                category: '',
                barcode: '',
                photo: '',
                archived: 'active',
              });
            }}>
            <RotateCcw />
            Clear
          </Button>
        ) : null}
      </div>
      <div className="lg:ml-auto">
        <FilterSelect
          label="Sort"
          value={view.sort}
          onChange={(sort) => setView({ sort })}
          options={[
            { value: 'name', label: 'Name A–Z' },
            { value: 'newest', label: 'Newest first' },
            { value: 'updated', label: 'Recently updated' },
            { value: 'shops', label: 'Most shops' },
          ]}
        />
      </div>
    </div>
  );
}
