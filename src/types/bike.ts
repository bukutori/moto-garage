export type LicenseClass = 'white' | 'yellow' | 'red';

export type BodyStyle =
  | '仿賽 (有殼)'
  | '街車 (無殼)'
  | '復古 / Scrambler'
  | '美式巡航'
  | '越野 / 多功能'
  | '迷你檔車 / 國民車';

export interface BikeVariant {
  id: string;
  year?: string;     // 年式，例如 "2024"
  colorName: string; // 顏色名稱，例如 "經典藍"、"消光黑"
  imageUrl?: string; // 該年式配色的圖片
}

export interface Bike {
  id: string;
  brand: string;
  series?: string;
  model: string;
  displacementCc: number;
  licenseClass: LicenseClass;
  bodyStyle: BodyStyle;

  // 多組年式與配色圖片（第一組會當作預設封面）
  variants?: BikeVariant[];
  // 向下相容舊資料的單張圖片欄位
  imageUrl?: string;

  // 價格欄位（支援填數字或區間文字，如 "14.8" 或 "8.5~10"）
  newPriceWan?: string;  // 全新建議售價（萬元）
  usedPriceWan?: string; // 二手市場價（萬元）

  visualCues?: string;
  engineSound?: string;
  seatHeightMm?: number;
  wetWeightKg?: number;
  notes?: string;
}