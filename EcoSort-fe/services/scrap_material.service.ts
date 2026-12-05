import api from "../constants/api";

export type ScrapMaterialPrice = {
  id: number;
  name: string;
  name_vi?: string | null;
  display_name?: string | null;
  category_id?: number | null;
  category_name?: string | null;
  waste_item_id?: number | null;
  unit: string;
  min_price: number | string | null;
  max_price: number | string | null;
  display_image_url?: string | null;
  image_url?: string | null;
  description?: string | null;
  is_recyclable?: boolean | null;
  ai_label?: string | null;
};

export const normalizePriceText = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("vi")
    .trim();

// Catalog names are Vietnamese ("Rác thải điện tử", nhóm "Chất thải nguy hại"),
// while the post form stores a short key such as "electronic".
const PRICE_CATEGORY_ALIASES: Record<string, string[]> = {
  plastic: ["plastic", "nhua"],
  paper: ["paper", "giay", "carton", "cardboard"],
  metal: [
    "metal",
    "kim loai",
    "aluminum",
    "aluminium",
    "steel",
    "iron",
    "copper",
  ],
  glass: ["glass", "thuy tinh"],
  organic: ["organic", "huu co", "food waste", "rac huu co"],
  hazardous: ["hazardous", "nguy hai", "chat thai nguy hai", "battery", "pin"],
  electronic: [
    "electronic",
    "dien tu",
    "rac thai dien tu",
    "electronic waste",
    "e waste",
  ],
  general: ["other", "khac", "general", "mixed trash", "rac khac", "rac hon hop"],
  other: ["other", "khac", "general", "mixed trash", "rac khac", "rac hon hop"],
};

const textMatchesAlias = (text: string, alias: string) => {
  if (!text || !alias) return false;
  if (text === alias) return true;
  // A phrase can sit inside a longer catalog name ("dien tu" in "rac thai dien tu")
  // without treating a short word like "giay" as a match for "giay bac nhom".
  return alias.includes(" ") && text.includes(alias);
};

export const scrapPriceMatchesWasteType = (
  item: ScrapMaterialPrice,
  wasteType: unknown,
) => {
  const type = normalizePriceText(wasteType);
  const aliases = PRICE_CATEGORY_ALIASES[type] || [type];
  const fields = [
    normalizePriceText(item.category_name),
    normalizePriceText(item.name),
    normalizePriceText(item.ai_label),
  ];
  return fields.some((text) =>
    aliases.some((alias) => textMatchesAlias(text, alias)),
  );
};

type ScrapMaterialPriceResponse = {
  success: boolean;
  data: ScrapMaterialPrice[];
};

export const getScrapMaterialPrices = async (): Promise<
  ScrapMaterialPrice[]
> => {
  const response = await api.get<ScrapMaterialPriceResponse>("/waste/prices");

  if (!response.data.success || !Array.isArray(response.data.data)) {
    throw new Error("Dữ liệu bảng giá phế liệu không hợp lệ.");
  }

  return response.data.data;
};
