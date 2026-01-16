
export enum MediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO'
}

export enum PixelShape {
  SQUARE = 'SQUARE',
  CIRCLE = 'CIRCLE',
  STAR = 'STAR',
  DIAMOND = 'DIAMOND'
}

export enum PresetStyle {
  NONE = 'NONE',
  CYBERPUNK = 'CYBERPUNK',
  VAPORWAVE = 'VAPORWAVE',
  FLAT = 'FLAT',
  POPART = 'POPART'
}

export type AspectRatio = 'original' | '1:1' | '4:3' | '16:9' | '9:16';

export interface PixelConfig {
  pixelSize: number;
  colorCount: number;
  brightness: number;
  contrast: number;
  saturation: number;
  isGrayscale: boolean;
  dither: boolean;
  pixelShape: PixelShape;
  pixelSpacing: number; 
  playbackSpeed: number;
  canvasZoom: number;
  aspectRatio: AspectRatio;
  exportFrameRate: number;
  exportSpeed: number;
  exportDurationLimit: number;
  isLooping: boolean;
  presetStyle: PresetStyle;
}

export interface ProcessingState {
  isProcessing: boolean;
  progress: number;
  error: string | null;
}

export interface AISuggestion {
  styleName: string;
  description: string;
  recommendedConfig: Partial<PixelConfig>;
}
