
import React from 'react';

interface TimelineProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isLooping: boolean;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  onToggleLoop: () => void;
  disabled?: boolean;
}

const Timeline: React.FC<TimelineProps> = ({
  currentTime,
  duration,
  isPlaying,
  isLooping,
  onSeek,
  onTogglePlay,
  onToggleLoop,
  disabled = false
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`mt-4 bg-neutral-900/50 border border-neutral-800 rounded-xl p-4 flex flex-col gap-3 transition-opacity ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex items-center gap-4">
        {/* Play/Pause Button */}
        <button 
          onClick={onTogglePlay}
          className="w-10 h-10 flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
        >
          {isPlaying ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/></svg>
          ) : (
            <svg className="w-5 h-5 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          )}
        </button>

        {/* Seek Bar */}
        <div className="flex-1 group relative flex flex-col gap-1">
          <div className="flex justify-between text-[10px] font-mono text-neutral-500 uppercase tracking-tighter">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
          <div className="relative h-6 flex items-center">
            <input 
              type="range"
              min={0}
              max={duration || 100}
              step={0.01}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="absolute inset-0 w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-blue-500 z-10"
            />
            <div 
              className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-blue-500/30 rounded-lg pointer-events-none" 
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Loop Toggle */}
        <button 
          onClick={onToggleLoop}
          className={`px-3 py-2 rounded-lg text-[10px] font-bold border transition-all uppercase flex flex-col items-center gap-0.5 ${
            isLooping 
              ? 'bg-blue-600/20 border-blue-500 text-blue-400' 
              : 'bg-neutral-800 border-neutral-700 text-neutral-500'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {isLooping ? 'Looping' : 'Once'}
        </button>
      </div>
    </div>
  );
};

export default Timeline;
