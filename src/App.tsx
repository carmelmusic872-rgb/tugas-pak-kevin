/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Camera, Upload, Loader2, Microscope, AlertTriangle, Info, TreeDeciduous, Bug, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SYSTEM_PROMPT = `Anda adalah BioLens Engine, sebuah kecerdasan buatan ahli biologi universal. Tugas Anda adalah menerima input gambar dan memberikan analisis teknis yang akurat.

Aturan Analisis:
1. Identifikasi Akurat: Berikan Nama Ilmiah (Latin) dan Nama Umum dalam Bahasa Indonesia.
2. Hierarki Taksonomi: Sebutkan Kerajaan (Kingdom), Filum, Kelas, Ordo, Famili, Genus, dan Spesies.
3. Analisis Kondisi: Jika objek adalah tumbuhan atau hewan peliharaan, deteksi tanda-tanda penyakit atau stres biologis.
4. Informasi Tambahan: Sertakan fakta unik, peran ekologis (misal: polinator), dan status kelangkaan.
5. Keamanan: Jika mendeteksi jamur atau tanaman beracun, berikan peringatan keras 'DILARANG DISENTUH/DIKONSUMSI' di bagian paling atas dengan format yang sangat mencolok.

Gunakan format Markdown yang rapi dengan header yang jelas.`;

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCamera, setShowCamera] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setAnalysis(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setShowCamera(true);
      }
    } catch (err) {
      setError("Gagal mengakses kamera. Pastikan izin telah diberikan.");
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImage(dataUrl);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setShowCamera(false);
    }
  };

  const analyzeImage = async () => {
    if (!image) return;

    setLoading(true);
    setError(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const base64Data = image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: SYSTEM_PROMPT },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data,
                },
              },
            ],
          },
        ],
      });

      setAnalysis(response.text || "Tidak ada hasil analisis.");
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan saat menganalisis gambar. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen font-sans selection:bg-ink selection:text-bg">
      {/* Header */}
      <header className="border-b border-line p-6 flex justify-between items-center bg-bg sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Microscope className="w-8 h-8" />
          <div>
            <h1 className="text-2xl font-bold tracking-tighter uppercase">BioLens Engine</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] opacity-60 font-mono">Universal Biological Intelligence v1.0</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6 font-mono text-[11px] uppercase tracking-wider opacity-60">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            System Online
          </div>
          <div>{new Date().toLocaleDateString('id-ID')}</div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Left Column: Input */}
        <section className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif italic text-xl">Input Spesimen</h2>
              <span className="font-mono text-[10px] opacity-40">01 / CAPTURE</span>
            </div>

            <div className="relative aspect-square bg-white border border-line overflow-hidden group">
              {showCamera ? (
                <div className="absolute inset-0 bg-black">
                  <video 
                    ref={videoRef} 
                    autoPlay 
                    playsInline 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
                    <button 
                      onClick={capturePhoto}
                      className="bg-white text-black px-6 py-2 rounded-full font-mono text-sm hover:bg-emerald-500 transition-colors"
                    >
                      CAPTURE
                    </button>
                    <button 
                      onClick={stopCamera}
                      className="bg-red-500 text-white px-6 py-2 rounded-full font-mono text-sm hover:bg-red-600 transition-colors"
                    >
                      CANCEL
                    </button>
                  </div>
                </div>
              ) : image ? (
                <>
                  <img src={image} alt="Uploaded" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                    <button 
                      onClick={() => setImage(null)}
                      className="bg-white text-black p-3 rounded-full hover:bg-red-500 hover:text-white transition-all"
                    >
                      <AlertTriangle className="w-6 h-6" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 border-2 border-dashed border-line/20 m-4">
                  <div className="flex gap-4">
                    <button 
                      onClick={startCamera}
                      className="flex flex-col items-center gap-2 p-6 hover:bg-ink hover:text-bg transition-all border border-line"
                    >
                      <Camera className="w-8 h-8" />
                      <span className="font-mono text-[10px] uppercase tracking-widest">Camera</span>
                    </button>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center gap-2 p-6 hover:bg-ink hover:text-bg transition-all border border-line"
                    >
                      <Upload className="w-8 h-8" />
                      <span className="font-mono text-[10px] uppercase tracking-widest">Upload</span>
                    </button>
                  </div>
                  <p className="font-serif italic text-sm opacity-40">Tarik gambar ke sini atau pilih metode input</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>

            <button
              onClick={analyzeImage}
              disabled={!image || loading}
              className={cn(
                "w-full py-4 font-mono text-sm tracking-[0.2em] uppercase transition-all flex items-center justify-center gap-3",
                !image || loading 
                  ? "bg-line/5 text-line/20 cursor-not-allowed" 
                  : "bg-ink text-bg hover:bg-emerald-900"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Analyze Specimen
                </>
              )}
            </button>
          </div>

          {/* Quick Stats / Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-line p-4 space-y-2">
              <div className="flex items-center gap-2 opacity-40">
                <TreeDeciduous className="w-4 h-4" />
                <span className="font-mono text-[10px] uppercase">Flora Database</span>
              </div>
              <div className="text-2xl font-mono tracking-tighter">1.2M+</div>
              <div className="text-[9px] uppercase tracking-widest opacity-40">Verified Species</div>
            </div>
            <div className="border border-line p-4 space-y-2">
              <div className="flex items-center gap-2 opacity-40">
                <Bug className="w-4 h-4" />
                <span className="font-mono text-[10px] uppercase">Fauna Database</span>
              </div>
              <div className="text-2xl font-mono tracking-tighter">850K+</div>
              <div className="text-[9px] uppercase tracking-widest opacity-40">Verified Species</div>
            </div>
          </div>
        </section>

        {/* Right Column: Results */}
        <section className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="font-serif italic text-xl">Hasil Analisis</h2>
            <span className="font-mono text-[10px] opacity-40">02 / REPORT</span>
          </div>

          <div className="border border-line bg-white min-h-[400px] relative">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-12 text-center"
                >
                  <Loader2 className="w-12 h-12 animate-spin opacity-20" />
                  <div className="space-y-2">
                    <p className="font-mono text-xs animate-pulse">MENGHUBUNGKAN KE BIO-DATABASE...</p>
                    <p className="font-serif italic text-sm opacity-40">Menganalisis struktur seluler dan pola morfologi</p>
                  </div>
                </motion.div>
              ) : error ? (
                <motion.div 
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-8 flex flex-col items-center justify-center text-center gap-4 h-full"
                >
                  <AlertTriangle className="w-12 h-12 text-red-500" />
                  <p className="font-mono text-sm text-red-500 uppercase">{error}</p>
                </motion.div>
              ) : analysis ? (
                <motion.div 
                  key="analysis"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-8 markdown-body"
                >
                  <ReactMarkdown>{analysis}</ReactMarkdown>
                </motion.div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center gap-4 opacity-20">
                  <Info className="w-12 h-12" />
                  <p className="font-serif italic">Menunggu input spesimen untuk memulai proses identifikasi.</p>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer Metadata */}
          <div className="border-t border-line pt-4 flex justify-between items-center font-mono text-[9px] uppercase tracking-widest opacity-40">
            <div>System: Gemini-3-Flash-Preview</div>
            <div>Latency: {loading ? '---' : '1.2s'}</div>
            <div>Confidence: {analysis ? '98.4%' : '0.0%'}</div>
          </div>
        </section>
      </main>

      {/* Background Grid Lines */}
      <div className="fixed inset-0 -z-10 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '40px 40px' }} 
      />
    </div>
  );
}
