
import React, { useRef, useEffect, useCallback, useState, useImperativeHandle, forwardRef } from 'react';
import { PixelConfig, MediaType, PixelShape, PresetStyle } from '../types';

interface PixelCanvasProps {
  source: string | null;
  type: MediaType;
  config: PixelConfig;
  onFrameProcessed?: (canvas: HTMLCanvasElement) => void;
  onProgressUpdate?: (currentTime: number, duration: number, isPlaying: boolean) => void;
}

export interface PixelCanvasHandle {
  getCanvas: () => HTMLCanvasElement | null;
  getVideo: () => HTMLVideoElement | null;
  restartVideo: () => void;
  processSingleFrame: (source: HTMLImageElement | HTMLVideoElement) => void;
  seek: (time: number) => void;
  togglePlay: () => void;
}

const PixelCanvas = forwardRef<PixelCanvasHandle, PixelCanvasProps>(({ source, type, config, onFrameProcessed, onProgressUpdate }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement>(document.createElement('canvas'));
  const [renderDimensions, setRenderDimensions] = useState({ width: 0, height: 0 });

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    getVideo: () => videoRef.current,
    restartVideo: () => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play();
      }
    },
    processSingleFrame: (sourceElement) => processFrame(sourceElement),
    seek: (time) => {
      if (videoRef.current) videoRef.current.currentTime = time;
    },
    togglePlay: () => {
      if (videoRef.current) {
        if (videoRef.current.paused) videoRef.current.play();
        else videoRef.current.pause();
      }
    }
  }));

  const processFrame = useCallback((sourceElement: HTMLImageElement | HTMLVideoElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const { pixelSize, colorCount, brightness, contrast, saturation, isGrayscale, pixelShape, pixelSpacing, aspectRatio, presetStyle } = config;
    const stride = Math.max(1, pixelSize + pixelSpacing);

    const srcWidth = sourceElement instanceof HTMLVideoElement ? sourceElement.videoWidth : sourceElement.naturalWidth;
    const srcHeight = sourceElement instanceof HTMLVideoElement ? sourceElement.videoHeight : sourceElement.naturalHeight;
    if (srcWidth === 0 || srcHeight === 0) return;

    let targetWidth = srcWidth;
    let targetHeight = srcHeight;

    if (aspectRatio !== 'original') {
      const [ratioW, ratioH] = aspectRatio.split(':').map(Number);
      const targetRatio = ratioW / ratioH;
      const srcRatio = srcWidth / srcHeight;
      if (srcRatio > targetRatio) {
        targetWidth = srcHeight * targetRatio;
        targetHeight = srcHeight;
      } else {
        targetWidth = srcWidth;
        targetHeight = srcWidth / targetRatio;
      }
    }

    targetWidth = Math.floor(targetWidth / 2) * 2;
    targetHeight = Math.floor(targetHeight / 2) * 2;

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      setRenderDimensions({ width: targetWidth, height: targetHeight });
    }

    const sw = Math.floor(targetWidth / stride);
    const sh = Math.floor(targetHeight / stride);
    if (sw <= 0 || sh <= 0) return;

    const offscreen = offscreenCanvasRef.current;
    if (offscreen.width !== sw || offscreen.height !== sh) {
      offscreen.width = sw;
      offscreen.height = sh;
    }
    const oCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!oCtx) return;

    let filterString = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`;
    if (isGrayscale) filterString += ' grayscale(1)';
    
    // Preset Filters: Enhanced base aesthetics
    if (presetStyle === PresetStyle.CYBERPUNK) {
      filterString += ' contrast(1.6) saturate(2.0) brightness(1.1)';
    } else if (presetStyle === PresetStyle.VAPORWAVE) {
      filterString += ' saturate(1.4) brightness(1.1) hue-rotate(-15deg)';
    } else if (presetStyle === PresetStyle.POPART) {
      filterString += ' contrast(2.5) saturate(2.8)';
    }

    oCtx.filter = filterString;
    const sx = (srcWidth - targetWidth) / 2;
    const sy = (srcHeight - targetHeight) / 2;
    oCtx.drawImage(sourceElement, sx, sy, targetWidth, targetHeight, 0, 0, sw, sh);

    const imageData = oCtx.getImageData(0, 0, sw, sh);
    const data = imageData.data;

    const quantize = (val: number, count: number) => {
      const step = 255 / (count - 1);
      return Math.round(val / step) * step;
    };

    // Style-specific background clearing
    if (presetStyle === PresetStyle.POPART) {
      ctx.fillStyle = '#FEF9E7'; // Off-white/Cream paper texture look
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];

        const luminosity = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

        // Specialized Style color processing
        if (presetStyle === PresetStyle.CYBERPUNK) {
          if (r > 130 && b > 130) { r = 255; g = 0; b = 255; }
          else if (g > 130 && b > 130) { r = 0; g = 255; b = 255; }
          else { r = quantize(r, colorCount); g = quantize(g, colorCount); b = quantize(b, colorCount); }
        } else if (presetStyle === PresetStyle.VAPORWAVE) {
          r = Math.min(255, r + 45);
          g = Math.min(255, g + 25);
          b = Math.min(255, b + 55);
          r = quantize(r, colorCount); g = quantize(g, colorCount); b = quantize(b, colorCount);
        } else if (presetStyle === PresetStyle.POPART) {
          // Pop Art CMYK-ish Palette Mapping
          if (luminosity < 0.2) { r = 0; g = 0; b = 0; }
          else if (r > g && r > b) { r = 255; g = 40; b = 100; } // Neon Pink/Red
          else if (g > r && g > b) { r = 0; g = 255; b = 150; } // Cyan Green
          else if (b > r && b > g) { r = 0; g = 120; b = 255; } // Electric Blue
          else { r = 255; g = 230; b = 0; } // Vivid Yellow
        } else {
          r = quantize(r, colorCount);
          g = quantize(g, colorCount);
          b = quantize(b, colorCount);
        }

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        const dx = x * stride;
        const dy = y * stride;

        let effectiveShape = pixelShape;
        let currentDrawSize = pixelSize;

        // Force Circular Halftone for Pop Art
        if (presetStyle === PresetStyle.POPART) {
          effectiveShape = PixelShape.CIRCLE;
          // Halftone logic: Darkness determines dot radius (darker area = bigger dots)
          currentDrawSize = (1 - luminosity) * stride * 1.15;
          currentDrawSize = Math.max(1, Math.min(stride * 1.5, currentDrawSize));
        }
        
        if (presetStyle === PresetStyle.FLAT) effectiveShape = PixelShape.SQUARE;

        if (effectiveShape === PixelShape.SQUARE) {
          ctx.fillRect(dx, dy, currentDrawSize, currentDrawSize);
        } else if (effectiveShape === PixelShape.CIRCLE) {
          ctx.beginPath();
          const centerX = dx + stride / 2;
          const centerY = dy + stride / 2;
          ctx.arc(centerX, centerY, currentDrawSize / 2, 0, Math.PI * 2);
          ctx.fill();
          
          // Pop Art embellishment: thick contrast strokes for dark dots
          if (presetStyle === PresetStyle.POPART && luminosity < 0.4) {
            ctx.strokeStyle = 'rgba(0,0,0,0.2)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        } else if (effectiveShape === PixelShape.DIAMOND) {
          ctx.beginPath();
          ctx.moveTo(dx + currentDrawSize / 2, dy);
          ctx.lineTo(dx + currentDrawSize, dy + currentDrawSize / 2);
          ctx.lineTo(dx + currentDrawSize / 2, dy + currentDrawSize);
          ctx.lineTo(dx, dy + currentDrawSize / 2);
          ctx.closePath();
          ctx.fill();
        } else if (effectiveShape === PixelShape.STAR) {
          let rot = (Math.PI / 2) * 3;
          let step = Math.PI / 5;
          let cx = dx + currentDrawSize/2, cy = dy + currentDrawSize/2;
          ctx.beginPath();
          ctx.moveTo(cx, cy - currentDrawSize/2);
          for (let k = 0; k < 5; k++) {
            ctx.lineTo(cx + Math.cos(rot) * (currentDrawSize/2), cy + Math.sin(rot) * (currentDrawSize/2));
            rot += step;
            ctx.lineTo(cx + Math.cos(rot) * (currentDrawSize/4), cy + Math.sin(rot) * (currentDrawSize/4));
            rot += step;
          }
          ctx.fill();
        }
      }
    }
    
    if (onFrameProcessed) onFrameProcessed(canvas);
  }, [config, onFrameProcessed]);

  useEffect(() => {
    if (type === MediaType.VIDEO && videoRef.current) {
      videoRef.current.playbackRate = config.playbackSpeed;
      videoRef.current.loop = config.isLooping;
    }
  }, [config.playbackSpeed, config.isLooping, type]);

  useEffect(() => {
    if (!source) return;
    if (type === MediaType.IMAGE) {
      const img = new Image();
      img.src = source;
      img.onload = () => processFrame(img);
    } else if (type === MediaType.VIDEO && videoRef.current) {
      const video = videoRef.current;
      video.src = source;
      video.playbackRate = config.playbackSpeed;
      video.loop = config.isLooping;
      video.play().catch(console.error);

      let frameId: number;
      const loop = () => {
        if (video.readyState >= 2) {
          processFrame(video);
          if (onProgressUpdate) {
            onProgressUpdate(video.currentTime, video.duration, !video.paused);
          }
        }
        frameId = requestAnimationFrame(loop);
      };
      
      frameId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(frameId);
    }
  }, [source, type, processFrame, config.playbackSpeed, config.isLooping, onProgressUpdate]);

  return (
    <div className="absolute inset-0 overflow-auto flex items-center justify-center p-8 scrollbar-thin scrollbar-thumb-blue-500">
      {type === MediaType.VIDEO && (
        <video 
          ref={videoRef} 
          className="hidden" 
          muted 
          crossOrigin="anonymous" 
          playsInline 
        />
      )}
      <div 
        className="relative shadow-2xl transition-all duration-300 ease-out"
        style={{
          width: renderDimensions.width ? renderDimensions.width * config.canvasZoom : 'auto',
          height: renderDimensions.height ? renderDimensions.height * config.canvasZoom : 'auto',
          minWidth: renderDimensions.width ? renderDimensions.width * config.canvasZoom : '0',
          minHeight: renderDimensions.height ? renderDimensions.height * config.canvasZoom : '0',
        }}
      >
        <canvas ref={canvasRef} id="main-canvas" className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />
      </div>
      {!source && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-500 pointer-events-none">
          <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-medium">Ready to pixelate your reality</p>
        </div>
      )}
    </div>
  );
});

export default PixelCanvas;
