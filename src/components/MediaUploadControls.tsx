import { useRef, useState, type ChangeEvent } from 'react';
import { Check, Link2, Loader2, Upload } from 'lucide-react';
import {
  convertGoogleDriveImageLink,
  convertGoogleDriveLink,
  PRESET_PHOTOS,
} from '../data/defaults';
import { isDirectCloudUploadEnabled, uploadFileToServer } from '../services/portalService';
import { SafeImage } from './SafeImage';

interface PhotoPickerFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  required?: boolean;
  previewAspect?: 'wide' | 'card' | 'logo';
  hidePresets?: boolean;
}

export function PhotoPickerField({
  label,
  value,
  onChange,
  helperText,
  required = false,
  previewAspect = 'wide',
  hidePresets = false,
}: PhotoPickerFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPresets, setShowPresets] = useState(false);
  const [convertedMsg, setConvertedMsg] = useState(false);

  const isDriveShareLink =
    /drive\.google\.com\/file\/d\//.test(value) ||
    /drive\.google\.com\/open\?id=/.test(value);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const result = await uploadFileToServer(file, 'image');
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah foto.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#111815]">
          {label} {required && <span className="text-[#991B1B]">*</span>}
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            {uploading ? 'Mengunggah...' : 'Unggah Foto'}
          </button>
          {!hidePresets && (
            <button
              type="button"
              onClick={() => setShowPresets((v) => !v)}
              className="px-2.5 py-1 text-xs font-medium border border-[#DFE4E0] text-[#111815] hover:border-[#111815] cursor-pointer whitespace-nowrap"
            >
              {showPresets ? 'Tutup Galeri' : 'Pilih Bawaan'}
            </button>
          )}
          {!required && value.trim() && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-2.5 py-1 text-xs font-medium border border-[#DFE4E0] text-[#4B5650] hover:text-[#991B1B] hover:border-[#991B1B] cursor-pointer whitespace-nowrap"
            >
              Hapus
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <div
        className={
          previewAspect === 'logo'
            ? 'flex flex-col sm:flex-row gap-3 items-start sm:items-center'
            : 'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'
        }
      >
        <div
          className={
            previewAspect === 'logo'
              ? 'w-20 h-20 shrink-0 border border-[#DFE4E0] bg-white p-1.5 flex items-center justify-center overflow-hidden'
              : `sm:col-span-4 border border-[#DFE4E0] bg-[#F5F7F5] overflow-hidden ${
                  previewAspect === 'wide' ? 'aspect-[16/9]' : 'aspect-[4/3]'
                }`
          }
        >
          <SafeImage
            src={value}
            alt={label}
            fallbackLabel={previewAspect === 'logo' ? 'Logo' : 'Pratinjau foto'}
            className={
              previewAspect === 'logo'
                ? 'w-full h-full object-contain'
                : 'w-full h-full object-cover'
            }
          />
        </div>
        <div className={previewAspect === 'logo' ? 'flex-1 w-full space-y-1.5' : 'sm:col-span-8 space-y-1.5'}>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={value}
              required={required}
              maxLength={2000}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://... atau link Google Drive foto"
              className="flex-1 px-3 py-2 text-xs font-mono border border-[#DFE4E0] bg-white focus:border-[#14532D]"
            />
            {isDriveShareLink && (
              <button
                type="button"
                onClick={() => {
                  onChange(convertGoogleDriveImageLink(value));
                  setConvertedMsg(true);
                  window.setTimeout(() => setConvertedMsg(false), 2500);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium border border-[#14532D] text-[#14532D] bg-white hover:bg-[#F0FDF4] whitespace-nowrap cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                Ubah Link Foto
              </button>
            )}
          </div>
          {convertedMsg && (
            <p className="text-[11px] text-[#166534]">
              Link Google Drive berhasil diubah agar foto dapat tampil langsung (pastikan akses file disetel publik).
            </p>
          )}
          {helperText && <p className="text-[11px] text-[#66736C] leading-snug">{helperText}</p>}
          {error && <p className="text-[11px] text-[#991B1B]">{error}</p>}
        </div>
      </div>

      {showPresets && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#ECEFEC]">
          {PRESET_PHOTOS.map((preset) => {
            const selected = value === preset.url;
            return (
              <button
                key={preset.url}
                type="button"
                onClick={() => {
                  onChange(preset.url);
                  setShowPresets(false);
                }}
                className={`text-left border transition-colors cursor-pointer ${
                  selected ? 'border-[#14532D] bg-[#F0FDF4]' : 'border-[#DFE4E0] hover:border-[#111815]'
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#ECEFEC]">
                  <SafeImage
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] text-[#111815] truncate">{preset.label}</span>
                  {selected && <Check className="w-3 h-3 text-[#14532D] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AppFileUploaderFieldProps {
  downloadUrl: string;
  fileName: string;
  fileSize: string;
  onChangeUrl: (url: string) => void;
  onUploadedMeta: (meta: { url: string; fileName: string; fileSize: string }) => void;
}

export function AppFileUploaderField({
  downloadUrl,
  fileName,
  fileSize,
  onChangeUrl,
  onUploadedMeta,
}: AppFileUploaderFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [convertedMsg, setConvertedMsg] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const result = await uploadFileToServer(file, 'app');
      onUploadedMeta({
        url: result.url,
        fileName: result.fileName,
        fileSize: result.sizeLabel,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah file aplikasi.');
    } finally {
      setUploading(false);
    }
  };

  const isDriveShareLink =
    /drive\.google\.com\/file\/d\//.test(downloadUrl) ||
    /drive\.google\.com\/open\?id=/.test(downloadUrl);

  const handleConvertDrive = () => {
    const converted = convertGoogleDriveLink(downloadUrl);
    onChangeUrl(converted);
    setConvertedMsg(true);
    window.setTimeout(() => setConvertedMsg(false), 2500);
  };

  return (
    <div className="space-y-2.5 p-4 bg-[#F5F7F5] border border-[#DFE4E0]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#111815]">
            File Aplikasi / Link Unduhan (.apk, .exe, .msi, .dmg, .zip, .pdf)
          </p>
          <p className="text-[11px] text-[#66736C]">
            {isDirectCloudUploadEnabled()
              ? 'Unggah file langsung dari HP/laptop (maks. 10 MB) atau tempel tautan Google Drive / GitHub Release.'
              : 'Unggah file langsung (maks. 45 MB di server / 10 MB via Cloudinary) atau tempel tautan Google Drive / GitHub Release.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#14532D] text-white hover:bg-[#0E3D21] disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          {uploading ? 'Mengunggah...' : 'Unggah File Aplikasi'}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".apk,.exe,.msi,.dmg,.zip,.pdf"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={downloadUrl}
          maxLength={2000}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="https://drive.google.com/file/d/... atau /uploads/exambro.apk"
          className="flex-1 px-3 py-2 text-xs font-mono border border-[#DFE4E0] bg-white focus:border-[#14532D]"
        />
        {isDriveShareLink && (
          <button
            type="button"
            onClick={handleConvertDrive}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#14532D] text-[#14532D] bg-white hover:bg-[#F0FDF4] whitespace-nowrap cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            Ubah ke Direct Link
          </button>
        )}
      </div>

      {convertedMsg && (
        <p className="text-[11px] text-[#166534]">
          Tautan Google Drive berhasil dikonversi ke tautan unduh langsung.
        </p>
      )}
      {error && <p className="text-[11px] text-[#991B1B]">{error}</p>}
      {(fileName || fileSize) && (
        <p className="text-[11px] text-[#4B5650] font-mono tabular-nums">
          File aktif: {fileName || '-'} · {fileSize || '-'}
        </p>
      )}
    </div>
  );
}
