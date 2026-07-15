'use client'

import { Search } from 'lucide-react'

import { FILTERS } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface FilterBarProps {
  active: string
  onChange: (value: string) => void
  search: string
  onSearch: (value: string) => void
}

export function FilterBar({ active, onChange, search, onSearch }: FilterBarProps) {
  return (
    <section className="filter-shell">
      <label className="search-shell">
        <Search size={16} />
        <input
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search token, protocol, activity, hash, wallet, or date"
        />
      </label>

      <div className="filter-row">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            className={cn('filter-chip', active === filter && 'is-active')}
            onClick={() => onChange(filter)}
          >
            {filter}
          </button>
        ))}
      </div>
    </section>
  )
}
