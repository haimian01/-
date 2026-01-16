
import React, { useState, useCallback, useRef } from 'react';
import PixelCanvas, { PixelCanvasHandle } from './components/PixelCanvas';
import ControlPanel from './components/ControlPanel';
import Timeline from './components/Timeline';
import { MediaType, PixelConfig, PixelShape, PresetStyle } from './types';
import { suggestPixelStyle } from './services/geminiService';
// @ts-ignore
import * as MP4Muxer from 'https://esm.sh/mp4-muxer';

const App: React.FC = () => {
  const [source, setSource] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>(MediaType.IMAGE);
  const [config, setConfig] = useState<PixelConfig>({
    pixelSize: 12,
    colorCount: 32,
    brightness: 1,
    contrast: 1,
    saturation: 1,
    isGrayscale: false,
    dither: false,
    pixelShape: PixelShape.SQUARE,
    pixelSpacing: 0,
    playbackSpeed: 1.0,
    canvasZoom: 1.0,
    aspectRatio: 'original',
    exportFrameRate: 30,
    exportSpeed: 1.0,
    exportDurationLimit: 0,
    isLooping: true,
    presetStyle: PresetStyle.NONE
  });
  
  const [playbackState, setPlaybackState] = useState({
    currentTime: 0,
    duration: 0,
    isPlaying: false
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  
  const canvasHandleRef = useRef<PixelCanvasHandle>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setSource(result);
      setMediaType(file.type.startsWith('video') ? MediaType.VIDEO : MediaType.IMAGE);
      setPlaybackState({ currentTime: 0, duration: 0, isPlaying: false });
    };
    reader.readAsDataURL(file);
  };

  const handleAIAssist = async () => {
    if (!source || mediaType !== MediaType.IMAGE) return;
    setAiLoading(true);
    try {
      const suggestion = await suggestPixelStyle(source);
      if (suggestion.recommendedConfig) {
        setConfig(prev => ({ ...prev, ...suggestion.recommendedConfig }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownload = async (format: 'png' | 'webp' | 'gif' | 'mp4') => {
    const canvas = canvasHandleRef.current?.getCanvas();
    const video = videoRef.current;
    if (!canvas) return;

    if (format === 'png' || (mediaType === MediaType.IMAGE && (format === 'webp' || format === 'gif'))) {
      const link = document.createElement('a');
      link.download = `pixelforge-${Date.now()}.${format}`;
      link.href = canvas.toDataURL(`image/${format === 'gif' ? 'png' : format}`);
      link.click();
      return;
    }

    if (mediaType === MediaType.VIDEO && source && video) {
      setIsRecording(true);
      setRecordingProgress(0);
      
      const originalDuration = video.duration;
      const exportSpeed = config.exportSpeed;
      let targetOutputDuration = originalDuration / exportSpeed;
      
      if (config.exportDurationLimit > 0) {
        targetOutputDuration = Math.min(targetOutputDuration, config.exportDurationLimit);
      }

      const fps = config.exportFrameRate;
      const totalFrames = Math.floor(targetOutputDuration * fps);
      
      video.pause();

      try {
        const width = Math.floor(canvas.width / 2) * 2;
        const height = Math.floor(canvas.height / 2) * 2;
        
        // Use a more widely compatible high-quality H.264 profile
        // avc1.4D002A = Main Profile, Level 4.2
        const codecs = ['avc1.4D002A', 'avc1.42E01E', 'avc1.640028'];
        let selectedCodec = '';
        
        for (const codec of codecs) {
          const support = await VideoEncoder.isConfigSupported({
            codec: codec,
            width: width,
            height: height,
            bitrate: 25_000_000,
            framerate: fps,
          });
          if (support.supported) {
            selectedCodec = codec;
            break;
          }
        }

        if (!selectedCodec) {
          throw new Error("No supported H.264 codecs found on this browser.");
        }

        const muxer = new MP4Muxer.Muxer({
          target: new MP4Muxer.ArrayBufferTarget(),
          video: {
            codec: 'avc',
            width: width,
            height: height
          },
          fastStart: 'fragmented',
          firstTimestampBehavior: 'offset'
        });

        const encoder = new VideoEncoder({
          output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
          error: (e) => {
            console.error("VideoEncoder Error:", e);
            alert("Encoder failed: " + e.message);
          }
        });

        // Optimized config for high quality
        const encoderConfig: VideoEncoderConfig = {
          codec: selectedCodec,
          width: width,
          height: height,
          bitrate: 30_000_000, // High bitrate for crisp pixel edges
          framerate: fps,
          latencyMode: 'quality',
          avc: { format: 'avc' }
        };

        encoder.configure(encoderConfig);

        for (let i = 0; i <= totalFrames; i++) {
          const outputTime = i / fps;
          const sourceTime = outputTime * exportSpeed;
          
          video.currentTime = Math.min(sourceTime, originalDuration);

          await new Promise<void>((resolve) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              // Wait a tiny bit extra to ensure the canvas has rendered the frame
              requestAnimationFrame(() => resolve());
            };
            video.addEventListener('seeked', onSeeked);
            setTimeout(resolve, 3000); 
          });

          canvasHandleRef.current?.processSingleFrame(video);

          // Using a high-quality video frame source
          const frame = new VideoFrame(canvas, { 
            timestamp: Math.floor(outputTime * 1_000_000),
            duration: Math.floor((1 / fps) * 1_000_000)
          });
          
          // Force keyframe periodically to maintain quality and seekability
          encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
          frame.close();

          setRecordingProgress((i / totalFrames) * 100);
        }

        await encoder.flush();
        muxer.finalize();

        const { buffer } = muxer.target;
        const blob = new Blob([buffer], { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `pixelforge-hd-render.mp4`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
      } catch (err: any) {
        console.error("Export Error:", err);
        alert("Export failed: " + (err.message || "Encoding error"));
      } finally {
        setIsRecording(false);
      }
    }
  };

  const handleSeek = (time: number) => {
    canvasHandleRef.current?.seek(time);
  };

  const handleTogglePlay = () => {
    canvasHandleRef.current?.togglePlay();
  };

  const handleToggleLoop = () => {
    setConfig(prev => ({ ...prev, isLooping: !prev.isLooping }));
  };

  const onProgressUpdate = useCallback((currentTime: number, duration: number, isPlaying: boolean) => {
    setPlaybackState({ currentTime, duration, isPlaying });
  }, []);

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-[#050505] overflow-hidden selection:bg-blue-600 selection:text-white">
      <div className="flex-1 flex flex-col p-4 lg:p-6 relative">
        <header className="flex items-center justify-between mb-4 z-10 px-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center shadow-[0_0_20px_rgba(37,99,235,0.3)]">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-white leading-none uppercase">PixelForge <span className="text-blue-500">Pro</span></h1>
              <p className="text-[8px] text-neutral-600 font-black uppercase tracking-[0.2em] mt-1">Advanced Raster Synthesis</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-blue-500/50 transition-all cursor-pointer active:scale-95 group">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest group-hover:text-white">Import Signal</span>
              <input type="file" className="hidden" accept="image/*,video/*" onChange={handleFileUpload} disabled={isRecording} />
            </label>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 relative bg-[#020202] rounded-2xl border border-neutral-900 overflow-hidden shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)]">
            <PixelCanvas 
              ref={(handle) => {
                // @ts-ignore
                canvasHandleRef.current = handle;
                if (handle) videoRef.current = handle.getVideo();
              }} 
              source={source} 
              type={mediaType} 
              config={config} 
              onProgressUpdate={onProgressUpdate} 
            />
            
            {isRecording && (
              <div className="absolute inset-0 bg-black/98 backdrop-blur-2xl z-[100] flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-500">
                <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
                  <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle className="text-neutral-900" strokeWidth="6" stroke="currentColor" fill="transparent" r="44" cx="50" cy="50" />
                    <circle className="text-blue-500 transition-all duration-300 shadow-[0_0_15px_rgba(37,99,235,0.5)]" strokeWidth="6" strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - recordingProgress / 100)} strokeLinecap="round" stroke="currentColor" fill="transparent" r="44" cx="50" cy="50" />
                  </svg>
                  <div className="flex flex-col items-center">
                    <span className="font-black text-4xl text-white tracking-tighter">{Math.round(recordingProgress)}%</span>
                    <span className="text-[9px] text-neutral-600 font-black uppercase tracking-widest mt-1">Syncing</span>
                  </div>
                </div>
                <h2 className="text-sm font-black tracking-[0.3em] text-white mb-3 uppercase">Master Output Sync</h2>
              </div>
            )}
          </div>
          {mediaType === MediaType.VIDEO && source && (
            <div className="mt-4 px-2">
              <Timeline 
                currentTime={playbackState.currentTime} 
                duration={playbackState.duration} 
                isPlaying={playbackState.isPlaying} 
                isLooping={config.isLooping} 
                onSeek={handleSeek} 
                onTogglePlay={handleTogglePlay} 
                onToggleLoop={handleToggleLoop} 
                disabled={isRecording} 
              />
            </div>
          )}
        </main>
      </div>
      <ControlPanel 
        config={config} 
        onChange={setConfig} 
        onAIAssist={handleAIAssist} 
        isAiLoading={aiLoading} 
        onDownload={handleDownload} 
        hasSource={!!source} 
        mediaType={mediaType} 
        isRecording={isRecording}
      />
    </div>
  );
};

export default App;
