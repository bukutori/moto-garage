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
    <div className="bg-white border border-[#CBD2DC] rounded-2xl p-4 space-y-4">
      {/* 品牌切換 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#64748B] mr-1">品牌：</span>
        {['ALL', ...brands].map((brand) => {
          const active = selectedBrand === brand;
          return (
            <button
              key={brand}
              type="button"
              onClick={() => onSelectBrand(brand)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition cursor-pointer ${
                active
                  ? 'bg-[#526071] text-white'
                  : 'bg-[#ECEFF3] text-[#334155] hover:bg-[#E2E7EE] border border-[#CBD2DC]'
              }`}
            >
              {brand === 'ALL' ? '全部品牌' : brand}
            </button>
          );
        })}
      </div>

      {/* 級距＋車型＋搜尋 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#E2E7EE]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B] mr-1">級距：</span>
          {[
            {
              key: 'ALL',
              label: '全部級距',
              activeClass: 'bg-[#526071] text-white border-[#526071] font-semibold',
              idleClass: 'bg-[#ECEFF3] text-[#334155] border-[#CBD2DC] hover:bg-[#E2E7EE]',
            },
            {
              key: 'white',
              label: '白牌',
              activeClass: 'bg-[#EDF3FA] text-[#1E293B] border-[#526071] ring-2 ring-[#94A3B8]/60 font-semibold',
              idleClass: 'bg-[#EDF3FA] text-[#1E293B] border-[#C7D5E5] hover:brightness-97',
            },
            {
              key: 'yellow',
              label: '黃牌',
              activeClass: 'bg-[#ECD38A] text-[#1E293B] border-[#786122] ring-2 ring-[#ECD38A]/80 font-semibold',
              idleClass: 'bg-[#ECD38A] text-[#1E293B] border-[#D4B86A] hover:brightness-97',
            },
            {
              key: 'red',
              label: '紅牌',
              activeClass: 'bg-[#D9524F] text-white border-[#7F2422] ring-2 ring-[#D9524F]/50 font-semibold',
              idleClass: 'bg-[#D9524F] text-white border-[#C24340] hover:brightness-95',
            },
          ].map((item) => {
            const isSelected = selectedClass === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectClass(item.key as LicenseClass | 'ALL')}
                className={`px-3 py-1 rounded-lg text-xs transition cursor-pointer border ${
                  isSelected ? item.activeClass : item.idleClass
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <select
            value={selectedStyle}
            onChange={(e) => onSelectStyle(e.target.value as BodyStyle | 'ALL')}
            className="bg-[#ECEFF3] text-[#334155] text-xs rounded-lg px-3 py-1.5 border border-[#CBD2DC] focus:outline-none focus:border-[#526071]"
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
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜車名、車系、圓燈、四缸..."
              className="w-full bg-[#ECEFF3] text-[#1E293B] placeholder-[#64748B] text-sm rounded-lg pl-9 pr-3 py-1.5 border border-[#CBD2DC] focus:outline-none focus:border-[#526071]"
            />
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            title="重設篩選"
            className="p-2 rounded-lg bg-[#ECEFF3] text-[#475569] hover:bg-[#E2E7EE] hover:text-[#1E293B] border border-[#CBD2DC] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};