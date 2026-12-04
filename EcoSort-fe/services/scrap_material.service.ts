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
