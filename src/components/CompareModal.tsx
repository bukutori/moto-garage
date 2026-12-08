import React from 'react';
import type { Bike } from '../types/bike';
import { X, ImagePlus } from 'lucide-react';

interface CompareModalProps {
  bikes: Bike[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({ bikes, onClose, onRemove }) => {
  if (bikes.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-5xl p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-100">多車並排比對（共 {bikes.length} 台）</h2>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-2 pr-4 w-32">比較項目</th>
                {bikes.map((bike) => (
                  <th key={bike.id} className="py-2 px-3 min-w-44 text-zinc-100">
                    <div className="flex items-center justify-between gap-2">
                      <span>{bike.model}</span>
                      <button
                        onClick={() => onRemove(bike.id)}
                        className="text-xs text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        移除
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              <tr>
                <td className="py-3 pr-4 text-zinc-400">外觀圖片</td>
                {bikes.map((bike) => {
                  const thumb = bike.variants?.find((v) => v.imageUrl)?.imageUrl || bike.imageUrl;
                  return (
                    <td key={bike.id} className="py-3 px-3">
                      <div className="aspect-[16/10] w-full rounded-lg bg-zinc-950 overflow-hidden flex items-center justify-center border border-zinc-800">
                        {thumb ? (
                          <img src={thumb} alt={bike.model} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs text-zinc-500 flex items-center gap-1">
                            <ImagePlus className="w-4 h-4" /> 未放圖
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">品牌 / 車系</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">
                    {b.brand} {b.series ? `· ${b.series}` : ''}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">排氣量 / 牌色</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">
                    {b.displacementCc}cc（
                    {b.licenseClass === 'white' ? '⚪ 白牌' : b.licenseClass === 'yellow' ? '🟡 黃牌' : '🔴 紅牌'}
                    ）
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">車型</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">{b.bodyStyle}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">全新建議售價</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">
                    {b.newPriceWan ? `${b.newPriceWan} 萬` : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">二手市場價</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">
                    {b.usedPriceWan ? `${b.usedPriceWan} 萬` : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">收錄年式/配色</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-xs text-zinc-300">
                    {b.variants && b.variants.length > 0
                      ? b.variants.map((v) => [v.year, v.colorName].filter(Boolean).join(' ')).join('、')
                      : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">辨識特徵</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-amber-300/90">{b.visualCues || '—'}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">引擎</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">{b.engineSound || '—'}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-zinc-400">座高 / 車重</td>
                {bikes.map((b) => (
                  <td key={b.id} className="py-2.5 px-3 text-zinc-200">
                    {b.seatHeightMm ? `${b.seatHeightMm}mm` : '—'} / {b.wetWeightKg ? `${b.wetWeightKg}kg` : '—'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};