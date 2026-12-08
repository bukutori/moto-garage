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
  white: { text: '⚪ 白牌', style: 'bg-white text-black border border-zinc-300' },
  yellow: { text: '🟡 黃牌', style: 'bg-amber-400 text-black' },
  red: { text: '🔴 紅牌', style: 'bg-rose-600 text-white' },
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
  // 整合 variants 與舊版 imageUrl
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
      className={`group rounded-2xl bg-zinc-900 border transition overflow-hidden flex flex-col ${
        isSelectedForCompare
          ? 'border-amber-400 ring-2 ring-amber-400/30'
          : 'border-zinc-800 hover:border-zinc-700'
      }`}
    >
      {/* 圖片區：圖鑑模式點開大圖檢視，編輯模式點開修改表單 */}
      <div
        onClick={handleImageClick}
        title={mode === 'edit' ? '點擊編輯車輛與補圖' : '點擊檢視大圖與詳細認車資訊'}
        className="relative aspect-[16/10] w-full bg-zinc-950 flex items-center justify-center overflow-hidden cursor-pointer"
      >
        {displayImage ? (
          <img
            src={displayImage}
            alt={`${bike.brand} ${bike.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-zinc-500 p-4 text-center">
            {mode === 'edit' ? (
              <>
                <ImagePlus className="w-7 h-7 mb-1.5 text-amber-400/80" />
                <span className="text-xs font-medium text-zinc-300">圖片預留區（點此補圖）</span>
              </>
            ) : (
              <>
                <Eye className="w-7 h-7 mb-1.5 text-zinc-600 group-hover:text-amber-400 transition" />
                <span className="text-xs font-medium">尚無圖片（切換「編輯模式」可新增）</span>
              </>
            )}
          </div>
        )}

        {/* 左上級距標籤 */}
        <span
          className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-xs font-bold shadow ${badge.style}`}
        >
          {badge.text} · {bike.displacementCc}cc
        </span>

        {/* 右上：圖鑑模式顯示「加入比對」，編輯模式顯示「編輯中」提示 */}
        {mode === 'browse' ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(bike.id);
            }}
            className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 shadow transition cursor-pointer ${
              isSelectedForCompare
                ? 'bg-amber-400 text-zinc-950'
                : 'bg-zinc-900/85 text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            {isSelectedForCompare && <Check className="w-3.5 h-3.5" />}
            {isSelectedForCompare ? '已選比對' : '加入比對'}
          </button>
        ) : (
          <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500 text-zinc-950 shadow">
            點擊編輯
          </span>
        )}
      </div>

      {/* 年式與配色快速切換列（若有設定多個顏色/年式） */}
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
                    ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                    : 'bg-zinc-800/70 border-zinc-700/70 text-zinc-400 hover:text-zinc-200'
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
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              {bike.brand} {bike.series ? `／ ${bike.series}` : ''}
            </span>
            <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">{bike.bodyStyle}</span>
          </div>

          <h3 className="text-lg font-bold text-zinc-100 leading-snug">{bike.model}</h3>

          {bike.visualCues && (
            <p className="text-xs text-amber-300/90 leading-relaxed">
              辨識重點：{bike.visualCues}
            </p>
          )}

          {bike.engineSound && <p className="text-xs text-zinc-400">引擎：{bike.engineSound}</p>}

          {/* 售價資訊（有填才顯示） */}
          {(bike.newPriceWan || bike.usedPriceWan) && (
            <div className="flex flex-wrap gap-2 pt-0.5 text-xs">
              {bike.newPriceWan && (
                <span className="px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-200">
                  全新：{bike.newPriceWan} 萬
                </span>
              )}
              {bike.usedPriceWan && (
                <span className="px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-300">
                  二手：{bike.usedPriceWan} 萬
                </span>
              )}
            </div>
          )}

          {bike.notes && (
            <p className="text-xs text-zinc-400 bg-zinc-950/70 rounded-lg p-2 border border-zinc-800/80">
              {bike.notes}
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
          <span>
            {bike.seatHeightMm ? `座高 ${bike.seatHeightMm}mm` : '座高 —'}
            {' · '}
            {bike.wetWeightKg ? `重 ${bike.wetWeightKg}kg` : '車重 —'}
          </span>

          {mode === 'edit' ? (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onEdit(bike)}
                className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 flex items-center gap-1 transition cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>編輯</span>
              </button>
              <button
                onClick={() => onDelete(bike.id)}
                className="p-1.5 rounded-lg hover:bg-rose-950 text-rose-400 transition cursor-pointer"
                title="刪除"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onPreview(bike, safeIdx)}
              className="text-zinc-400 hover:text-amber-400 transition cursor-pointer"
            >
              檢視詳情 →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};