import React, { useState, useCallback } from 'react';
import ImageUploader from './components/ImageUploader';
import { Sparkles, Download, RefreshCw, Maximize2, AlertCircle } from './components/Icons';
import { UploadedImage, AspectRatio, GeneratedImage, GenerationState } from './types';
import { generateFashionImage } from './services/geminiService';

const RATIO_OPTIONS: { value: AspectRatio; label: string; icon: string }[] = [
  { value: "1:1", label: "Square (1:1)", icon: "▢" },
  { value: "3:4", label: "Portrait (3:4)", icon: "▯" },
  { value: "4:3", label: "Landscape (4:3)", icon: "▭" },
  { value: "9:16", label: "Story (9:16)", icon: "▮" },
  { value: "16:9", label: "Cinema (16:9)", icon: "▬" },
];

const PRESET_STYLES = [
  "Studio minimalist, white background",
  "Street fashion, urban day lighting",
  "Golden hour, beach sunset vibe",
  "Luxury boutique, elegant interior",
  "Cyberpunk neon aesthetic",
  "Bohemian garden, natural sunlight"
];

function App() {
  const [productImage, setProductImage] = useState<UploadedImage | null>(null);
  const [faceImage, setFaceImage] = useState<UploadedImage | null>(null);
  const [prompt, setPrompt] = useState<string>("");
  const [ratio, setRatio] = useState<AspectRatio>("3:4");
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [generationState, setGenerationState] = useState<GenerationState>({
    isGenerating: false,
    progress: 0,
    error: null
  });

  const handleGenerate = useCallback(async () => {
    if (!productImage) return;

    setGenerationState({ isGenerating: true, progress: 0, error: null });
    
    // We want to generate 4 images.
    // Since the API typically returns one, we will make 4 parallel requests.
    // This consumes more quota but fulfills the requirement "generate 4 images".
    const numberOfImages = 4;
    const promises = [];
    
    for (let i = 0; i < numberOfImages; i++) {
        // Vary the prompt slightly or just rely on seed variation if implied by the API
        // Gemini API is non-deterministic by default so multiple calls usually yield variations.
        promises.push(
          generateFashionImage(
            productImage.base64,
            faceImage?.base64 || null,
            prompt,
            ratio
          ).then(url => ({
             id: Date.now().toString() + Math.random().toString(),
             url,
             prompt,
             ratio,
             createdAt: Date.now()
          })).catch(err => {
             console.error(`Generation ${i+1} failed`, err);
             return null;
          })
        );
    }

    try {
       // Await all to finish
       const results = await Promise.all(promises);
       const successfulImages = results.filter((img): img is GeneratedImage => img !== null);
       
       if (successfulImages.length === 0) {
         setGenerationState({
           isGenerating: false,
           progress: 0,
           error: "Failed to generate images. Please try again or check your API key/quota."
         });
       } else {
         setGeneratedImages(prev => [...successfulImages, ...prev]);
         setGenerationState({
           isGenerating: false,
           progress: 100,
           error: null
         });
       }
    } catch (e: any) {
      setGenerationState({
        isGenerating: false,
        progress: 0,
        error: e.message || "An unexpected error occurred."
      });
    }

  }, [productImage, faceImage, prompt, ratio]);

  const handleDownload = (url: string, id: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `fashion-genie-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fillPrompt = (text: string) => {
    setPrompt(text);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Sparkles className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
              FashionGenie
            </h1>
          </div>
          <div className="text-sm text-slate-500 font-medium hidden sm:block">
             Affiliate Content Creator
          </div>
        </div>
      </header>

      <main className="flex-grow bg-slate-50 p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Panel: Inputs */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6">
            
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs">1</span>
                Reference Images
              </h2>
              <div className="space-y-4">
                <ImageUploader 
                  label="Product" 
                  type="product" 
                  image={productImage} 
                  onImageChange={setProductImage}
                  helperText="Upload the dress or outfit"
                />
                <ImageUploader 
                  label="Model Face" 
                  type="face" 
                  image={faceImage} 
                  onImageChange={setFaceImage}
                  helperText="Optional: Reference face"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs">2</span>
                Configuration
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Aspect Ratio</label>
                  <div className="grid grid-cols-3 gap-2">
                    {RATIO_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setRatio(opt.value)}
                        className={`
                          flex flex-col items-center justify-center p-2 rounded-lg border text-sm transition-all
                          ${ratio === opt.value 
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium' 
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }
                        `}
                      >
                        <span className="text-lg mb-1">{opt.icon}</span>
                        <span className="text-xs">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Style Prompt <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the pose, setting, lighting, or specific edits (e.g., 'Walking on a city street, sunlight')..."
                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm min-h-[100px] resize-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PRESET_STYLES.map((style) => (
                      <button
                        key={style}
                        onClick={() => fillPrompt(style)}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-md transition-colors"
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <button
                  onClick={handleGenerate}
                  disabled={!productImage || generationState.isGenerating}
                  className={`
                    w-full py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 font-semibold text-white shadow-lg shadow-indigo-200 transition-all
                    ${(!productImage || generationState.isGenerating)
                      ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 transform hover:-translate-y-0.5'
                    }
                  `}
                >
                  {generationState.isGenerating ? (
                    <>
                      <RefreshCw className="animate-spin w-5 h-5" />
                      Generating 4 Variations...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate Photos
                    </>
                  )}
                </button>
                {generationState.error && (
                  <div className="mt-3 p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    {generationState.error}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel: Gallery */}
          <div className="lg:col-span-8 xl:col-span-9">
             <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 min-h-[600px] flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-800">Gallery</h2>
                  <span className="text-sm text-slate-500">
                    {generatedImages.length} results
                  </span>
                </div>

                {generatedImages.length === 0 ? (
                  <div className="flex-grow flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-100 rounded-xl m-4">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                      <Sparkles className="w-10 h-10 text-slate-300" />
                    </div>
                    <p className="text-lg font-medium text-slate-500">No images generated yet</p>
                    <p className="text-sm mt-2 max-w-md text-center">
                      Upload a product image and click "Generate" to create 4 unique fashion variations powered by Gemini 2.5.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6 auto-rows-min">
                    {generatedImages.map((img) => (
                      <div key={img.id} className="group relative bg-slate-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                        {/* Aspect Ratio container hacks */}
                        <div className={`relative w-full ${
                          img.ratio === "1:1" ? "aspect-square" :
                          img.ratio === "3:4" ? "aspect-[3/4]" :
                          img.ratio === "4:3" ? "aspect-[4/3]" :
                          img.ratio === "9:16" ? "aspect-[9/16]" :
                          "aspect-video"
                        }`}>
                          <img 
                            src={img.url} 
                            alt={img.prompt}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                          
                          {/* Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-4">
                            <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => handleDownload(img.url, img.id)}
                                  className="flex-1 bg-white text-slate-900 py-2 rounded-lg font-medium text-sm hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
                                >
                                  <Download className="w-4 h-4" />
                                  Download
                                </button>
                                <button 
                                  onClick={() => window.open(img.url, '_blank')}
                                  className="p-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 transition-colors"
                                  title="View Full Size"
                                >
                                  <Maximize2 className="w-4 h-4" />
                                </button>
                            </div>
                            <p className="text-white/80 text-xs mt-3 line-clamp-2">
                              {img.prompt || "Generated fashion variant"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
             </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;
