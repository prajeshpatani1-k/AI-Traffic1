import React from 'react';
import { Intersection, Car, LightState, Direction, AppConfig } from '../types';
import { Car as CarIcon, AlertTriangle, Video } from 'lucide-react';

interface SimulationMapProps {
  intersections: Intersection[];
  cars: Car[];
  onIntersectionClick: (id: string) => void;
  onCameraClick: (id: string) => void;
  activeCameraId: string | null;
  config: AppConfig;
}

const SimulationMap: React.FC<SimulationMapProps> = ({ 
  intersections, 
  cars, 
  onIntersectionClick, 
  onCameraClick,
  activeCameraId,
  config
}) => {
  // Map size: 800x600 logical units
  
  const getLightColor = (i: Intersection, dir: Direction) => {
    // If we are in "All Red" mode (simulated by having no direction match the currentGreen if forced, or just special state handling)
    // For this simple model: if isManualOverride is true and timer is 999, it checks currentGreen.
    // We added ALL_RED handling in App.tsx logic, usually by setting lightState to RED for both.
    
    // Check if ALL RED mode logic from App applies here:
    // Actually, in App.tsx we might implement ALL_RED by setting lightState=RED and maybe currentGreen to null/undefined or handled by logic.
    // Let's assume standard logic:
    
    if (i.lightState === LightState.RED) return 'bg-red-500 shadow-[0_0_5px_#ef4444]';

    if (i.currentGreen === dir) {
      return i.lightState === LightState.GREEN ? 'bg-neon-green shadow-[0_0_10px_#00ff9d]' : 
             i.lightState === LightState.YELLOW ? 'bg-neon-amber shadow-[0_0_10px_#ffb700]' : 'bg-red-500';
    }
    return 'bg-red-500 shadow-[0_0_5px_#ef4444]';
  };

  return (
    <div className="relative w-full h-[500px] bg-gray-950 rounded-xl overflow-hidden border border-gray-800 shadow-2xl">
      {/* Grid Pattern Background */}
      {config.showGrid && (
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#4b5563 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      )}

      {/* Roads - Drawing simple lines between intersections based on a 2x2 grid assumption for demo */}
      {/* Vertical Roads */}
      <div className="absolute top-0 bottom-0 left-[200px] w-12 bg-gray-800 border-x border-gray-700"></div>
      <div className="absolute top-0 bottom-0 left-[600px] w-12 bg-gray-800 border-x border-gray-700"></div>
      
      {/* Horizontal Roads */}
      <div className="absolute left-0 right-0 top-[150px] h-12 bg-gray-800 border-y border-gray-700"></div>
      <div className="absolute left-0 right-0 top-[350px] h-12 bg-gray-800 border-y border-gray-700"></div>

      {/* Intersections */}
      {intersections.map((intersection) => {
        const isCameraActive = activeCameraId === intersection.id;
        
        return (
          <div 
            key={intersection.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 z-10"
            style={{ left: intersection.x, top: intersection.y }}
          >
            {/* Intersection Box */}
            <div 
              className={`w-16 h-16 bg-gray-900 border-2 rounded flex items-center justify-center relative hover:border-neon-blue transition-colors cursor-pointer group ${isCameraActive ? 'border-neon-blue' : 'border-gray-600'}`}
              onClick={() => onIntersectionClick(intersection.id)}
            >
              {intersection.isManualOverride && (
                 <div className="absolute -top-6 text-neon-amber text-xs font-bold animate-pulse whitespace-nowrap">MANUAL LOCK</div>
              )}
              <div className={`text-xs font-mono group-hover:text-neon-blue ${isCameraActive ? 'text-neon-blue' : 'text-gray-400'}`}>{intersection.name.split(' ')[0]}</div>
            </div>
  
            {/* CCTV Camera Icon - Clickable */}
            <button 
               onClick={(e) => {
                 e.stopPropagation();
                 onCameraClick(intersection.id);
               }}
               className={`absolute -top-10 -right-10 p-1.5 rounded-full border transition-all z-20 shadow-lg group ${
                 isCameraActive 
                  ? 'bg-red-500/20 text-red-500 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' 
                  : 'bg-gray-800 text-gray-400 border-gray-600 hover:bg-neon-blue hover:text-black hover:border-neon-blue'
               }`}
               title="View CCTV Feed"
            >
               <Video size={14} />
               <div className={`absolute top-0 right-0 w-2 h-2 rounded-full border border-black ${isCameraActive ? 'bg-red-500 animate-ping' : 'bg-red-500 animate-pulse'}`}></div>
            </button>
            
            {/* Traffic Lights */}
            {/* North Light */}
            <div className={`absolute -top-4 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full ${getLightColor(intersection, Direction.NS)}`}></div>
            {/* South Light */}
            <div className={`absolute -bottom-4 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full ${getLightColor(intersection, Direction.NS)}`}></div>
            {/* East Light */}
            <div className={`absolute right-[-16px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${getLightColor(intersection, Direction.EW)}`}></div>
            {/* West Light */}
            <div className={`absolute left-[-16px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${getLightColor(intersection, Direction.EW)}`}></div>
  
            {/* Queue Indicators */}
            <div className="absolute -top-8 left-0 text-[10px] text-gray-500 w-full text-center">N:{intersection.queueNS}</div>
            <div className="absolute -right-8 top-0 text-[10px] text-gray-500 h-full flex items-center">E:{intersection.queueEW}</div>
            
            {/* Debug Info */}
            {config.showDebugInfo && (
                <div className="absolute top-16 left-0 text-[8px] font-mono text-neon-blue whitespace-nowrap bg-black/50 p-1 rounded">
                    ID: {intersection.id}<br/>
                    T: {intersection.timer.toFixed(1)}s
                </div>
            )}
          </div>
        );
      })}

      {/* Cars */}
      {cars.map((car) => (
        <div
          key={car.id}
          className={`absolute w-6 h-3 rounded-sm transform transition-all duration-100 flex items-center justify-center ${
            car.isEmergency ? 'bg-red-600 z-30 shadow-[0_0_15px_#ff0000]' : 'bg-blue-500 z-20 shadow-lg'
          }`}
          style={{
            left: car.x,
            top: car.y,
            transform: `translate(-50%, -50%) rotate(${car.direction === Direction.NS ? 90 : 0}deg)`,
          }}
        >
           {car.isEmergency && <AlertTriangle size={8} className="text-white animate-spin" />}
           {!car.isEmergency && <div className="w-1 h-1 bg-blue-300 rounded-full opacity-50"></div>}
           
           {config.showDebugInfo && (
             <div className="absolute -top-3 left-0 text-[6px] text-white whitespace-nowrap bg-black/50 px-0.5">
                 {car.id.slice(0,4)} | {car.speed}
             </div>
           )}
        </div>
      ))}
    </div>
  );
};

export default SimulationMap;