import type { Bike } from '../types/bike';

export type ImportStrategy = 'merge_keep_existing' | 'merge_overwrite_existing' | 'replace_all';

// 匯出成 .json 檔下載
export function exportBikesToJson(bikes: Bike[]): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    bikes,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);

  const dateStr = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `moto-garage-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// 解析上傳的 JSON 文字（相容 { bikes: [...] } 或直接 [...] 格式）
export function parseBikesJson(rawText: string): Bike[] {
  const parsed = JSON.parse(rawText);
  const list = Array.isArray(parsed) ? parsed : parsed?.bikes;

  if (!Array.isArray(list)) {
    throw new Error('JSON 格式不正確，找不到車款陣列');
  }

  return list.filter(
    (item): item is Bike =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.brand === 'string' &&
      typeof item.model === 'string'
  );
}

// 判斷兩台車是否視為同一筆（比對 id 或 品牌+車名）
function isSameBike(a: Bike, b: Bike): boolean {
  if (a.id === b.id) return true;
  return (
    a.brand.trim().toLowerCase() === b.brand.trim().toLowerCase() &&
    a.model.trim().toLowerCase() === b.model.trim().toLowerCase()
  );
}

// 合併／覆蓋車款清單，並回傳統計結果
export function mergeImportedBikes(
  currentBikes: Bike[],
  importedBikes: Bike[],
  strategy: ImportStrategy
): {
  nextBikes: Bike[];
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
} {
  if (strategy === 'replace_all') {
    return {
      nextBikes: importedBikes,
      addedCount: importedBikes.length,
      updatedCount: 0,
      skippedCount: 0,
    };
  }

  const nextBikes = [...currentBikes];
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const incoming of importedBikes) {
    const existingIdx = nextBikes.findIndex((existing) => isSameBike(existing, incoming));

    if (existingIdx === -1) {
      nextBikes.unshift(incoming);
      addedCount += 1;
    } else if (strategy === 'merge_overwrite_existing') {
      nextBikes[existingIdx] = {
        ...incoming,
        id: nextBikes[existingIdx].id, // 保留原本的 id，避免破壞比對選取狀態
      };
      updatedCount += 1;
    } else {
      // merge_keep_existing：保留現有資料，跳過重複
      skippedCount += 1;
    }
  }

  return { nextBikes, addedCount, updatedCount, skippedCount };
}