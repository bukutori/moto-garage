import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bike, BodyStyle, LicenseClass } from './types/bike';
import { INITIAL_BIKES } from './data/initialBikes';
import { FilterBar } from './components/FilterBar';
import { BikeCard } from './components/BikeCard';
import { AddBikeModal } from './components/AddBikeModal';
import { CompareModal } from './components/CompareModal';
import {
  exportBikesToJson,
  mergeImportedBikes,
  parseBikesJson,
  type ImportStrategy,
} from './utils/bikeJsonIo';
import {
  Plus,
  Columns2,
  BookOpen,
  Wrench,
  X,
  ImagePlus,
  Download,
  Upload,
} from 'lucide-react';

const STORAGE_KEY = 'moto_recognition_garage_v1';

export function App() {
  const [bikes, setBikes] = useState<Bike[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // 忽略解析錯誤
    }
    return INITIAL_BIKES;
  });

  // 兩種模式：'browse' (圖鑑與比對) | 'edit' (新增與修改)
  const [mode, setMode] = useState<'browse' | 'edit'>('browse');

  const [selectedBrand, setSelectedBrand] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<LicenseClass | 'ALL'>('ALL');
  const [selectedStyle, setSelectedStyle] = useState<BodyStyle | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBike, setEditingBike] = useState<Bike | null>(null);
  const [returnToBrowseAfterSave, setReturnToBrowseAfterSave] = useState(false);

  const [previewState, setPreviewState] = useState<{ bike: Bike; variantIdx: number } | null>(null);

  // JSON 匯入狀態
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImportBikes, setPendingImportBikes] = useState<Bike[] | null>(null);
  const [importStrategy, setImportStrategy] = useState<ImportStrategy>('merge_keep_existing');

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light-theme');
  }, []);

  // 若本機尚無儲存紀錄，嘗試載入 public/bikes.json 作為預設清單
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return;

    fetch(`${import.meta.env.BASE_URL}bikes.json`)
      .then((res) => (res.ok ? res.text() : null))
      .then((raw) => {
        if (!raw) return;
        const parsed = parseBikesJson(raw);
        if (parsed.length > 0) {
          setBikes(parsed);
        }
      })
      .catch(() => {
        // 尚無 bikes.json 或解析失敗時維持 INITIAL_BIKES
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bikes));
    } catch {
      alert('瀏覽器儲存空間已滿，建議刪除部分大圖或改用圖片網址');
    }
  }, [bikes]);

  const brands = useMemo(() => {
    return Array.from(new Set(bikes.map((b) => b.brand)));
  }, [bikes]);

  const filteredBikes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bikes.filter((bike) => {
      if (selectedBrand !== 'ALL' && bike.brand !== selectedBrand) return false;
      if (selectedClass !== 'ALL' && bike.licenseClass !== selectedClass) return false;
      if (selectedStyle !== 'ALL' && bike.bodyStyle !== selectedStyle) return false;
      if (!q) return true;

      const variantText =
        bike.variants?.map((v) => `${v.year || ''} ${v.colorName}`).join(' ') || '';

      const haystack = [
        bike.brand,
        bike.series,
        bike.model,
        bike.bodyStyle,
        bike.visualCues,
        bike.engineSound,
        bike.notes,
        variantText,
        String(bike.displacementCc),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [bikes, selectedBrand, selectedClass, selectedStyle, searchQuery]);

  const handleSaveBike = (bike: Bike) => {
    setBikes((prev) => {
      const exists = prev.some((item) => item.id === bike.id);
      if (exists) {
        return prev.map((item) => (item.id === bike.id ? bike : item));
      }
      return [bike, ...prev];
    });
    setEditingBike(null);
    setIsFormOpen(false);

    if (returnToBrowseAfterSave) {
      setMode('browse');
      setPreviewState({ bike, variantIdx: 0 });
      setReturnToBrowseAfterSave(false);
    }
  };

  const handleDeleteBike = (id: string) => {
    if (!confirm('確定要刪除這台車嗎？')) return;
    setBikes((prev) => prev.filter((item) => item.id !== id));
    setCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) {
        alert('一次最多比對 4 台車喔！');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handlePickJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseBikesJson(text);
      if (parsed.length === 0) {
        alert('這個 JSON 檔案裡沒有有效的車款資料喔！');
        return;
      }
      setPendingImportBikes(parsed);
    } catch {
      alert('讀取 JSON 失敗，請確認檔案格式是否正確');
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImportBikes) return;
    const result = mergeImportedBikes(bikes, pendingImportBikes, importStrategy);
    setBikes(result.nextBikes);
    setPendingImportBikes(null);
    alert(
      `匯入完成！新增 ${result.addedCount} 台、更新 ${result.updatedCount} 台、略過重複 ${result.skippedCount} 台。`
    );
  };

  const bikesToCompare = useMemo(
    () => bikes.filter((b) => compareIds.includes(b.id)),
    [bikes, compareIds]
  );

  return (
    <div className="min-h-screen bg-[#ECEFF3] text-[#1E293B] pb-24 transition-colors">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-1">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#1E293B]">
              バイク図鑑
            </h1>
            <p className="text-sm text-[#526071] mt-1">
              目前已收錄 <span className="text-[#3B4A5E] font-semibold">{bikes.length}</span> 台，篩選後顯示{' '}
              <span className="text-[#1E293B] font-semibold">{filteredBikes.length}</span> 台
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {mode === 'edit' && (
              <button
                type="button"
                onClick={() => {
                  setReturnToBrowseAfterSave(false);
                  setEditingBike(null);
                  setIsFormOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#526071] hover:bg-[#3F4B5A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-4 h-4" />
                <span>新增車款</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => exportBikesToJson(bikes)}
              title="匯出目前車庫為 JSON 檔"
              className="px-3 py-2 rounded-xl bg-white hover:bg-[#E2E7EE] border border-[#CBD2DC] text-xs text-[#334155] flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#526071]" />
              <span>匯出</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="匯入 JSON 車庫檔"
              className="px-3 py-2 rounded-xl bg-white hover:bg-[#E2E7EE] border border-[#CBD2DC] text-xs text-[#334155] flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-[#526071]" />
              <span>匯入</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handlePickJsonFile}
              className="hidden"
            />

            {/* 模式切換固定位置 */}
            <div className="inline-flex rounded-xl bg-[#DCE2EA] p-1 border border-[#C3CBD6] shrink-0">
              <button
                type="button"
                onClick={() => setMode('browse')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'browse'
                    ? 'bg-[#526071] text-white'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>圖鑑 / 比對</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'edit'
                    ? 'bg-[#526071] text-white'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>新增 / 修改</span>
              </button>
            </div>
          </div>
        </header>

        {mode === 'edit' && (
          <div className="px-4 py-2.5 rounded-xl bg-white border border-[#8E9BAE] text-xs text-[#334155] flex items-center justify-between">
            <span>目前為「新增 / 修改模式」：點擊任意車輛圖片或「編輯」即可修改資料、新增不同年式與顏色照片。</span>
            <button
              type="button"
              onClick={() => setMode('browse')}
              className="underline font-semibold ml-3 shrink-0 cursor-pointer text-[#526071]"
            >
              完成並回到圖鑑
            </button>
          </div>
        )}

        <FilterBar
          brands={brands}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          selectedClass={selectedClass}
          onSelectClass={setSelectedClass}
          selectedStyle={selectedStyle}
          onSelectStyle={setSelectedStyle}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onResetFilters={() => {
            setSelectedBrand('ALL');
            setSelectedClass('ALL');
            setSelectedStyle('ALL');
            setSearchQuery('');
          }}
        />

        {filteredBikes.length === 0 ? (
          <div className="text-center py-16 bg-white border border-[#CBD2DC] rounded-2xl text-[#64748B]">
            沒有符合條件的車款，試試重設篩選或切換到「新增 / 修改」加入一台！
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBikes.map((bike) => (
              <BikeCard
                key={bike.id}
                bike={bike}
                mode={mode}
                isSelectedForCompare={compareIds.includes(bike.id)}
                onToggleCompare={handleToggleCompare}
                onEdit={(b) => {
                  setReturnToBrowseAfterSave(false);
                  setEditingBike(b);
                  setIsFormOpen(true);
                }}
                onDelete={handleDeleteBike}
                onPreview={(b, idx) => setPreviewState({ bike: b, variantIdx: idx })}
              />
            ))}
          </div>
        )}
      </div>

      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-white border border-[#8E9BAE] shadow-lg rounded-2xl px-4 py-3 flex items-center gap-4">
          <span className="text-sm text-[#334155]">
            已選 <strong className="text-[#526071]">{compareIds.length}</strong> / 4 台車
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-[#526071] hover:bg-[#3F4B5A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Columns2 className="w-4 h-4" />
            <span>開始比對</span>
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="text-xs text-[#64748B] hover:text-[#1E293B] cursor-pointer"
          >
            清除
          </button>
        </div>
      )}

      {previewState && (
        <PreviewModal
          bike={previewState.bike}
          initialIdx={previewState.variantIdx}
          onClose={() => setPreviewState(null)}
          onSwitchToEdit={(b) => {
            setPreviewState(null);
            setReturnToBrowseAfterSave(true);
            setEditingBike(b);
            setIsFormOpen(true);
          }}
        />
      )}

     <AddBikeModal
        isOpen={isFormOpen}
        editingBike={editingBike}
        brands={brands}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBike(null);
          if (returnToBrowseAfterSave) {
            setMode('browse');
            setReturnToBrowseAfterSave(false);
          }
        }}
        onSave={handleSaveBike}
      />

      {isCompareOpen && (
        <CompareModal
          bikes={bikesToCompare}
          onClose={() => setIsCompareOpen(false)}
          onRemove={handleToggleCompare}
        />
      )}

      {/* JSON 匯入重複處理彈窗 */}
      {pendingImportBikes && (
        <div className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-4">
          <div className="bg-white border border-[#CBD2DC] rounded-2xl w-full max-w-md p-6 space-y-4 text-sm shadow-xl">
            <h3 className="text-lg font-bold text-[#1E293B]">
              準備匯入 {pendingImportBikes.length} 台車款
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              如果匯入的車款與目前圖鑑有重複（同 ID 或同品牌＋同車名），你想怎麼處理？
            </p>

            <div className="space-y-2">
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC] cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'merge_keep_existing'}
                  onChange={() => setImportStrategy('merge_keep_existing')}
                  className="mt-0.5 accent-[#526071]"
                />
                <div>
                  <div className="font-semibold text-[#1E293B]">合併並保留現有（最安全）</div>
                  <div className="text-xs text-[#64748B]">只加入新車，重複的車款保留你目前這台的資料。</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC] cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'merge_overwrite_existing'}
                  onChange={() => setImportStrategy('merge_overwrite_existing')}
                  className="mt-0.5 accent-[#526071]"
                />
                <div>
                  <div className="font-semibold text-[#1E293B]">合併並以匯入覆蓋重複</div>
                  <div className="text-xs text-[#64748B]">加入新車，遇到重複車款則用匯入檔案的內容更新。</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC] cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'replace_all'}
                  onChange={() => setImportStrategy('replace_all')}
                  className="mt-0.5 accent-[#526071]"
                />
                <div>
                  <div className="font-semibold text-[#B93835]">完全覆蓋目前清單</div>
                  <div className="text-xs text-[#64748B]">清空目前所有車款，完全改用匯入檔案的內容。</div>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingImportBikes(null)}
                className="px-4 py-2 rounded-lg bg-[#E2E7EE] text-[#334155] hover:bg-[#D5DCE6] cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg bg-[#526071] text-white font-semibold hover:bg-[#3F4B5A] cursor-pointer"
              >
                確認匯入
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewModal({
  bike,
  initialIdx,
  onClose,
  onSwitchToEdit,
}: {
  bike: Bike;
  initialIdx: number;
  onClose: () => void;
  onSwitchToEdit: (bike: Bike) => void;
}) {
  const variants =
    bike.variants && bike.variants.length > 0
      ? bike.variants
      : bike.imageUrl
        ? [{ id: 'legacy', colorName: '預設外觀', imageUrl: bike.imageUrl }]
        : [];

  const [idx, setIdx] = useState(initialIdx < variants.length ? initialIdx : 0);
  const current = variants[idx];
  const imgUrl = current?.imageUrl || bike.imageUrl;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1E293B]/50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-[#CBD2DC] rounded-2xl w-full max-w-2xl overflow-hidden my-auto shadow-xl"
      >
        <div className="relative aspect-[16/10] w-full bg-[#E2E7EE] flex items-center justify-center">
          {imgUrl ? (
            <img src={imgUrl} alt={bike.model} className="w-full h-full object-contain" />
          ) : (
            <div className="flex flex-col items-center text-[#64748B]">
              <ImagePlus className="w-10 h-10 mb-2" />
              <span className="text-sm">尚未上傳此車款圖片</span>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-[#334155] hover:bg-white shadow cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#64748B]">
                {bike.brand} {bike.series ? `· ${bike.series}` : ''} · {bike.bodyStyle} ·{' '}
                {bike.displacementCc}cc
              </p>
              <h2 className="text-xl font-bold text-[#1E293B] mt-0.5">{bike.model}</h2>
            </div>

            <button
              type="button"
              onClick={() => onSwitchToEdit(bike)}
              className="px-3 py-1.5 rounded-lg bg-[#E2E7EE] hover:bg-[#D5DCE6] text-xs text-[#334155] font-medium cursor-pointer shrink-0"
            >
              補圖 / 編輯此車
            </button>
          </div>

          {variants.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs text-[#64748B]">切換年式與配色：</span>
              <div className="flex flex-wrap gap-2">
                {variants.map((v, i) => (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => setIdx(i)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer transition ${
                      i === idx
                        ? 'bg-[#526071] text-white border-[#526071]'
                        : 'bg-[#ECEFF3] text-[#334155] border-[#CBD2DC] hover:bg-[#E2E7EE]'
                    }`}
                  >
                    {[v.year, v.colorName].filter(Boolean).join(' ') || `版本 ${i + 1}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC]">
              <span className="text-[#64748B] block">全新售價</span>
              <strong className="text-[#1E293B]">{bike.newPriceWan ? `${bike.newPriceWan} 萬` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC]">
              <span className="text-[#64748B] block">二手市場價</span>
              <strong className="text-[#1E293B]">{bike.usedPriceWan ? `${bike.usedPriceWan} 萬` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC]">
              <span className="text-[#64748B] block">座高</span>
              <strong className="text-[#1E293B]">{bike.seatHeightMm ? `${bike.seatHeightMm} mm` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-[#ECEFF3] border border-[#CBD2DC]">
              <span className="text-[#64748B] block">裝備重</span>
              <strong className="text-[#1E293B]">{bike.wetWeightKg ? `${bike.wetWeightKg} kg` : '—'}</strong>
            </div>
          </div>

          {bike.visualCues && (
            <p className="text-sm text-[#3F4B5A]">
              <strong>認車辨識重點：</strong>
              {bike.visualCues}
            </p>
          )}
          {bike.engineSound && (
            <p className="text-sm text-[#334155]">
              <strong>引擎與配備：</strong>
              {bike.engineSound}
            </p>
          )}
          {bike.notes && (
            <p className="text-xs text-[#475569] bg-[#ECEFF3] p-3 rounded-xl border border-[#CBD2DC]">
              {bike.notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}