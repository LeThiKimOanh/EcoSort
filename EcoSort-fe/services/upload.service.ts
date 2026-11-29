import api from "../constants/api";

export type UploadedImageAsset = {
  imageUrl: string;
  publicId: string;
};

export const uploadImageAsset = async (
  imageUri: string,
): Promise<UploadedImageAsset> => {
  const formData = new FormData();

  formData.append("image", {
    uri: imageUri,
    name: "photo.jpg",
    type: "image/jpeg",
  } as any);

  const res = await api.post<{
    imageUrl: string;
    publicId: string;
  }>("/upload/image", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
};

export const uploadImage = async (imageUri: string) => {
  const asset = await uploadImageAsset(imageUri);
  return asset.imageUrl;
};
