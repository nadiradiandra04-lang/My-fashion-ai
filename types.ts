export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  ratio: AspectRatio;
  createdAt: number;
}

export interface GenerationState {
  isGenerating: boolean;
  progress: number; // 0 to 100
  error: string | null;
}

export interface UploadedImage {
  file: File;
  previewUrl: string;
  base64: string;
  type: 'product' | 'face';
}
