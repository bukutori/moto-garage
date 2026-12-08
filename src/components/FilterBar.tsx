import React from 'react';
import type { BodyStyle, LicenseClass } from '../types/bike';
import { Search, RotateCcw } from 'lucide-react';

interface FilterBarProps {
  brands: string[];
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  selectedClass: LicenseClass | 'ALL';
  onSelectClass: (cls: LicenseClass | 'ALL') => void;
  selectedStyle: BodyStyle | 'ALL';
  onSelectStyle: (style: BodyStyle | 'ALL') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetFilters: () => void;
}

const BODY_STYLES: BodyStyle[] = [
  '仿賽 (有殼)',
  '街車 (無殼)',
  '復古 / Scrambler',
  '美式巡航',
  '越野 / 多功能',
  '迷你檔車 / 國民車',
];

export const FilterBar: React.FC<FilterBarProps> = ({
  brands,
  selectedBrand,
  onSelectBrand,
  selectedClass,
  onSelectClass,
  selectedStyle,
  onSelectStyle,
  searchQuery,
  onSearchChange,
  onResetFilters,
}) => {
  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-4">
      {/* 品牌切換 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-zinc-400 mr-1">品牌：</span>
        {['ALL', ...brands].map((brand) => {
          const active = selectedBrand === brand;
          return (
            <button
              key={brand}
              onClick={() => onSelectBrand(brand)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition cursor-pointer ${
                active
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {brand === 'ALL' ? '全部品牌' : brand}
            </button>
          );
        })}
      </div>

      {/* 級距＋車型＋搜尋 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-400 mr-1">級距：</span>
          {[
            { key: 'ALL', label: '全部級距' },
            { key: 'white', label: '⚪ 白牌' },
            { key: 'yellow', label: '🟡 黃牌' },
            { key: 'red', label: '🔴 紅牌' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => onSelectClass(item.key as LicenseClass | 'ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                selectedClass === item.key
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {item.label}
            </button>
          ))}

          <select
            value={selectedStyle}
            onChange={(e) => onSelectStyle(e.target.value as BodyStyle | 'ALL')}
            className="bg-zinc-800 text-zinc-200 text-xs rounded-lg px-3 py-1.5 border border-zinc-700 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">全部車型</option>
            {BODY_STYLES.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜車名、車系、圓燈、四缸..."
              className="w-full bg-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm rounded-lg pl-9 pr-3 py-1.5 border border-zinc-700 focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            onClick={onResetFilters}
            title="重設篩選"
            className="p-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};