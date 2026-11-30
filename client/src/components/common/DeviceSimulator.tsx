import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X
} from 'lucide-react';

export type DevicePreset =
  | 'responsive'
  | 'laptop'
  | 'tablet-portrait'
  | 'tablet-landscape'
  | 'mobile-portrait'
  | 'mobile-landscape';

export type SizeClass = 'compact' | 'medium' | 'expanded' | 'wide';

interface DeviceContextType {
  preset: DevicePreset;
  setPreset: (p: DevicePreset) => void;
  scale: number;
  setScale: (s: number | ((prev: number) => number)) => void;
  sizeClass: SizeClass;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWide: boolean;
  isPortrait: boolean;
  isLandscape: boolean;
}

const DeviceContext = createContext<DeviceContextType>({
  preset: 'responsive',
  setPreset: () => {},
  scale: 1,
  setScale: () => {},
  sizeClass: 'expanded',
  isMobile: false,
  isTablet: false,
  isDesktop: true,
  isWide: false,
  isPortrait: false,
  isLandscape: true
});

export const useDeviceSimulator = () => useContext(DeviceContext);

interface DeviceSpec {
  id: DevicePreset;
  label: string;
  width: number;
  height: number;
  type: 'desktop' | 'laptop' | 'tablet' | 'mobile';
  notch?: boolean;
}

export const DEVICE_SPECS: Record<Exclude<DevicePreset, 'responsive'>, DeviceSpec> = {
  laptop: {
    id: 'laptop',
    label: 'Laptop (1024 × 768)',
    width: 1024,
    height: 768,
    type: 'laptop'
  },
  'tablet-portrait': {
    id: 'tablet-portrait',
    label: 'Tablet Portrait (768 × 1024)',
    width: 768,
    height: 1024,
    type: 'tablet'
  },
  'tablet-landscape': {
    id: 'tablet-landscape',
    label: 'Tablet Landscape (1000 × 768)',
    width: 1000,
    height: 768,
    type: 'tablet'
  },
  'mobile-portrait': {
    id: 'mobile-portrait',
    label: 'Mobile Portrait (390 × 844)',
    width: 390,
    height: 844,
    type: 'mobile',
    notch: true
  },
  'mobile-landscape': {
    id: 'mobile-landscape',
    label: 'Mobile Landscape (844 × 390)',
    width: 844,
    height: 390,
    type: 'mobile'
  }
};

