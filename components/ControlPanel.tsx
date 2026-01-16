
import React, { useState } from 'react';
import { PixelConfig, PixelShape, MediaType, AspectRatio, PresetStyle } from '../types';

interface ControlPanelProps {
  config: PixelConfig;
  onChange: (config: PixelConfig) => void;
  onAIAssist: () => void;
  isAiLoading: boolean;
  onDownload: (format: 'png' | 'webp' | 'gif' | 'mp4') => void;
  hasSource: boolean;
  mediaType: MediaType;
  isRecording?: boolean;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  config, 
  onChange, 
  onAIAssist, 
  isAiLoading, 
  onDownload,
  hasSource,
  mediaType,
  isRecording = false
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'effects' | 'preview' | 'export'>('presets');

  const handleChange = (key: keyof PixelConfig, value: any) => {
    if (isRecording) return;
    if (typeof value === 'number' && isNaN(value)) return;
    onChange({ ...config, [key]: value });
  };

  const NumericControl = ({ label, value, min, max, step, onChangeKey, suffix = "" }: any) => (
    <div className={`mb-4 group ${isRecording ? 'opacity-30 pointer-events-none' : ''}`}>
      <div className="flex justify-between items-center mb-1.5">
        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-500 group-hover:text-neutral-300 transition-colors">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            value={value}
            step={step}
            min={min}
            max={max}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              handleChange(onChangeKey, val);
            }}
            className="w-14 bg-neutral-900 text-blue-500 text-[10px] font-mono font-bold text-center py-0.5 rounded border border-neutral-800 focus:border-blue-500 outline-none transition-colors"
          />
          {suffix && <span className="text-[9px] text-neutral-600 font-bold uppercase">{suffix}</span>}
        </div>
      </div>
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step} 
        value={value}
        onChange={(e) => handleChange(onChangeKey, parseFloat(e.target.value))}
        className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
      />
    </div>
  );

  const ratios: AspectRatio[] = ['original', '1:1', '4:3', '16:9', '9:16'];
  const frameRates = [12, 15, 24, 30, 60];

  return (
    <div className="w-full lg:w-80 bg-neutral-950 border-l border-neutral-800 flex flex-col h-full overflow-hidden shadow-2xl z-20">
      <div className={`p-5 border-b border-neutral-900 transition-colors duration-500 ${isRecording ? 'bg-blue-900/10' : 'bg-neutral-950'}`}>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xs font-black tracking-widest uppercase flex items-center gap-2 text-white">
            <span className={`w-1.5 h-1.5 rounded-full ${isRecording ? 'bg-blue-500 animate-ping' : 'bg-green-500'}`}></span>
            {isRecording ? 'ENGINE BUSY' : 'READY'}
          </h2>
          <span className="text-[9px] font-mono text-neutral-700">v4.0.0</span>
        </div>
      </div>

      <div className="flex bg-neutral-900/30 p-1 border-b border-neutral-900">
        {[
          { id: 'presets', label: 'Preset', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
          { id: 'effects', label: 'FX', icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
          { id: 'preview', label: 'View', icon: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z' },
          { id: 'export', label: 'Out', icon: 'M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0L8 8m4-4v12' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2.5 flex flex-col items-center justify-center gap-1 rounded transition-all ${
              activeTab === tab.id 
                ? 'bg-neutral-800 text-white' 
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={tab.icon} /></svg>
            <span className="text-[8px] font-black uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
        {activeTab === 'presets' && (
          <div className="animate-in fade-in duration-300">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4">Style Presets</h3>
            <div className="grid grid-cols-1 gap-2 mb-6">
              {[
                { id: PresetStyle.NONE, label: 'Standard Raw', desc: 'No stylistic overrides' },
                { id: PresetStyle.CYBERPUNK, label: 'Cyberpunk', desc: 'Neon purples & cyans' },
                { id: PresetStyle.VAPORWAVE, label: 'Vaporwave', desc: 'Pastel dream aesthetics' },
                { id: PresetStyle.FLAT, label: 'Flat UI', desc: 'Minimalist clean squares' },
                { id: PresetStyle.POPART, label: 'Pop Art', desc: 'High saturation primary dots' }
              ].map((style) => (
                <button
                  key={style.id}
                  onClick={() => handleChange('presetStyle', style.id)}
                  className={`p-3 text-left rounded border transition-all ${
                    config.presetStyle === style.id 
                      ? 'bg-blue-600/10 border-blue-600 text-white' 
                      : 'bg-neutral-900 border-neutral-800 text-neutral-500 hover:border-neutral-700'
                  }`}
                >
                  <div className="text-[10px] font-black uppercase tracking-widest mb-0.5">{style.label}</div>
                  <div className="text-[8px] opacity-60 font-medium uppercase">{style.desc}</div>
                </button>
              ))}
            </div>
            
            <button 
              onClick={onAIAssist}
              disabled={!hasSource || isAiLoading || isRecording}
              className="w-full py-4 bg-white text-black rounded font-black text-[10px] uppercase tracking-widest hover:bg-blue-400 transition-all disabled:opacity-10 shadow-xl"
            >
              {isAiLoading ? "Analyzing..." : "AI Smart Suggest"}
            </button>
          </div>
        )}

        {activeTab === 'effects' && (
          <div className="animate-in fade-in duration-300">
             <div className="mb-6">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4">Raster Engine</h3>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {Object.values(PixelShape).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => handleChange('pixelShape', shape)}
                    className={`h-9 text-[9px] font-black rounded border flex items-center justify-center gap-2 transition-all uppercase ${
                      config.pixelShape === shape 
                        ? 'bg-blue-600 border-blue-500 text-white' 
                        : 'bg-neutral-900 border-neutral-800 text-neutral-500'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
              <NumericControl label="Pixel Size" value={config.pixelSize} min={2} max={64} step={1} onChangeKey="pixelSize" />
              <NumericControl label="Spacing" value={config.pixelSpacing} min={0} max={32} step={1} onChangeKey="pixelSpacing" />
            </div>
            
            <section className="mb-6">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4">Chromatics</h3>
              <NumericControl label="Colors" value={config.colorCount} min={2} max={128} step={1} onChangeKey="colorCount" />
              <NumericControl label="Exposure" value={config.brightness} min={0.5} max={1.5} step={0.01} onChangeKey="brightness" />
              <NumericControl label="Contrast" value={config.contrast} min={0.5} max={1.5} step={0.01} onChangeKey="contrast" />
              <NumericControl label="Saturation" value={config.saturation} min={0} max={2} step={0.01} onChangeKey="saturation" />
            </section>
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="animate-in fade-in duration-300">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4">Viewport</h3>
            <div className="mb-6">
              <label className="text-[9px] font-black uppercase tracking-widest text-neutral-600 block mb-3">Aspect Ratio</label>
              <div className="grid grid-cols-2 gap-2">
                {ratios.map((r) => (
                  <button
                    key={r}
                    onClick={() => handleChange('aspectRatio', r)}
                    className={`h-9 text-[9px] font-black rounded border transition-all uppercase ${
                      config.aspectRatio === r ? 'bg-blue-600 border-blue-500 text-white' : 'bg-neutral-900 border-neutral-800 text-neutral-500'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <NumericControl label="Zoom" value={config.canvasZoom} min={0.2} max={4.0} step={0.1} onChangeKey="canvasZoom" suffix="x" />
            {mediaType === MediaType.VIDEO && (
              <NumericControl label="Preview Speed" value={config.playbackSpeed} min={0.25} max={4} step={0.25} onChangeKey="playbackSpeed" suffix="x" />
            )}
          </div>
        )}

        {activeTab === 'export' && (
          <div className="animate-in fade-in duration-300">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4">Master Render</h3>
            <div className="space-y-6">
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest text-neutral-500 block mb-3">Target FPS</label>
                <div className="grid grid-cols-3 gap-2">
                  {frameRates.map((fps) => (
                    <button
                      key={fps}
                      onClick={() => handleChange('exportFrameRate', fps)}
                      className={`h-9 text-[9px] font-mono font-bold rounded border transition-all ${
                        config.exportFrameRate === fps ? 'bg-blue-600 border-blue-500 text-white' : 'bg-neutral-900 border-neutral-800 text-neutral-500'
                      }`}
                    >
                      {fps}
                    </button>
                  ))}
                </div>
              </div>
              
              {mediaType === MediaType.VIDEO && (
                <div className="space-y-4">
                  <NumericControl label="Export Speed" value={config.exportSpeed} min={0.25} max={4} step={0.25} onChangeKey="exportSpeed" suffix="x" />
                  <NumericControl label="Duration Limit" value={config.exportDurationLimit} min={0} max={600} step={1} onChangeKey="exportDurationLimit" suffix="s" />
                </div>
              )}

              <button 
                onClick={() => onDownload('mp4')} 
                disabled={!hasSource || mediaType !== MediaType.VIDEO || isRecording}
                className="w-full py-4 bg-blue-600 text-white rounded font-black text-[10px] uppercase tracking-[0.2em] hover:bg-blue-500 transition-all disabled:opacity-20 shadow-lg shadow-blue-600/20"
              >
                Export MP4 Master
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onDownload('png')} disabled={!hasSource} className="py-3 bg-neutral-900 text-neutral-400 border border-neutral-800 rounded font-black text-[9px] uppercase tracking-widest">PNG</button>
                <button onClick={() => onDownload('webp')} disabled={!hasSource} className="py-3 bg-neutral-900 text-neutral-400 border border-neutral-800 rounded font-black text-[9px] uppercase tracking-widest">WEBP</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-neutral-950 border-t border-neutral-900 flex justify-between items-center text-[8px] font-black text-neutral-700 uppercase tracking-widest">
        <span>© 2025 PIXELFORGE</span>
        <span>STABLE-4.0</span>
      </div>
    </div>
  );
};

export default ControlPanel;
