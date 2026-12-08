import React, { useEffect, useState } from 'react';
import type { Bike, BikeVariant, BodyStyle, LicenseClass } from '../types/bike';
import { compressImageFile } from '../utils/imageCompress';
import { X, Upload, Plus, Trash2 } from 'lucide-react';

interface AddBikeModalProps {
  isOpen: boolean;
  editingBike: Bike | null;
  onClose: () => void;
  onSave: (bike: Bike) => void;
}

const BODY_STYLES: BodyStyle[] = [
  '仿賽 (有殼)',
  '街車 (無殼)',
  '復古 / Scrambler',
  '美式巡航',
  '越野 / 多功能',
  '迷你檔車 / 國民車',
];

export const AddBikeModal: React.FC<AddBikeModalProps> = ({
  isOpen,
  editingBike,
  onClose,
  onSave,
}) => {
  const [brand, setBrand] = useState('Honda');
  const [series, setSeries] = useState('');
  const [model, setModel] = useState('');
  const [displacementCc, setDisplacementCc] = useState('250');
  const [licenseClass, setLicenseClass] = useState<LicenseClass>('white');
  const [bodyStyle, setBodyStyle] = useState<BodyStyle>('街車 (無殼)');

  const [newPriceWan, setNewPriceWan] = useState('');
  const [usedPriceWan, setUsedPriceWan] = useState('');

  const [variants, setVariants] = useState<BikeVariant[]>([]);

  const [visualCues, setVisualCues] = useState('');
  const [engineSound, setEngineSound] = useState('');
  const [seatHeightMm, setSeatHeightMm] = useState('');
  const [wetWeightKg, setWetWeightKg] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingBike) {
      setBrand(editingBike.brand);
      setSeries(editingBike.series || '');
      setModel(editingBike.model);
      setDisplacementCc(String(editingBike.displacementCc));
      setLicenseClass(editingBike.licenseClass);
      setBodyStyle(editingBike.bodyStyle);
      setNewPriceWan(editingBike.newPriceWan || '');
      setUsedPriceWan(editingBike.usedPriceWan || '');

      if (editingBike.variants && editingBike.variants.length > 0) {
        setVariants(editingBike.variants);
      } else if (editingBike.imageUrl) {
        setVariants([{ id: `v-${Date.now()}`, year: '', colorName: '預設外觀', imageUrl: editingBike.imageUrl }]);
      } else {
        setVariants([]);
      }

      setVisualCues(editingBike.visualCues || '');
      setEngineSound(editingBike.engineSound || '');
      setSeatHeightMm(editingBike.seatHeightMm ? String(editingBike.seatHeightMm) : '');
      setWetWeightKg(editingBike.wetWeightKg ? String(editingBike.wetWeightKg) : '');
      setNotes(editingBike.notes || '');
    } else {
      setBrand('Honda');
      setSeries('');
      setModel('');
      setDisplacementCc('250');
      setLicenseClass('white');
      setBodyStyle('街車 (無殼)');
      setNewPriceWan('');
      setUsedPriceWan('');
      setVariants([]);
      setVisualCues('');
      setEngineSound('');
      setSeatHeightMm('');
      setWetWeightKg('');
      setNotes('');
    }
  }, [editingBike, isOpen]);

  if (!isOpen) return null;

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      { id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, year: '', colorName: '', imageUrl: '' },
    ]);
  };

  const handleUpdateVariant = (id: string, patch: Partial<BikeVariant>) => {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const handleRemoveVariant = (id: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const handleVariantFileChange = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      handleUpdateVariant(id, { imageUrl: compressed });
    } catch {
      alert('圖片處理失敗，請換一張圖片試試');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!model.trim() || !brand.trim()) return;

    // 過濾掉完全空白的版本列
    const cleanedVariants = variants
      .filter((v) => v.year?.trim() || v.colorName.trim() || v.imageUrl?.trim())
      .map((v) => ({
        ...v,
        year: v.year?.trim() || undefined,
        colorName: v.colorName.trim() || '未命名配色',
        imageUrl: v.imageUrl?.trim() || undefined,
      }));

    const coverImage = cleanedVariants.find((v) => v.imageUrl)?.imageUrl;

    onSave({
      id: editingBike?.id || `${brand.toLowerCase()}-${model.toLowerCase()}-${Date.now()}`,
      brand: brand.trim(),
      series: series.trim() || undefined,
      model: model.trim(),
      displacementCc: Number(displacementCc) || 0,
      licenseClass,
      bodyStyle,
      variants: cleanedVariants.length > 0 ? cleanedVariants : undefined,
      imageUrl: coverImage,
      newPriceWan: newPriceWan.trim() || undefined,
      usedPriceWan: usedPriceWan.trim() || undefined,
      visualCues: visualCues.trim() || undefined,
      engineSound: engineSound.trim() || undefined,
      seatHeightMm: seatHeightMm ? Number(seatHeightMm) : undefined,
      wetWeightKg: wetWeightKg ? Number(wetWeightKg) : undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-100">
            {editingBike ? `編輯車款：${editingBike.model}` : '新增重機 / 輕檔車'}
          </h2>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {/* 基本車名與分類 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">品牌 *</label>
              <input
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Honda / Yamaha / Suzuki"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">車系</label>
              <input
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                placeholder="CBR / CB / MT / R系列"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">車款名稱 *</label>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="例如：XSR 155、CB350"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">排氣量 (cc)</label>
              <input
                type="number"
                value={displacementCc}
                onChange={(e) => setDisplacementCc(e.target.value)}
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">台灣牌照</label>
              <select
                value={licenseClass}
                onChange={(e) => setLicenseClass(e.target.value as LicenseClass)}
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              >
                <option value="white">⚪ 白牌</option>
                <option value="yellow">🟡 黃牌</option>
                <option value="red">🔴 紅牌</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">車型分類</label>
              <select
                value={bodyStyle}
                onChange={(e) => setBodyStyle(e.target.value as BodyStyle)}
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              >
                {BODY_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 全新售價 & 二手市場價 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">全新建議售價（萬元）</label>
              <input
                value={newPriceWan}
                onChange={(e) => setNewPriceWan(e.target.value)}
                placeholder="例如：14.8 或 29.8"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">二手市場價（萬元）</label>
              <input
                value={usedPriceWan}
                onChange={(e) => setUsedPriceWan(e.target.value)}
                placeholder="例如：8.5~10"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
          </div>

          {/* 年式與配色圖片庫 */}
          <div className="space-y-2.5 p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-zinc-200">年式與配色圖片庫</span>
                <p className="text-[11px] text-zinc-400">可為同一台車新增多個年式或顏色，在圖鑑卡片上直接切換</p>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>新增年式/顏色</span>
              </button>
            </div>

            {variants.length === 0 ? (
              <div className="text-center py-4 text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
                目前尚未新增任何年式或配色（可點右上角按鈕新增，或先留空）
              </div>
            ) : (
              <div className="space-y-2.5">
                {variants.map((v, idx) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500 w-5">#{idx + 1}</span>
                      <input
                        value={v.year || ''}
                        onChange={(e) => handleUpdateVariant(v.id, { year: e.target.value })}
                        placeholder="年式 (如 2024)"
                        className="w-28 bg-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-100 border border-zinc-700"
                      />
                      <input
                        value={v.colorName}
                        onChange={(e) => handleUpdateVariant(v.id, { colorName: e.target.value })}
                        placeholder="顏色名稱 (如 經典藍、消光黑)"
                        className="flex-1 bg-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-100 border border-zinc-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(v.id)}
                        className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        title="刪除此配色"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pl-7">
                      <input
                        value={v.imageUrl || ''}
                        onChange={(e) => handleUpdateVariant(v.id, { imageUrl: e.target.value })}
                        placeholder="貼上此配色的圖片網址，或按右側選圖"
                        className="flex-1 bg-zinc-800 rounded px-2.5 py-1.5 text-xs text-zinc-100 border border-zinc-700"
                      />
                      <label className="px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-200 flex items-center gap-1 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>選圖</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleVariantFileChange(v.id, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 認車特徵與基本數據 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">認車外觀特徵</label>
              <input
                value={visualCues}
                onChange={(e) => setVisualCues(e.target.value)}
                placeholder="例如：圓燈、倒叉、毛毛蟲坐墊"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">引擎 / 亮點配備</label>
              <input
                value={engineSound}
                onChange={(e) => setEngineSound(e.target.value)}
                placeholder="例如：水冷單缸 · VVA · 滑離"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">座高 (mm)</label>
              <input
                type="number"
                value={seatHeightMm}
                onChange={(e) => setSeatHeightMm(e.target.value)}
                placeholder="例如：810"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">裝備重 (kg)</label>
              <input
                type="number"
                value={wetWeightKg}
                onChange={(e) => setWetWeightKg(e.target.value)}
                placeholder="例如：137"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">個人備註 / 年式差異筆記</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例如：2023年後改倒叉、或是這台跟哪台是雙生車..."
              className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-zinc-100 border border-zinc-700"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold hover:bg-amber-400 cursor-pointer"
            >
              儲存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};