export const DeviceSimulatorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPreset] = useState<DevicePreset>('responsive');
  const [scale, setScale] = useState<number>(1);
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );
  const [windowHeight, setWindowHeight] = useState<number>(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Size classes per Section 7.1: <640 compact, 640-1023 medium, >=1024 expanded, >=1440 wide
  const isMobile =
    preset.startsWith('mobile') ||
    (preset === 'responsive' && windowWidth < 640);

  const isTablet =
    preset.startsWith('tablet') ||
    (preset === 'responsive' && windowWidth >= 640 && windowWidth < 1024);

  const isDesktop =
    preset === 'laptop' ||
    (preset === 'responsive' && windowWidth >= 1024);

  const isWide = preset === 'responsive' && windowWidth >= 1440;

  const sizeClass: SizeClass = isMobile
    ? 'compact'
    : isTablet
    ? 'medium'
    : isWide
    ? 'wide'
    : 'expanded';

  const isPortrait =
    preset === 'mobile-portrait' ||
    preset === 'tablet-portrait' ||
    (preset === 'responsive' && windowHeight > windowWidth);

  const isLandscape = !isPortrait;

  // Auto-fit scale when selecting device
  useEffect(() => {
    if (preset === 'responsive') {
      setScale(1);
      return;
    }

    const spec = DEVICE_SPECS[preset];
    const availableHeight = window.innerHeight - 110;
    const availableWidth = window.innerWidth - 60;

    const scaleY = availableHeight / spec.height;
    const scaleX = availableWidth / spec.width;
    const bestScale = Math.min(1, Math.min(scaleX, scaleY));

    setScale(Math.max(0.45, Math.floor(bestScale * 20) / 20));
  }, [preset]);

  const toggleOrientation = () => {
    if (preset === 'tablet-portrait') setPreset('tablet-landscape');
    else if (preset === 'tablet-landscape') setPreset('tablet-portrait');
    else if (preset === 'mobile-portrait') setPreset('mobile-landscape');
    else if (preset === 'mobile-landscape') setPreset('mobile-portrait');
  };

  const isRotatable = preset.startsWith('tablet') || preset.startsWith('mobile');

  if (preset === 'responsive') {
    return (
      <DeviceContext.Provider
        value={{ preset, setPreset, scale, setScale, sizeClass, isMobile, isTablet, isDesktop, isWide, isPortrait, isLandscape }}
      >
        <div className="relative w-full min-h-screen flex flex-col bg-page text-primary">
          {children}
        </div>
      </DeviceContext.Provider>
    );
  }

  const spec = DEVICE_SPECS[preset];

  return (
    <DeviceContext.Provider
      value={{ preset, setPreset, scale, setScale, sizeClass, isMobile, isTablet, isDesktop, isWide, isPortrait, isLandscape }}
    >
      <div className="min-h-screen bg-page text-slate-100 flex flex-col select-none overflow-hidden">
        {/* Top Viewport Simulation Toolbar */}
        <header className="h-12 bg-white dark:bg-surface border-b border-slate-200 dark:border-white/[0.1] px-4 flex items-center justify-between text-xs z-50 flex-shrink-0 text-slate-800 dark:text-slate-100">
          {/* Left: Device Presets */}
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setPreset('responsive')}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium flex items-center space-x-1.5 transition-all mr-2"
              title="Return to full responsive layout"
            >
              <Maximize2 size={12} />
              <span>Full Screen</span>
            </button>

            {/* Laptop */}
            <button
              onClick={() => setPreset('laptop')}
              className={`px-2.5 py-1 rounded-lg font-medium flex items-center space-x-1 transition-all ${
                preset === 'laptop'
                  ? 'bg-accent-subtle text-accent-text border border-accent-border '
                  : 'bg-slate-100 dark:bg-white/[0.04] text-muted hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Monitor size={12} />
              <span>Laptop</span>
            </button>

            {/* Tablet */}
            <button
              onClick={() => setPreset('tablet-portrait')}
              className={`px-2.5 py-1 rounded-lg font-medium flex items-center space-x-1 transition-all ${
                preset.startsWith('tablet')
                  ? 'bg-accent-subtle text-accent-text border border-accent-border '
                  : 'bg-slate-100 dark:bg-white/[0.04] text-muted hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Tablet size={12} />
              <span>Tablet</span>
            </button>

            {/* Mobile */}
            <button
              onClick={() => setPreset('mobile-portrait')}
              className={`px-2.5 py-1 rounded-lg font-medium flex items-center space-x-1 transition-all ${
                preset.startsWith('mobile')
                  ? 'bg-accent-subtle text-accent-text border border-accent-border '
                  : 'bg-slate-100 dark:bg-white/[0.04] text-muted hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Smartphone size={12} />
              <span>Mobile</span>
            </button>
          </div>

          {/* Center / Right: Dimension Controls & Rotation */}
          <div className="flex items-center space-x-2.5">
            {isRotatable && (
              <button
                onClick={toggleOrientation}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-300 font-medium flex items-center space-x-1 transition-all"
                title="Rotate Orientation"
              >
                <RotateCw size={12} />
                <span className="hidden sm:inline">Rotate</span>
              </button>
            )}

            <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.06] text-muted font-mono text-xs">
              <span>{spec.width} &times; {spec.height}</span>
              <span className="text-accent-text">({Math.round(scale * 100)}%)</span>
            </div>

            <div className="flex items-center space-x-0.5 bg-slate-100 dark:bg-white/[0.04] rounded-lg p-0.5 border border-slate-200 dark:border-white/[0.06]">
              <button
                onClick={() => setScale(s => Math.max(0.4, Number((s - 0.1).toFixed(1))))}
                className="p-1 text-muted hover:text-slate-900 dark:hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut size={12} />
              </button>
              <button
                onClick={() => setScale(1)}
                className="px-1.5 text-xs font-bold text-secondary hover:text-slate-900 dark:hover:text-white"
                title="Reset Zoom to 100%"
              >
                1:1
              </button>
              <button
                onClick={() => setScale(s => Math.min(1.2, Number((s + 0.1).toFixed(1))))}
                className="p-1 text-muted hover:text-slate-900 dark:hover:text-white"
                title="Zoom In"
              >
                <ZoomIn size={12} />
              </button>
            </div>

            <button
              onClick={() => setPreset('responsive')}
              className="p-1.5 rounded-lg text-muted hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.1] transition-all ml-1"
              title="Close Preview Simulator"
            >
              <X size={14} />
            </button>
          </div>
        </header>

        {/* Workspace Canvas with Hardware Bezel */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-page [background-size:16px_16px]">
          <div
            style={{
              width: `${spec.width}px`,
              height: `${spec.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top center'
            }}
            className={`relative transition-all duration-300 shadow-[var(--elevation-overlay)] bg-slate-50 dark:bg-black border-[10px] border-border-subtle ring-1 ring-white/[0.15] overflow-hidden flex flex-col flex-shrink-0 ${
              spec.type === 'mobile'
                ? 'rounded-[48px]'
                : spec.type === 'tablet'
                ? 'rounded-[34px]'
                : 'rounded-[18px]'
            }`}
          >
            {/* Dynamic Island for Mobile */}
            {spec.notch && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-5 bg-black rounded-full z-50 pointer-events-none flex items-center justify-end pr-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-elevated border border-white/[0.08]" />
              </div>
            )}

            {/* Scrollable Inside Viewport */}
            <div className="w-full h-full overflow-y-auto overflow-x-hidden flex flex-col bg-page text-primary">
              {children}
            </div>
          </div>
        </div>
      </div>
    </DeviceContext.Provider>
  );
};
