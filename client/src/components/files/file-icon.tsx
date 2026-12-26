import { File, FileArchive, FileAudio, FileImage, FileText, FileVideo } from "lucide-react";

export function FileIcon({ file }: { file: { name: string; mimeType?: string } }) {
  const key = `${file.mimeType ?? ""} ${file.name}`.toLowerCase();
  const [Icon, color] =
    /image\/|\.(png|jpe?g|gif|webp|svg)$/.test(key) ? [FileImage, "text-teal-500"]
    : /video\/|\.(mp4|mov|mkv|webm)$/.test(key) ? [FileVideo, "text-purple-500"]
    : /audio\/|\.(mp3|wav|ogg)$/.test(key) ? [FileAudio, "text-pink-500"]
    : /zip|\.(rar|7z)$/.test(key) ? [FileArchive, "text-amber-600"]
    : /text\/|pdf|word|\.(txt|pdf|docx?)$/.test(key) ? [FileText, "text-blue-500"]
    : [File, "text-slate-500"];
  return <Icon className={"shrink-0 " + color} />;
}
