import React, { useState, useRef, useEffect } from 'react';
import { Intersection, Car, CCTVAnalysisResult, Direction, LightState } from '../types';
import { Maximize2, Loader2, ScanEye, AlertTriangle, ShieldCheck, BoxSelect, Camera, Video, RefreshCw } from 'lucide-react';
import { analyzeIntersectionScene } from '../services/geminiService';

interface CCTVFeedProps {
  intersection: Intersection;
  cars: Car[];
  onClose: () => void;
}

const CCTVFeed: React.FC<CCTVFeedProps> = ({ intersection, cars, onClose }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<CCTVAnalysisResult | null>(null);
  const [mode, setMode] = useState<'simulation' | 'live'>('simulation');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);

  // Filter cars close to this intersection for the visual
  const localCars = cars.filter(c => 
    Math.abs(c.x - intersection.x) < 100 && Math.abs(c.y - intersection.y) < 100
  );

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    
    let imageBase64: string | undefined = undefined;

    // Capture frame if in live mode
    if (mode === 'live' && videoRef.current && canvasRef.current && !cameraError) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            imageBase64 = canvas.toDataURL('image/jpeg', 0.8);
        }
    }

    const result = await analyzeIntersectionScene(intersection, localCars, imageBase64);
    setAnalysis(result);
    setIsAnalyzing(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    
    // Check for API support
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
       setCameraError("Camera API not supported.");
       return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setActiveStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      let msg = "Camera access failed.";
      let autoRevert = false;

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          msg = "Permission denied. Reverting to simulation...";
          autoRevert = true;
      } else if (err.name === 'NotFoundError') {
          msg = "No camera device found.";
      } else if (err.name === 'NotReadableError') {
          msg = "Camera is in use by another app.";
      }

      setCameraError(msg);

      if (autoRevert) {
          setTimeout(() => {
              setMode('simulation');
              setCameraError(null);
          }, 2000);
      }
    }
  };

  const stopCamera = () => {
    if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        setActiveStream(null);
    }
    if (videoRef.current) {
        videoRef.current.srcObject = null;
    }
  };

  // Effect to manage camera lifecycle based on mode
  useEffect(() => {
    if (mode === 'live') {
      startCamera();
    } else {
      stopCamera();
      setCameraError(null);
    }
    
    // Cleanup on unmount or mode change
    return () => {
        stopCamera();
    };
  }, [mode]);

  return (
    <div className="bg-black rounded-xl overflow-hidden border border-gray-800 shadow-2xl relative flex flex-col h-[350px] mb-6 group transition-all duration-300">
      {/* Hidden Canvas for Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-20 p-3 flex justify-between items-start bg-gradient-to-b from-black/90 to-transparent pointer-events-none">
        <div className="pointer-events-auto">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${mode === 'live' && !cameraError ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
            <span className={`${mode === 'live' && !cameraError ? 'text-red-500' : 'text-gray-400'} font-mono text-xs font-bold tracking-widest`}>
                {mode === 'live' ? 'LIVE FEED :: OPENCV' : 'SIMULATION'}
            </span>
          </div>
          <h3 className="text-white font-mono text-sm mt-1">CAM-{intersection.id.slice(0, 4).toUpperCase()} : {intersection.name}</h3>
        </div>
        <div className="flex gap-2 pointer-events-auto">
             <button 
                onClick={() => setMode(mode === 'simulation' ? 'live' : 'simulation')}
                className={`p-1.5 rounded transition-colors border ${mode === 'live' ? 'bg-neon-blue/20 text-neon-blue border-neon-blue' : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white'}`}
                title="Toggle Real Camera"
            >
                {mode === 'live' ? <Video size={16} /> : <Camera size={16} />}
            </button>
            <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white transition-colors bg-gray-800/50 rounded hover:bg-gray-800">
              <Maximize2 size={16} />
            </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative bg-gray-900 overflow-hidden">
        
        {/* Live Camera Mode */}
        {mode === 'live' && (
             <div className="absolute inset-0 z-10 bg-black flex items-center justify-center">
                 {!cameraError && (
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="w-full h-full object-cover opacity-80"
                        style={{ filter: 'contrast(1.2) brightness(1.1) saturate(0.8)' }} 
                    />
                 )}
                 
                 {/* Simulated OpenCV Overlay - Only show if camera is working */}
                 {!cameraError && (
                     <div className="absolute inset-0 pointer-events-none">
                        {/* Face/Object Detection Box Simulation */}
                        <div className="absolute top-1/4 left-1/3 w-32 h-32 border-2 border-neon-green/60 rounded-sm">
                            <div className="absolute -top-4 left-0 bg-neon-green/20 text-neon-green text-[10px] px-1 font-mono">
                                CONF: 0.98
                            </div>
                        </div>
                        <div className="absolute bottom-1/3 right-1/4 w-24 h-24 border-2 border-neon-blue/60 rounded-sm border-dashed">
                            <div className="absolute -top-4 right-0 bg-neon-blue/20 text-neon-blue text-[10px] px-1 font-mono">
                                VEHICLE
                            </div>
                        </div>

                        {/* Grid Overlay */}
                        <div className="absolute inset-0" style={{
                            backgroundImage: 'linear-gradient(rgba(0, 255, 0, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 0, 0.1) 1px, transparent 1px)',
                            backgroundSize: '40px 40px',
                            opacity: 0.2
                        }}></div>

                        <div className="absolute top-16 right-4 flex flex-col items-end gap-1">
                            <div className="text-xs font-mono text-neon-green bg-black/50 px-2 py-0.5 rounded">OPENCV::HAAR_CASCADE</div>
                            <div className="text-xs font-mono text-neon-green bg-black/50 px-2 py-0.5 rounded">FPS: 29.97</div>
                        </div>
                     </div>
                 )}

                 {cameraError && (
                    <div className="absolute inset-0 bg-gray-900/90 z-20 flex flex-col items-center justify-center text-red-500 font-mono text-sm p-6 text-center backdrop-blur-sm animate-in fade-in duration-200">
                        <AlertTriangle size={32} className="mb-4 animate-bounce" />
                        <p className="mb-6 max-w-xs font-bold">{cameraError}</p>
                        {!cameraError.includes("Reverting") && (
                            <div className="flex gap-3">
                                <button 
                                    onClick={() => startCamera()}
                                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded text-xs flex items-center gap-2 border border-gray-700 transition-colors"
                                >
                                    <RefreshCw size={12} /> RETRY
                                </button>
                                <button 
                                    onClick={() => setMode('simulation')}
                                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded text-xs border border-red-500/30 transition-colors"
                                >
                                    CANCEL
                                </button>
                            </div>
                        )}
                    </div>
                 )}
             </div>
        )}

        {/* Simulation Mode */}
        {mode === 'simulation' && (
            <>
                {/* Scanlines Effect */}
                <div className="absolute inset-0 pointer-events-none z-10 opacity-20" style={{
                backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))',
                backgroundSize: '100% 2px, 3px 100%'
                }}></div>
                
                {/* Perspective Scene */}
                <div className="absolute inset-0 flex items-center justify-center perspective-[500px]" style={{ perspective: '800px' }}>
                <div className="relative w-full h-full transform rotate-x-[30deg] scale-125 bg-gray-800">
                    {/* Roads */}
                    <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-20 bg-gray-700 border-x border-dashed border-gray-500"></div>
                    <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-20 bg-gray-700 border-y border-dashed border-gray-500"></div>
                    
                    {/* Intersection Markings */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-gray-600"></div>

                    {/* Traffic Lights (Simulated overlay in world space) */}
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full z-20 shadow-[0_0_20px_currentColor] transition-colors duration-500 ${
                        intersection.lightState === LightState.RED ? 'bg-red-500 text-red-500' : 
                        intersection.lightState === LightState.YELLOW ? 'bg-yellow-500 text-yellow-500' : 'bg-green-500 text-green-500'
                    }`}></div>

                    {/* Cars in 3D-ish space with AI Overlays */}
                    {localCars.map(car => {
                        // Calculate relative position to intersection center
                        const relX = car.x - intersection.x;
                        const relY = car.y - intersection.y;
                        const isVert = car.direction === Direction.NS;
                        
                        return (
                        <div 
                            key={car.id}
                            className={`absolute w-8 h-4 transition-all duration-100 shadow-xl ${car.isEmergency ? 'bg-red-600' : 'bg-blue-400'}`}
                            style={{
                                left: `calc(50% + ${relX}px)`,
                                top: `calc(50% + ${relY}px)`,
                                transform: `translate(-50%, -50%) rotate(${isVert ? 90 : 0}deg)`,
                                boxShadow: car.isEmergency ? '0 0 15px red' : '0 0 5px blue'
                            }}
                        >
                            {/* Headlights */}
                            <div className="absolute right-0 top-0 w-1 h-1 bg-yellow-200 shadow-[0_0_5px_white]"></div>
                            <div className="absolute right-0 bottom-0 w-1 h-1 bg-yellow-200 shadow-[0_0_5px_white]"></div>

                            {/* AI Vision Overlay (Bounding Box + Label) */}
                            <div className="absolute -inset-2 border border-neon-green/40 opacity-70 flex flex-col items-center justify-center pointer-events-none">
                                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black/60 text-[6px] text-neon-green px-1 border border-neon-green/30 whitespace-nowrap transform -rotate-90 md:rotate-0">
                                {car.isEmergency ? 'EMERGENCY' : 'VEHICLE'} | {Math.round(car.speed * 10)}KM/H
                                </div>
                                <div className="w-full h-full relative">
                                <div className="absolute top-0 left-0 w-1 h-1 border-t border-l border-neon-green"></div>
                                <div className="absolute top-0 right-0 w-1 h-1 border-t border-r border-neon-green"></div>
                                <div className="absolute bottom-0 left-0 w-1 h-1 border-b border-l border-neon-green"></div>
                                <div className="absolute bottom-0 right-0 w-1 h-1 border-b border-r border-neon-green"></div>
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
                </div>
            </>
        )}

        {/* AI Analysis Overlay Layer (Common to both modes) */}
        {analysis && (
          <div className="absolute bottom-0 left-0 right-0 z-30 bg-gray-900/95 border-t border-neon-blue p-4 backdrop-blur animate-in slide-in-from-bottom duration-300">
            <div className="flex items-start gap-3">
               <div className={`mt-1 ${
                 analysis.riskLevel === 'CRITICAL' ? 'text-red-500' : 
                 analysis.riskLevel === 'MODERATE' ? 'text-yellow-500' : 'text-green-500'
               }`}>
                 {analysis.riskLevel === 'CRITICAL' ? <AlertTriangle size={24} /> : <ShieldCheck size={24} />}
               </div>
               <div className="flex-1">
                 <div className="flex justify-between items-center mb-1">
                    <h4 className="text-neon-blue font-bold text-sm">AI SURVEILLANCE REPORT (Gemini 3 Pro)</h4>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                       analysis.riskLevel === 'CRITICAL' ? 'border-red-500 text-red-500 bg-red-500/10' : 'border-green-500 text-green-500 bg-green-500/10'
                    }`}>{analysis.riskLevel} RISK</span>
                 </div>
                 <p className="text-gray-300 text-xs leading-relaxed mb-2">{analysis.description}</p>
                 <div className="text-xs text-white border-l-2 border-neon-blue pl-2 italic opacity-80">
                   Rec: {analysis.recommendation}
                 </div>
               </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      {!analysis && !cameraError && (
        <div className="absolute bottom-4 right-4 z-30">
          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="flex items-center gap-2 bg-neon-blue/20 hover:bg-neon-blue/30 text-neon-blue border border-neon-blue/50 px-4 py-2 rounded font-mono text-xs uppercase tracking-wider transition-all disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm"
          >
            {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <ScanEye size={14} />}
            {isAnalyzing ? 'Scanning...' : 'Analyze Scene'}
          </button>
        </div>
      )}
      
      {/* Time Code */}
      <div className="absolute bottom-4 left-4 z-20 font-mono text-xs text-gray-500/80 pointer-events-none">
        ISO-800 • F/2.8 • 1/60 • 4K
      </div>
      
      {/* Status Overlay */}
      <div className="absolute top-16 right-4 z-20 flex flex-col gap-1 items-end opacity-60 pointer-events-none">
         <div className="text-[10px] text-neon-green font-mono flex items-center gap-1">
            <BoxSelect size={10} /> OBJ_TRACK: {mode === 'live' ? 'AUTO' : localCars.length}
         </div>
         <div className="text-[10px] text-neon-green font-mono">
            SYS: ONLINE
         </div>
         {mode === 'live' && !cameraError && (
            <div className="text-[10px] text-red-500 font-mono flex items-center gap-1 animate-pulse">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div> REC
            </div>
         )}
      </div>
    </div>
  );
};

export default CCTVFeed;