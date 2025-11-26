import React from 'react';
import { X, Cpu, Layers, Activity, Zap } from 'lucide-react';
import { AppConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: AppConfig;
  onConfigChange: (newConfig: AppConfig) => void;
  onResetSimulation: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  config, 
  onConfigChange,
  onResetSimulation
}) => {
  if (!isOpen) return null;

  const handleChange = (key: keyof AppConfig, value: any) => {
    onConfigChange({ ...config, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-[500px] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-2 text-white font-mono text-lg font-bold">
            <SettingsIcon />
            SYSTEM CONFIGURATION
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-8">
          
          {/* Simulation Parameters */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <Activity size={14} /> Simulation Parameters
            </h3>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">Traffic Density</span>
                <span className="text-neon-blue font-mono">{(config.trafficDensity * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range" 
                min="0.1" 
                max="3.0" 
                step="0.1"
                value={config.trafficDensity}
                onChange={(e) => handleChange('trafficDensity', parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-neon-blue"
              />
              <p className="text-[10px] text-gray-600">Adjusts the frequency of vehicle spawning at entry points.</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">Base Green Duration</span>
                <span className="text-neon-blue font-mono">{config.greenLightDuration}s</span>
              </div>
              <input 
                type="range" 
                min="5" 
                max="60" 
                step="5"
                value={config.greenLightDuration}
                onChange={(e) => handleChange('greenLightDuration', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-neon-blue"
              />
              <p className="text-[10px] text-gray-600">Sets the standard duration for green lights when AI is inactive.</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">Tick Rate (Speed)</span>
                <span className="text-neon-blue font-mono">{config.simulationSpeed.toFixed(1)}x</span>
              </div>
              <input 
                type="range" 
                min="0.1" 
                max="2.0" 
                step="0.1"
                value={config.simulationSpeed}
                onChange={(e) => handleChange('simulationSpeed', parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-neon-blue"
              />
            </div>
          </div>

          {/* Visuals */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <Layers size={14} /> Visual Overlays
            </h3>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">Show Grid Lines</span>
              <button 
                onClick={() => handleChange('showGrid', !config.showGrid)}
                className={`w-10 h-5 rounded-full relative transition-colors ${config.showGrid ? 'bg-neon-blue' : 'bg-gray-700'}`}
              >
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.showGrid ? 'left-6' : 'left-1'}`}></div>
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">Show Debug Labels (ID/Coords)</span>
              <button 
                onClick={() => handleChange('showDebugInfo', !config.showDebugInfo)}
                className={`w-10 h-5 rounded-full relative transition-colors ${config.showDebugInfo ? 'bg-neon-blue' : 'bg-gray-700'}`}
              >
                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${config.showDebugInfo ? 'left-6' : 'left-1'}`}></div>
              </button>
            </div>
          </div>

          {/* System Actions */}
          <div className="pt-4 border-t border-gray-800">
             <button 
               onClick={() => { onResetSimulation(); onClose(); }}
               className="w-full py-3 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-bold text-sm transition-all flex items-center justify-center gap-2"
             >
               <Zap size={16} /> REBOOT SYSTEM / CLEAR TRAFFIC
             </button>
          </div>

        </div>
      </div>
    </div>
  );
};

const SettingsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
);

export default SettingsModal;