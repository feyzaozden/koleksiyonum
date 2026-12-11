import { Plus } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { Chip, SearchField, Select } from './ui'

const SORTS = [
  ['newest', 'En yeni'],
  ['oldest', 'En eski'],
  ['az', 'A → Z'],
  ['za', 'Z → A'],
  ['rating_high', 'Puan (yüksekten düşüğe)'],
  ['rating_low', 'Puan (düşükten yükseğe)'],
]

export default function FilterBar({ search, onSearchChange, statusFilter, onStatusFilterChange, sort, onSortChange, category, counts, onNew }) {
  const music = category === 'muzik'
  const statuses = [['tumu', 'Tümü'], ...Object.entries(TABS[category].statusLabels)]
  return <div className="filter-bar" role="group" aria-label="Koleksiyon arama ve filtreleri">
    {!music && <div className="chip-row" role="group" aria-label="Duruma göre filtrele">
      {statuses.map(([value, label]) => <Chip key={value} selected={statusFilter === value} count={counts?.[value]} onClick={() => onStatusFilterChange(value)}>{label}</Chip>)}
    </div>}
    <div className="toolbar">
      <SearchField className="toolbar-search" value={search} onChange={onSearchChange}
        label={music ? 'Şarkı, sanatçı, albüm veya not ara' : 'Başlık, yazar veya nota göre ara'}
        placeholder={music ? 'Şarkı, sanatçı, albüm veya not ara…' : 'Başlık, yazar veya not ara…'} />
      <Select aria-label="Sıralama ölçütü" value={sort} onChange={(event) => onSortChange(event.target.value)}>
        {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select>
      {onNew && <button type="button" className="btn-add" onClick={onNew}><Plus aria-hidden="true" />Yeni ekle</button>}
    </div>
  </div>
}
