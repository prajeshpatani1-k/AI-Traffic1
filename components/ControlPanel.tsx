import React from 'react';
import { Play, Pause, AlertCircle, Bot, Sliders, ToggleLeft, ToggleRight, Hand, BrainCircuit } from 'lucide-react';

interface ControlPanelProps {
  isPlaying: boolean;
  isAIEnabled: boolean;
  onTogglePlay: () => void;
  onToggleAI: () => void;
  onSpawnEmergency: () => void;
  onDeepDiagnostic: () => void;
  isThinking: boolean;
  selectedIntersection: string | null;
  onManualOverride: (type: 'NS_GREEN' | 'EW_GREEN' | 'ALL_RED') => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  isPlaying,
  isAIEnabled,
  onTogglePlay,
  onToggleAI,
  onSpawnEmergency,
  onDeepDiagnostic,
  isThinking,
  selectedIntersection,
  onManualOverride
}) => {
  return (
    <div className="bg-gray-900 border-l border-gray-800 p-6 flex flex-col h-full">
      <h2 className="text-lg font-bold text-white mb-6 font-mono tracking-wider">SYSTEM CONTROLS</h2>

      <div className="space-y-6">
        {/* Main Controls */}
        <div className="space-y-3">
          <label className="text-xs text-gray-500 font-semibold uppercase">Simulation</label>
          <button
            onClick={onTogglePlay}
            className={`w-full flex items-center justify-center gap-2 p-3 rounded-lg font-medium transition-all ${
              isPlaying 
                ? 'bg-red-500/10 text-red-500 border border-red-500/50 hover:bg-red-500/20' 
                : 'bg-green-500/10 text-green-500 border border-green-500/50 hover:bg-green-500/20'
            }`}
          >
            {isPlaying ? <><Pause size={18} /> PAUSE SYSTEM</> : <><Play size={18} /> RESUME SYSTEM</>}
          </button>
        </div>

        {/* AI Control */}
        <div className="space-y-3">
          <label className="text-xs text-gray-500 font-semibold uppercase">Intelligence</label>
          <div className="flex gap-2">
            <button
              onClick={onToggleAI}
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg font-medium transition-all ${
                isAIEnabled
                  ? 'bg-neon-blue/20 text-neon-blue border border-neon-blue shadow-[0_0_15px_rgba(0,243,255,0.2)]'
                  : 'bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700'
              }`}
            >
              <Bot size={18} />
              {isAIEnabled ? 'AUTO' : 'AI OFF'}
            </button>
            <button
              onClick={onDeepDiagnostic}
              disabled={isThinking}
              title="Run Deep Strategic Analysis (Gemini Thinking Mode)"
              className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg font-medium transition-all border ${
                isThinking
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500 cursor-wait'
                  : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-purple-400 hover:border-purple-500'
              }`}
            >
              <BrainCircuit size={18} className={isThinking ? "animate-pulse" : ""} />
              {isThinking ? 'THINKING' : 'AUDIT'}
            </button>
          </div>
        </div>

        {/* Emergency */}
        <div className="space-y-3">
          <label className="text-xs text-gray-500 font-semibold uppercase">Emergency</label>
          <button
            onClick={onSpawnEmergency}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-lg font-medium bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/50 transition-all active:scale-95"
          >
            <AlertCircle size={18} />
            SPAWN AMBULANCE
          </button>
        </div>

        {/* Selected Intersection Manual Controls */}
        <div className="pt-6 border-t border-gray-800">
           <label className="text-xs text-gray-500 font-semibold uppercase flex items-center gap-2 mb-3">
            <Sliders size={14} /> Traffic Light Control
           </label>
           
           {selectedIntersection ? (
             <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
                <div className="text-sm text-white font-mono mb-4 border-b border-gray-700 pb-2">Target: <span className="text-neon-amber">{selectedIntersection}</span></div>
                
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => onManualOverride('NS_GREEN')}
                      className="group p-3 bg-gray-900 hover:bg-gray-700 rounded border border-gray-700 hover:border-green-500 transition-all text-left relative overflow-hidden"
                    >
                      <div className="text-[10px] text-gray-400 uppercase">North-South</div>
                      <div className="font-bold text-green-500 mt-1 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
                        GREEN
                      </div>
                    </button>

                    <button 
                      onClick={() => onManualOverride('EW_GREEN')}
                      className="group p-3 bg-gray-900 hover:bg-gray-700 rounded border border-gray-700 hover:border-green-500 transition-all text-left relative overflow-hidden"
                    >
                       <div className="text-[10px] text-gray-400 uppercase">East-West</div>
                       <div className="font-bold text-green-500 mt-1 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]"></div>
                        GREEN
                      </div>
                    </button>
                  </div>
                  
                  <button 
                    onClick={() => onManualOverride('ALL_RED')}
                    className="w-full p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 rounded text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Hand size={14} /> STOP ALL TRAFFIC
                  </button>
                  
                  <p className="text-[10px] text-gray-500 text-center italic mt-2">
                    *Manual override locks signals for 60s
                  </p>
                </div>
             </div>
           ) : (
             <div className="text-sm text-gray-600 italic border border-gray-800 rounded p-4 text-center">
               Select an intersection on the map to access manual signal controls.
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;