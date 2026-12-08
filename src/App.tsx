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
  Sun,
  Moon,
  BookOpen,
  Wrench,
  X,
  ImagePlus,
  Download,
  Upload,
} from 'lucide-react';

const STORAGE_KEY = 'moto_recognition_garage_v1';
const THEME_KEY = 'moto_garage_theme';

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

  const [isDark, setIsDark] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    return savedTheme ? savedTheme === 'dark' : true;
  });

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

  useEffect(() => {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    document.documentElement.classList.toggle('light-theme', !isDark);
  }, [isDark]);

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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24 transition-colors">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">重機 / 輕檔車 認車與比對圖鑑</h1>
            <p className="text-sm text-zinc-400 mt-1">
              目前已收錄 <span className="text-amber-400 font-semibold">{bikes.length}</span> 台，篩選後顯示{' '}
              <span className="text-zinc-200 font-semibold">{filteredBikes.length}</span> 台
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
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-4 h-4" />
                <span>新增車款</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => exportBikesToJson(bikes)}
              title="匯出目前車庫為 JSON 檔"
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>匯出</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="匯入 JSON 車庫檔"
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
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
            <div className="inline-flex rounded-xl bg-zinc-900 p-1 border border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={() => setMode('browse')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  mode === 'browse'
                    ? 'bg-amber-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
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
                    ? 'bg-amber-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>新增 / 修改</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              title={isDark ? '切換為白天模式' : '切換為晚上模式'}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 flex items-center gap-1.5 cursor-pointer transition shrink-0"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
              )}
              <span>{isDark ? '白天' : '晚上'}</span>
            </button>
          </div>
        </header>

        {mode === 'edit' && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-between">
            <span>目前為「新增 / 修改模式」：點擊任意車輛圖片或「編輯」即可修改資料、新增不同年式與顏色照片。</span>
            <button
              type="button"
              onClick={() => setMode('browse')}
              className="underline font-semibold ml-3 shrink-0 cursor-pointer"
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
          <div className="text-center py-16 bg-zinc-900/50 border border-zinc-800/80 rounded-2xl text-zinc-400">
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
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-zinc-900 border border-amber-500/50 shadow-2xl rounded-2xl px-4 py-3 flex items-center gap-4">
          <span className="text-sm text-zinc-200">
            已選 <strong className="text-amber-400">{compareIds.length}</strong> / 4 台車
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Columns2 className="w-4 h-4" />
            <span>開始比對</span>
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-4 text-sm">
            <h3 className="text-lg font-bold text-zinc-100">
              準備匯入 {pendingImportBikes.length} 台車款
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              如果匯入的車款與目前圖鑑有重複（同 ID 或同品牌＋同車名），你想怎麼處理？
            </p>

            <div className="space-y-2">
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800 cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'merge_keep_existing'}
                  onChange={() => setImportStrategy('merge_keep_existing')}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold text-zinc-100">合併並保留現有（最安全）</div>
                  <div className="text-xs text-zinc-400">只加入新車，重複的車款保留你目前這台的資料。</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800 cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'merge_overwrite_existing'}
                  onChange={() => setImportStrategy('merge_overwrite_existing')}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold text-zinc-100">合併並以匯入覆蓋重複</div>
                  <div className="text-xs text-zinc-400">加入新車，遇到重複車款則用匯入檔案的內容更新。</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800 cursor-pointer">
                <input
                  type="radio"
                  name="importStrategy"
                  checked={importStrategy === 'replace_all'}
                  onChange={() => setImportStrategy('replace_all')}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-semibold text-rose-300">完全覆蓋目前清單</div>
                  <div className="text-xs text-zinc-400">清空目前所有車款，完全改用匯入檔案的內容。</div>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingImportBikes(null)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold hover:bg-amber-400 cursor-pointer"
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
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden my-auto"
      >
        <div className="relative aspect-[16/10] w-full bg-zinc-950 flex items-center justify-center">
          {imgUrl ? (
            <img src={imgUrl} alt={bike.model} className="w-full h-full object-contain" />
          ) : (
            <div className="flex flex-col items-center text-zinc-500">
              <ImagePlus className="w-10 h-10 mb-2" />
              <span className="text-sm">尚未上傳此車款圖片</span>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-2 rounded-full bg-zinc-900/80 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-400">
                {bike.brand} {bike.series ? `· ${bike.series}` : ''} · {bike.bodyStyle} ·{' '}
                {bike.displacementCc}cc
              </p>
              <h2 className="text-xl font-bold text-zinc-100 mt-0.5">{bike.model}</h2>
            </div>

            <button
              type="button"
              onClick={() => onSwitchToEdit(bike)}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 cursor-pointer shrink-0"
            >
              補圖 / 編輯此車
            </button>
          </div>

          {variants.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs text-zinc-400">切換年式與配色：</span>
              <div className="flex flex-wrap gap-2">
                {variants.map((v, i) => (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => setIdx(i)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer transition ${
                      i === idx
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                    }`}
                  >
                    {[v.year, v.colorName].filter(Boolean).join(' ') || `版本 ${i + 1}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
              <span className="text-zinc-400 block">全新售價</span>
              <strong className="text-zinc-100">{bike.newPriceWan ? `${bike.newPriceWan} 萬` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
              <span className="text-zinc-400 block">二手市場價</span>
              <strong className="text-zinc-100">{bike.usedPriceWan ? `${bike.usedPriceWan} 萬` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
              <span className="text-zinc-400 block">座高</span>
              <strong className="text-zinc-100">{bike.seatHeightMm ? `${bike.seatHeightMm} mm` : '—'}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950/70 border border-zinc-800">
              <span className="text-zinc-400 block">裝備重</span>
              <strong className="text-zinc-100">{bike.wetWeightKg ? `${bike.wetWeightKg} kg` : '—'}</strong>
            </div>
          </div>

          {bike.visualCues && (
            <p className="text-sm text-amber-300/90">
              <strong>認車辨識重點：</strong>
              {bike.visualCues}
            </p>
          )}
          {bike.engineSound && (
            <p className="text-sm text-zinc-300">
              <strong>引擎與配備：</strong>
              {bike.engineSound}
            </p>
          )}
          {bike.notes && (
            <p className="text-xs text-zinc-400 bg-zinc-950/70 p-3 rounded-xl border border-zinc-800">
              {bike.notes}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;