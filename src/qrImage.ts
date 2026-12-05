import { scanFromURLAsync } from "expo-camera";
export async function imageCodes(uri: string) {
  return (await scanFromURLAsync(uri, ["qr"])).map((result) => result.data);
}
