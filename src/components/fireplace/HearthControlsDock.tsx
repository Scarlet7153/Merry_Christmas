import { Download, Flame, RotateCcw, Shuffle, Snowflake, Sparkles, Sun, Volume2 } from 'lucide-react';
import {
  DEFAULT_HEARTH_SETTINGS,
  type HearthSettings,
  LED_MODE_OPTIONS,
  type LedMode,
} from './fireplaceConfig';

interface HearthControlsDockProps {
  settings: HearthSettings;
  volume: number;
  isExporting: boolean;
  onUpdateSettings: (patch: Partial<HearthSettings>) => void;
  onVolumeChange: (val: number) => void;
  onReset: () => void;
  onRandomize: () => void;
  onExportPng: () => void;
}

/**
 * Sticky bottom interactive control dock inside `#wishes` with horizontal scroll on
 * mobile, containing all 8 live atmosphere controls and 3 action buttons.
 */
export function HearthControlsDock({
  settings,
  volume,
  isExporting,
  onUpdateSettings,
  onVolumeChange,
  onReset,
  onRandomize,
  onExportPng,
}: HearthControlsDockProps) {
  return (
    <div
      data-hearth-dock="true"
      aria-label="Bảng điều khiển lò sưởi"
      className="sticky bottom-3 z-40 mx-auto mt-6 w-full max-w-7xl rounded-2xl border border-[#ffd47e]/30 bg-[#140b10]/90 px-3 py-2.5 text-[#f6e8cf] shadow-[0_18px_48px_rgba(0,0,0,0.75)] backdrop-blur-md"
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:gap-3">
        {/* 1. Cường độ lửa */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="flex items-center gap-1 text-[#ffb454]">
            <Flame className="h-3 w-3" />
            <span>Cường độ lửa</span>
          </span>
          <input
            aria-label="Cường độ lửa"
            type="range"
            min={0.2}
            max={1.6}
            step={0.05}
            value={settings.fireIntensity}
            onChange={(e) => onUpdateSettings({ fireIntensity: parseFloat(e.target.value) })}
            className="h-1.5 w-14 cursor-pointer accent-[#ff7a3d] xl:w-[68px]"
          />
        </label>

        {/* 2. Tốc độ LED */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="flex items-center gap-1 text-[#4fd8ff]">
            <Sparkles className="h-3 w-3" />
            <span>Tốc độ LED</span>
          </span>
          <input
            aria-label="Tốc độ LED"
            type="range"
            min={0.3}
            max={2.5}
            step={0.1}
            value={settings.ledSpeed}
            onChange={(e) => onUpdateSettings({ ledSpeed: parseFloat(e.target.value) })}
            className="h-1.5 w-14 cursor-pointer accent-[#4fd8ff] xl:w-16"
          />
        </label>

        {/* 3. Độ sáng LED */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="flex items-center gap-1 text-[#ffd47e]">
            <Sun className="h-3 w-3" />
            <span>Độ sáng LED</span>
          </span>
          <input
            aria-label="Độ sáng LED"
            type="range"
            min={0.2}
            max={1.5}
            step={0.05}
            value={settings.ledBrightness}
            onChange={(e) => onUpdateSettings({ ledBrightness: parseFloat(e.target.value) })}
            className="h-1.5 w-14 cursor-pointer accent-[#ffd47e] xl:w-16"
          />
        </label>

        {/* 4. Chế độ LED (5 modes) */}
        <div className="flex shrink-0 flex-col gap-1">
          <span className="text-[10px] font-medium text-[#ff5ad0]">Chế độ LED</span>
          <div className="flex items-center gap-1" role="group" aria-label="Chế độ LED">
            {LED_MODE_OPTIONS.map((mode) => {
              const active = settings.ledMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ledMode: mode.id as LedMode })}
                  aria-pressed={active}
                  className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#ffb454] text-[#140b10]'
                      : 'border border-[#f6e8cf]/20 bg-[#241318] text-[#f6e8cf]/80 hover:border-[#ffb454]/60'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Tuyết rơi */}
        <div className="flex shrink-0 flex-col gap-1">
          <span className="text-[10px] font-medium text-[#5aa8ff]">Tuyết rơi</span>
          <button
            type="button"
            aria-label="Tuyết rơi"
            aria-pressed={settings.snowEnabled}
            onClick={() => onUpdateSettings({ snowEnabled: !settings.snowEnabled })}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
              settings.snowEnabled
                ? 'bg-[#5aa8ff] text-[#071426]'
                : 'border border-[#f6e8cf]/20 bg-[#241318] text-[#f6e8cf]/70'
            }`}
          >
            <Snowflake className="h-3 w-3" />
            <span>{settings.snowEnabled ? 'Bật' : 'Tắt'}</span>
          </button>
        </div>

        {/* 6. Tàn lửa */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="text-[#ff7a3d]">Tàn lửa</span>
          <input
            aria-label="Tàn lửa"
            type="range"
            min={0}
            max={1.6}
            step={0.1}
            value={settings.emberLevel}
            onChange={(e) => onUpdateSettings({ emberLevel: parseFloat(e.target.value) })}
            className="h-1.5 w-14 cursor-pointer accent-[#ff7a3d] xl:w-16"
          />
        </label>

        {/* 7. Ánh sáng ấm */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="text-[#ffd47e]">Ánh sáng ấm</span>
          <input
            aria-label="Ánh sáng ấm"
            type="range"
            min={0.2}
            max={1.5}
            step={0.05}
            value={settings.warmLight}
            onChange={(e) => onUpdateSettings({ warmLight: parseFloat(e.target.value) })}
            className="h-1.5 w-14 cursor-pointer accent-[#ffd47e] xl:w-16"
          />
        </label>

        {/* 8. Âm lượng */}
        <label className="flex shrink-0 flex-col gap-1 text-[10px] font-medium text-[#f6e8cf]/85">
          <span className="flex items-center gap-1 text-[#45e08a]">
            <Volume2 className="h-3 w-3" />
            <span>Âm lượng</span>
          </span>
          <input
            aria-label="Âm lượng lò sưởi"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="h-1.5 w-14 cursor-pointer accent-[#45e08a] xl:w-16"
          />
        </label>

        {/* Divider & 3 Action Buttons: Đặt lại / Ngẫu hứng / Lưu thiệp PNG */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 border-l border-[#f6e8cf]/15 pl-2">
          <button
            type="button"
            onClick={onReset}
            aria-label="Đặt lại"
            title={
              JSON.stringify(settings) === JSON.stringify(DEFAULT_HEARTH_SETTINGS)
                ? 'Đang ở thiết lập mặc định'
                : 'Đặt lại thiết lập'
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#f6e8cf]/25 bg-[#241318] px-2.5 py-1.5 text-[10px] font-semibold text-[#f6e8cf] transition-colors hover:border-[#ffb454] hover:text-[#ffd47e]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Đặt lại</span>
          </button>

          <button
            type="button"
            onClick={onRandomize}
            aria-label="Ngẫu hứng"
            className="inline-flex items-center gap-1 rounded-full border border-[#ff5ad0]/45 bg-[#241318] px-2.5 py-1.5 text-[10px] font-semibold text-[#ff5ad0] transition-colors hover:bg-[#ff5ad0]/15"
          >
            <Shuffle className="h-3 w-3" />
            <span>Ngẫu hứng</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onExportPng}
            aria-label="Lưu thiệp PNG"
            className="inline-flex items-center gap-1 rounded-full border border-[#ffd47e]/60 bg-gradient-to-r from-[#7c3a28] to-[#a82428] px-3 py-1.5 text-[10px] font-semibold text-[#fffdf7] shadow-sm transition-all hover:brightness-110 disabled:opacity-60"
          >
            <Download className="h-3 w-3 text-[#ffd47e]" />
            <span>{isExporting ? 'Đang lưu...' : 'Lưu thiệp PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
