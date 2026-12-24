import { isAxiosError } from "axios";
import { api } from "@/lib/api";

export async function downloadZip(url: string, body: object, name: string) {
  try {
    const res = await api.post(url, body, { responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(res.data);
    link.download = `${name}.zip`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch (e) {
    let text = "Could not create the ZIP";
    // With responseType "blob" the error message arrives as a blob too
    if (isAxiosError(e) && e.response?.data instanceof Blob) {
      try {
        text = JSON.parse(await e.response.data.text()).message ?? text;
      } catch {}
    }
    window.alert(text);
  }
}
