import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useOffline } from '../../context/OfflineContext';
import { useDeviceSimulator } from './DeviceSimulator';
import {
  Sun,
  Moon,
  Play,
  Monitor,
  Tablet,
  Smartphone,
  Maximize2
} from 'lucide-react';

interface WindowChromeProps {
  onPlayDemo?: () => void;
  isDemoRunning?: boolean;
  onOpenUserSwitch: () => void;
  shopLabel?: string;
}

export const WindowChrome: React.FC<WindowChromeProps> = ({
  onPlayDemo,
  isDemoRunning = false,
  onOpenUserSwitch,
  shopLabel
}) => {
  const { user, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isOnline } = useOffline();
  const { preset, setPreset } = useDeviceSimulator();

  return (
    <div className="w-full bg-page border-b border-slate-200/80 dark:border-white/[0.08] px-3 sm:px-4 py-2 flex items-center justify-between text-xs select-none z-40 sticky top-0 transition-colors">
      {/* Left: macOS Traffic Light Window Controls & Branding */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-1.5 pl-0.5">
          <span className="w-3 h-3 rounded-full bg-danger-text border border-danger-text/40  inline-block" />
          <span className="w-3 h-3 rounded-full bg-warning-text border border-warning-text/40  inline-block" />
          <span className="w-3 h-3 rounded-full bg-success-text border border-success-text/40  inline-block" />
        </div>

        <div className="hidden sm:flex items-center space-x-2 pl-2 border-l border-slate-200 dark:border-white/[0.08]">
          <span className="font-bold text-primary tracking-wide text-xs">
            {shopLabel || "Barber's Club"}
          </span>
        </div>
      </div>

      {/* Center: Device Viewport Testing Switcher (Antigravity Style) */}
      <div className="flex items-center space-x-0.5 sm:space-x-1 bg-surface-hover p-0.5 rounded-[var(--radius-md)] border border-border-subtle">
        <button
          onClick={() => setPreset('responsive')}
          className={`px-1.5 sm:px-2 py-1 rounded-[var(--radius-sm)] text-xs font-semibold flex items-center space-x-1 transition-all ${
            preset === 'responsive'
              ? 'bg-surface text-primary'
              : 'text-secondary hover:text-primary'
          }`}
          title="Full Responsive Canvas"
        >
          <Maximize2 size={12} />
          <span className="hidden sm:inline">Full</span>
        </button>

        <button
          onClick={() => setPreset('laptop')}
          className={`px-1.5 sm:px-2 py-1 rounded-[var(--radius-sm)] text-xs font-semibold flex items-center space-x-1 transition-all ${
            preset === 'laptop'
              ? 'bg-surface text-primary'
              : 'text-secondary hover:text-primary'
          }`}
          title="Laptop Preview (1024px)"
        >
          <Monitor size={12} />
          <span className="hidden sm:inline">Laptop</span>
        </button>

        <button
          onClick={() => setPreset('tablet-portrait')}
          className={`px-1.5 sm:px-2 py-1 rounded-[var(--radius-sm)] text-xs font-semibold flex items-center space-x-1 transition-all ${
            preset.startsWith('tablet')
              ? 'bg-surface text-primary'
              : 'text-secondary hover:text-primary'
          }`}
          title="Tablet Preview (768px)"
        >
          <Tablet size={12} />
          <span className="hidden sm:inline">Tablet</span>
        </button>

        <button
          onClick={() => setPreset('mobile-portrait')}
          className={`px-1.5 sm:px-2 py-1 rounded-[var(--radius-sm)] text-xs font-semibold flex items-center space-x-1 transition-all ${
            preset.startsWith('mobile')
              ? 'bg-surface text-primary'
              : 'text-secondary hover:text-primary'
          }`}
          title="Mobile Preview (390px)"
        >
          <Smartphone size={12} />
          <span className="hidden sm:inline">Mobile</span>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2">
        {/* Stageshow Interactive Demo Button */}
        {onPlayDemo && (
          <button
            onClick={onPlayDemo}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-all stage-press  ${
              isDemoRunning
                ? 'bg-amber-500 text-slate-900 ring-2 ring-amber-400 animate-pulse'
                : 'bg-amber-500/15 hover:bg-amber-500/25 text-accent-text border border-amber-500/30'
            }`}
            title="Watch simulated 3-second POS sale recorded with automated walkthrough"
          >
            <Play size={11} className={isDemoRunning ? 'animate-spin' : 'fill-current'} />
            <span className="font-bold text-xs sm:text-xs">
              {isDemoRunning ? 'Demo...' : '▶ 3-Sec Demo'}
            </span>
          </button>
        )}

        {/* Live Network Status Pill */}
        <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] bg-surface border border-border-subtle text-xs">
          {isOnline ? (
            <>
              <span className="w-2 h-2 rounded-full bg-success-text live-pulse motion-reduce:animate-none" />
              <span className="text-secondary font-medium">Live</span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-warning-text" />
              <span className="text-warning-text font-medium">Offline</span>
            </>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-muted hover:text-slate-900 dark:hover:text-white transition-colors border border-slate-200/80 dark:border-white/[0.06]"
          title="Toggle Light / Dark Mode"
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* User Pill */}
        <button
          onClick={onOpenUserSwitch}
          className="flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] hover:bg-slate-200 dark:hover:bg-white/[0.08] border border-slate-200/80 dark:border-white/[0.06] text-slate-700 dark:text-slate-200 transition-colors"
        >
          <div className="w-4 h-4 rounded-full bg-action-primary text-action-primary-text font-bold text-xs flex items-center justify-center">
            {user?.name.charAt(0) || 'U'}
          </div>
          <span className="font-bold text-xs max-w-[80px] truncate hidden sm:inline">
            {user?.name || 'Staff'}
          </span>
          <span className="text-xs text-accent-text font-semibold uppercase">
            ({isAdmin ? 'Owner' : 'Barber'})
          </span>
        </button>
      </div>
    </div>
  );
};
