import React, { useState } from 'react';
import type { Bike, BikeVariant, LicenseClass } from '../types/bike';
import { ImagePlus, Pencil, Trash2, Check, Eye } from 'lucide-react';

interface BikeCardProps {
  bike: Bike;
  mode: 'browse' | 'edit';
  isSelectedForCompare: boolean;
  onToggleCompare: (id: string) => void;
  onEdit: (bike: Bike) => void;
  onDelete: (id: string) => void;
  onPreview: (bike: Bike, activeVariantIndex: number) => void;
}

const LICENSE_BADGE: Record<LicenseClass, { text: string; style: string }> = {
  white: {
    text: '白牌',
    style: 'bg-[#EDF3FA] text-[#1E293B] border border-[#C7D5E5]',
  },
  yellow: {
    text: '黃牌',
    style: 'bg-[#ECD38A] text-[#1E293B] border border-[#D4B86A]',
  },
  red: {
    text: '紅牌',
    style: 'bg-[#D9524F] text-white border border-[#C24340]',
  },
};

export const BikeCard: React.FC<BikeCardProps> = ({
  bike,
  mode,
  isSelectedForCompare,
  onToggleCompare,
  onEdit,
  onDelete,
  onPreview,
}) => {
  const variants: BikeVariant[] =
    bike.variants && bike.variants.length > 0
      ? bike.variants
      : bike.imageUrl
        ? [{ id: 'legacy', colorName: '預設外觀', imageUrl: bike.imageUrl }]
        : [];

  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = activeIdx < variants.length ? activeIdx : 0;
  const currentVariant = variants[safeIdx];
  const displayImage = currentVariant?.imageUrl || bike.imageUrl;

  const badge = LICENSE_BADGE[bike.licenseClass];

  const handleImageClick = () => {
    if (mode === 'edit') {
      onEdit(bike);
    } else {
      onPreview(bike, safeIdx);
    }
  };

  return (
    <div
      className={`group rounded-2xl bg-white border transition overflow-hidden flex flex-col ${
        isSelectedForCompare
          ? 'border-[#526071] ring-2 ring-[#94A3B8]/50'
          : 'border-[#CBD2DC] hover:border-[#8E9BAE]'
      }`}
    >
      {/* 圖片區：圖鑑模式點開大圖檢視，編輯模式點開修改表單 */}
      <div
        onClick={handleImageClick}
        title={mode === 'edit' ? '點擊編輯車輛與補圖' : '點擊檢視大圖與詳細認車資訊'}
        className="relative aspect-[16/10] w-full bg-[#ECEFF3] flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {displayImage ? (
          <img
            src={displayImage}
            alt={`${bike.brand} ${bike.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#64748B] p-4 text-center">
            {mode === 'edit' ? (
              <>
                <ImagePlus className="w-7 h-7 mb-1.5 text-[#526071]" />
                <span className="text-xs font-medium text-[#334155]">圖片預留區（點此補圖）</span>
              </>
            ) : (
              <>
                <Eye className="w-7 h-7 mb-1.5 text-[#64748B] group-hover:text-[#526071] transition" />
                <span className="text-xs font-medium">尚無圖片（切換「編輯模式」可新增）</span>
              </>
            )}
          </div>
        )}

        {/* 左上級距標籤 */}
        <span
          className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.style}`}
        >
          {badge.text} · {bike.displacementCc}cc
        </span>

        {/* 右上：圖鑑模式顯示「加入比對」，編輯模式顯示「點擊編輯」提示 */}
        {mode === 'browse' ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(bike.id);
            }}
            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 transition cursor-pointer ${
              isSelectedForCompare
                ? 'bg-[#526071] text-white'
                : 'bg-white/95 text-[#334155] hover:bg-white border border-[#CBD2DC]'
            }`}
          >
            {isSelectedForCompare && <Check className="w-3.5 h-3.5" />}
            {isSelectedForCompare ? '已選比對' : '加入比對'}
          </button>
        ) : (
          <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#526071] text-white">
            點擊編輯
          </span>
        )}
      </div>

      {/* 年式與配色快速切換列 */}
      {variants.length > 0 && (
        <div className="px-4 pt-2.5 flex flex-wrap items-center gap-1.5">
          {variants.map((v, idx) => {
            const label = [v.year, v.colorName].filter(Boolean).join(' ') || `版本 ${idx + 1}`;
            const isActive = idx === safeIdx;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition cursor-pointer border ${
                  isActive
                    ? 'bg-[#DCE2EA] border-[#526071] text-[#1E293B]'
                    : 'bg-[#ECEFF3] border-[#CBD2DC] text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* 卡片資訊 */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>
              {bike.brand} {bike.series ? `／ ${bike.series}` : ''}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#ECEFF3] text-[#334155] border border-[#CBD2DC]">
              {bike.bodyStyle}
            </span>
          </div>

          <h3 className="text-lg font-bold text-[#1E293B] leading-snug">{bike.model}</h3>

          {bike.visualCues && (
            <p className="text-xs text-[#3F4B5A] leading-relaxed">
              辨識重點：{bike.visualCues}
            </p>
          )}

          {bike.engineSound && <p className="text-xs text-[#64748B]">引擎：{bike.engineSound}</p>}

          {(bike.newPriceWan || bike.usedPriceWan) && (
            <div className="flex flex-wrap gap-2 pt-0.5 text-xs">
              {bike.newPriceWan && (
                <span className="px-2 py-0.5 rounded bg-[#ECEFF3] text-[#334155] border border-[#CBD2DC]">
                  全新：{bike.newPriceWan} 萬
                </span>
              )}
              {bike.usedPriceWan && (
                <span className="px-2 py-0.5 rounded bg-[#ECEFF3] text-[#334155] border border-[#CBD2DC]">
                  二手：{bike.usedPriceWan} 萬
                </span>
              )}
            </div>
          )}
        </div>

        {mode === 'edit' && (
          <div className="pt-2 border-t border-[#E2E7EE] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onEdit(bike)}
              className="px-2.5 py-1 rounded-lg bg-[#ECEFF3] hover:bg-[#E2E7EE] border border-[#CBD2DC] text-xs text-[#334155] font-medium flex items-center gap-1 cursor-pointer transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>編輯</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(bike.id)}
              className="px-2.5 py-1 rounded-lg bg-[#FBEAE9] hover:bg-[#F5D6D4] border border-[#E5B5B2] text-xs text-[#B93835] font-medium flex items-center gap-1 cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>刪除</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};