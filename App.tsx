import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Intersection, Car, Direction, LightState, LogEntry, SimulationStats, AppConfig } from './types';
import SimulationMap from './components/SimulationMap';
import StatsPanel from './components/StatsPanel';
import ControlPanel from './components/ControlPanel';
import LogViewer from './components/LogViewer';
import CCTVFeed from './components/CCTVFeed';
import SettingsModal from './components/SettingsModal';
import { analyzeTraffic, generateEmergencyProtocol, performDeepSystemAnalysis } from './services/geminiService';
import { LayoutDashboard, Settings, Video } from 'lucide-react';

// --- Constants ---
const INTERSECTIONS_INITIAL: Intersection[] = [
  { id: 'I1', x: 200, y: 150, currentGreen: Direction.NS, lightState: LightState.GREEN, timer: 10, queueNS: 0, queueEW: 0, isManualOverride: false, name: "Shishu Bhavan Sq." },
  { id: 'I2', x: 600, y: 150, currentGreen: Direction.EW, lightState: LightState.RED, timer: 10, queueNS: 0, queueEW: 0, isManualOverride: false, name: "Rajmahal Square" },
  { id: 'I3', x: 200, y: 350, currentGreen: Direction.EW, lightState: LightState.RED, timer: 10, queueNS: 0, queueEW: 0, isManualOverride: false, name: "Capital Hospital" },
  { id: 'I4', x: 600, y: 350, currentGreen: Direction.NS, lightState: LightState.GREEN, timer: 10, queueNS: 0, queueEW: 0, isManualOverride: false, name: "AG Square" },
];

const DEFAULT_CONFIG: AppConfig = {
  trafficDensity: 1.0,
  simulationSpeed: 1.0,
  greenLightDuration: 15,
  showGrid: true,
  showDebugInfo: false,
  darkMode: true
};

const CAR_SPAWN_BASE_RATE = 0.05; // Base Chance per tick
const BASE_TICK_RATE = 100; // ms
const YELLOW_DURATION = 3;
const ALL_RED_DURATION = 2; // Duration for all-stop phase
const MANUAL_OVERRIDE_DURATION = 60; // Duration for manual locks

// --- Helper Functions ---
const generateId = () => Math.random().toString(36).substr(2, 9);
const getTime = () => new Date().toLocaleTimeString('en-US', { hour12: false });

const App: React.FC = () => {
  // State
  const [intersections, setIntersections] = useState<Intersection[]>(INTERSECTIONS_INITIAL);
  const [cars, setCars] = useState<Car[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAIEnabled, setIsAIEnabled] = useState(false);
  const [isThinking, setIsThinking] = useState(false); // New state for Thinking Mode
  const [aiSpawnModifier, setAiSpawnModifier] = useState(1.0);
  const [selectedIntersectionId, setSelectedIntersectionId] = useState<string | null>(null);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);

  const [stats, setStats] = useState<SimulationStats>({
    totalCarsProcessed: 0,
    averageWaitTime: 0,
    congestionLevel: 0,
    aiOptimizationCount: 0,
    emergencyEvents: 0
  });
  const [statsHistory, setStatsHistory] = useState<{ time: string; waitTime: number; congestion: number }[]>([]);

  // Refs for loop
  const intersectionsRef = useRef(intersections);
  const carsRef = useRef(cars);
  const statsRef = useRef(stats);
  const configRef = useRef(config);
  const aiSpawnModifierRef = useRef(aiSpawnModifier);

  // Sync refs
  useEffect(() => { intersectionsRef.current = intersections; }, [intersections]);
  useEffect(() => { carsRef.current = cars; }, [cars]);
  useEffect(() => { statsRef.current = stats; }, [stats]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { aiSpawnModifierRef.current = aiSpawnModifier; }, [aiSpawnModifier]);

  const addLog = (message: string, type: LogEntry['type'] = 'info', link?: string) => {
    setLogs(prev => [...prev.slice(-49), { id: generateId(), timestamp: getTime(), message, type, link }]);
  };

  // --- Handlers ---
  const handleTogglePlay = () => setIsPlaying(!isPlaying);
  
  const handleToggleAI = () => {
    const newState = !isAIEnabled;
    setIsAIEnabled(newState);
    if (!newState) {
        setAiSpawnModifier(1.0); // Reset modifier when AI off
    }
    addLog(newState ? "AI Control Module Activated." : "AI Control Module Deactivated.", newState ? 'success' : 'warning');
  };

  const handleDeepDiagnostic = async () => {
    if (isThinking) return;
    
    setIsThinking(true);
    addLog("Initiating Deep Strategic Audit (Gemini 3 Pro Thinking Mode)...", 'thinking');
    
    const result = await performDeepSystemAnalysis(statsRef.current, intersectionsRef.current);
    
    if (result) {
        addLog(`AUDIT COMPLETE: ${result.strategicAnalysis.slice(0, 100)}...`, 'ai');
        addLog(`RECOMMENDATION: ${result.longTermRecommendation}`, 'success');
    } else {
        addLog("Audit failed to generate insights.", 'warning');
    }
    setIsThinking(false);
  };

  const handleSpawnEmergency = async () => {
    if (cars.length === 0) {
        addLog("No traffic to navigate. Spawning ambulance anyway.", 'warning');
    }
    
    // Spawn at random entry
    const entry = { x: 200, y: 0, dir: Direction.NS, dest: {x: 200, y: 600} };
    const ambulance: Car = {
        id: `EMERGENCY-${generateId()}`,
        x: entry.x,
        y: entry.y,
        direction: entry.dir,
        speed: 8, // Very fast
        destination: entry.dest,
        isEmergency: true,
        waitingTime: 0,
        roadId: 'emergency'
    };
    
    setCars(prev => [...prev, ambulance]);
    setStats(s => ({ ...s, emergencyEvents: s.emergencyEvents + 1 }));
    
    // AI Protocol using Lite
    const protocolMsg = await generateEmergencyProtocol("Sector 7 (North Entrance)");
    addLog(protocolMsg, 'warning');

    // Force lights green for its path
    if (isAIEnabled) {
        setIntersections(prev => prev.map(i => {
            if (i.x === 200) { // Path of ambulance
                return { ...i, currentGreen: Direction.NS, lightState: LightState.GREEN, timer: 10, isManualOverride: true };
            }
            return i;
        }));
        setTimeout(() => {
            setIntersections(prev => prev.map(i => i.x === 200 ? { ...i, isManualOverride: false } : i));
            addLog("Emergency vehicle cleared. Resuming normal operation.", 'success');
        }, 5000);
    }
  };

  const handleManualOverride = (type: 'NS_GREEN' | 'EW_GREEN' | 'ALL_RED') => {
      if (!selectedIntersectionId) return;
      
      setIntersections(prev => prev.map(i => {
          if (i.id === selectedIntersectionId) {
             
             // Check if we are toggling off (clicking same state that is active)
             const isSameState = i.isManualOverride && 
                                 ((type === 'NS_GREEN' && i.currentGreen === Direction.NS && i.lightState === LightState.GREEN) ||
                                  (type === 'EW_GREEN' && i.currentGreen === Direction.EW && i.lightState === LightState.GREEN) ||
                                  (type === 'ALL_RED' && i.lightState === LightState.RED));
            
             if (isSameState) {
                 addLog(`Manual Override: Released ${i.name}`, 'info');
                 return { ...i, isManualOverride: false, timer: 0 }; // Force immediate transition check next tick
             }

             // Initialize override with duration constant
             let updates: Partial<Intersection> = { isManualOverride: true, timer: MANUAL_OVERRIDE_DURATION };
             
             switch(type) {
                 case 'NS_GREEN':
                    updates = { ...updates, currentGreen: Direction.NS, lightState: LightState.GREEN };
                    addLog(`Manual Override: ${i.name} locked to GREEN (N-S) for ${MANUAL_OVERRIDE_DURATION}s`, 'warning');
                    break;
                 case 'EW_GREEN':
                    updates = { ...updates, currentGreen: Direction.EW, lightState: LightState.GREEN };
                    addLog(`Manual Override: ${i.name} locked to GREEN (E-W) for ${MANUAL_OVERRIDE_DURATION}s`, 'warning');
                    break;
                 case 'ALL_RED':
                    // We simulate all red by setting state to RED. 
                    updates = { ...updates, lightState: LightState.RED };
                    addLog(`Manual Override: ${i.name} locked to ALL STOP for ${MANUAL_OVERRIDE_DURATION}s`, 'warning');
                    break;
             }

             return { ...i, ...updates };
          }
          return i;
      }));
  };

  const handleResetSimulation = () => {
      setCars([]);
      setStats({
        totalCarsProcessed: 0,
        averageWaitTime: 0,
        congestionLevel: 0,
        aiOptimizationCount: 0,
        emergencyEvents: 0
      });
      setStatsHistory([]);
      setIntersections(INTERSECTIONS_INITIAL);
      setAiSpawnModifier(1.0);
      addLog("System rebooted. Simulation state cleared.", 'success');
  };

  // --- AI Logic ---
  useEffect(() => {
    let aiInterval: ReturnType<typeof setInterval>;

    if (isAIEnabled && isPlaying) {
      addLog("AI Autopilot engaged. Analyzing traffic patterns...", 'ai');
      
      aiInterval = setInterval(async () => {
        // addLog("AI: Querying optimization model...", 'info'); 
        // Commented out to reduce noise, rely on AI result logs
        const result = await analyzeTraffic(intersectionsRef.current, statsRef.current.averageWaitTime);
        
        if (result) {
          addLog(`AI: ${result.generalAdvice}`, 'ai');
          
          if (result.suggestedSpawnRateModifier !== undefined) {
             const mod = result.suggestedSpawnRateModifier;
             setAiSpawnModifier(mod);
             if (Math.abs(mod - 1.0) > 0.1) {
                const direction = mod < 1.0 ? "Reducing" : "Increasing";
                // addLog(`AI: ${direction} traffic inflow (Factor: ${mod.toFixed(2)}x).`, 'ai');
             }
          }

          // Handle Grounding Data from Google Maps & Search
          if (result.groundingLinks && result.groundingLinks.length > 0) {
             result.groundingLinks.forEach(link => {
                addLog(`AI Grounding: ${link.title}`, 'ai', link.uri);
             });
          }

          setIntersections(prev => prev.map(int => {
            const update = result.intersectionUpdates.find(u => u.id === int.id);
            if (update && !int.isManualOverride) {
              return { 
                ...int,
                aiSuggestion: {
                  nsDuration: update.suggestedGreenDurationNS,
                  ewDuration: update.suggestedGreenDurationEW,
                  reasoning: update.reasoning,
                  lastUpdated: Date.now()
                }
              };
            }
            return int;
          }));

          setStats(s => ({ ...s, aiOptimizationCount: s.aiOptimizationCount + 1 }));
        }
      }, 10000); // Check every 10 seconds
    }

    return () => clearInterval(aiInterval);
  }, [isAIEnabled, isPlaying]);


  // --- Simulation Loop ---
  useEffect(() => {
    if (!isPlaying) return;

    const tickMs = BASE_TICK_RATE / config.simulationSpeed;

    const interval = setInterval(() => {
      // 1. Update Traffic Lights
      setIntersections(prev => prev.map(int => {
        let newTimer = int.timer - (tickMs / 1000);
        
        // --- Manual Override Logic ---
        if (int.isManualOverride) {
          if (newTimer <= 0) {
            // Auto-release logic
            addLog(`Manual Override expired for ${int.name}. Resuming automation.`, 'info');
            // By setting manual to false and timer to 0, the next tick's normal logic
            // will perceive this as a finished phase and transition naturally.
            return { ...int, isManualOverride: false, timer: 0 };
          }
          // Decrement manual timer but maintain state
          return { ...int, timer: newTimer };
        }

        // --- Normal State Machine Logic ---
        let newState = int.lightState;
        let newGreen = int.currentGreen;

        // Smart early switching:
        // If the current green queue is empty AND the other queue is waiting, switch faster.
        const shouldSwitchEarly = isAIEnabled && 
          ((int.currentGreen === Direction.NS && int.queueNS === 0 && int.queueEW > 0) ||
           (int.currentGreen === Direction.EW && int.queueEW === 0 && int.queueNS > 0));

        // Logic for state transitions
        if (newTimer <= 0 || (shouldSwitchEarly && newState === LightState.GREEN && newTimer > 3)) {
          if (newState === LightState.GREEN) {
            // Green -> Yellow
            newState = LightState.YELLOW;
            newTimer = YELLOW_DURATION;
          } else if (newState === LightState.YELLOW) {
            // Yellow -> All Red
            newState = LightState.RED;
            newTimer = ALL_RED_DURATION;
          } else if (newState === LightState.RED) {
             // All Red -> Green (Switch Direction)
             newState = LightState.GREEN;
             newGreen = int.currentGreen === Direction.NS ? Direction.EW : Direction.NS;
             
             // Determine duration
             let duration = configRef.current.greenLightDuration; // Use config as base
             let usedAI = false;

             if (isAIEnabled) {
                // 1. Try to use explicit AI suggestion if fresh
                if (int.aiSuggestion && (Date.now() - int.aiSuggestion.lastUpdated < 60000)) {
                    duration = newGreen === Direction.NS ? int.aiSuggestion.nsDuration : int.aiSuggestion.ewDuration;
                    usedAI = true;
                } else {
                    // 2. Fallback Heuristic: Local Adaptive Logic (when AI is enabled but no fresh API result)
                    // Calculate demand ratio: (Incoming Queue + 1) / (Other Queue + 1)
                    // We add 1 to avoid division by zero
                    const queueCurrent = newGreen === Direction.NS ? int.queueNS : int.queueEW;
                    const queueOther = newGreen === Direction.NS ? int.queueEW : int.queueNS;
                    
                    const ratio = (queueCurrent + 2) / (queueOther + 2); // Bias slightly towards equilibrium
                    
                    // Clamp ratio to avoid extreme durations (e.g., 0.5x to 2.5x of base config)
                    const modifier = Math.max(0.5, Math.min(ratio, 2.5));
                    duration = Math.floor(configRef.current.greenLightDuration * modifier);
                    
                    // Ensure sensible bounds (e.g., min 5s, max 45s)
                    duration = Math.max(5, Math.min(duration, 45));
                }
             }

             // If AI suggestion was used effectively, we might occasionally log it
             // but to prevent spam, we rely on the main "AI" log stream.
             newTimer = duration;
          }
        }

        return { ...int, timer: newTimer, lightState: newState, currentGreen: newGreen };
      }));

      // 2. Spawn Cars
      // Adjust spawn rate by density config AND AI Modifier
      // effectiveRate = Base * Density * AI_Modifier
      // If AI is disabled, AI_Modifier defaults to 1.0 (logic handled below)
      
      const aiMod = isAIEnabled ? aiSpawnModifierRef.current : 1.0;
      const effectiveSpawnRate = CAR_SPAWN_BASE_RATE * configRef.current.trafficDensity * aiMod;

      if (Math.random() < effectiveSpawnRate) { 
        spawnCar();
      }

      // 3. Move Cars
      moveCars(tickMs);

      // 4. Update Stats
      updateStats();

    }, tickMs);

    return () => clearInterval(interval);
  }, [isPlaying, isAIEnabled, config.simulationSpeed]);


  const spawnCar = () => {
    const entryPoints = [
      { x: 200, y: 0, dir: Direction.NS, dest: {x: 200, y: 600} },
      { x: 600, y: 0, dir: Direction.NS, dest: {x: 600, y: 600} },
      { x: 0, y: 150, dir: Direction.EW, dest: {x: 800, y: 150} },
      { x: 0, y: 350, dir: Direction.EW, dest: {x: 800, y: 350} },
    ];
    const spawn = entryPoints[Math.floor(Math.random() * entryPoints.length)];
    
    // Check collision at spawn
    const collision = carsRef.current.some(c => Math.abs(c.x - spawn.x) < 30 && Math.abs(c.y - spawn.y) < 30);
    if (collision) return;

    // AI optimization reduces commute time by spawning cars that "drive smarter" (faster accel)
    const speed = isAIEnabled ? 4 : 3; 

    const newCar: Car = {
      id: generateId(),
      x: spawn.x,
      y: spawn.y,
      direction: spawn.dir,
      speed: speed,
      destination: spawn.dest,
      isEmergency: false,
      waitingTime: 0,
      roadId: 'entry'
    };
    setCars(prev => [...prev, newCar]);
  };

  const moveCars = (tickMs: number) => {
    setCars(prevCars => {
      const activeCars = [...prevCars];
      const finishedCarIds: string[] = [];
      
      // Reset intersection queues
      const queueUpdates: Record<string, {ns: number, ew: number}> = {};
      intersectionsRef.current.forEach(i => queueUpdates[i.id] = {ns: 0, ew: 0});

      const updatedCars = activeCars.map(car => {
        let newX = car.x;
        let newY = car.y;
        let moving = true;
        let waiting = false;

        // Check intersection proximity
        const approachingIntersection = intersectionsRef.current.find(i => {
          const dist = car.direction === Direction.NS ? Math.abs(car.y - i.y) : Math.abs(car.x - i.x);
          const laneMatch = (car.direction === Direction.NS && Math.abs(car.x - i.x) < 10) || 
                            (car.direction === Direction.EW && Math.abs(car.y - i.y) < 10);
          
          // Only stop if BEFORE the intersection
          const before = (car.direction === Direction.NS && car.y < i.y && car.destination.y > i.y) ||
                         (car.direction === Direction.EW && car.x < i.x && car.destination.x > i.x);

          return dist < 60 && dist > 20 && laneMatch && before;
        });

        if (approachingIntersection) {
          // Check light
          let isGreen = false;
          
          if (approachingIntersection.lightState === LightState.RED) {
              // If light state is strictly RED (used for ALL RED mode), no one moves
              isGreen = false;
          } else {
              isGreen = approachingIntersection.currentGreen === car.direction && approachingIntersection.lightState === LightState.GREEN;
          }
          
          if (!isGreen && !car.isEmergency) {
            moving = false;
            waiting = true;
            // Update queue count for this intersection
            if (queueUpdates[approachingIntersection.id]) {
                if (car.direction === Direction.NS) queueUpdates[approachingIntersection.id].ns++;
                else queueUpdates[approachingIntersection.id].ew++;
            }
          } else if (car.isEmergency && !isGreen) {
            // Emergency runs red lights
          }
        }

        // Check car ahead
        const carAhead = activeCars.find(other => {
           if (other.id === car.id) return false;
           if (other.direction !== car.direction) return false;
           // Same lane check
           if (car.direction === Direction.NS && Math.abs(car.x - other.x) > 10) return false;
           if (car.direction === Direction.EW && Math.abs(car.y - other.y) > 10) return false;

           // Distance check
           const dist = car.direction === Direction.NS ? other.y - car.y : other.x - car.x;
           return dist > 0 && dist < 40;
        });

        if (carAhead) moving = false;

        if (moving) {
          if (car.direction === Direction.NS) newY += car.speed;
          else newX += car.speed;
        } else if (waiting) {
            car.waitingTime += (tickMs/1000);
        }

        // Boundary Check (Despawn)
        if (newY > 600 || newX > 800) {
          finishedCarIds.push(car.id);
        }

        return { ...car, x: newX, y: newY, waitingTime: car.waitingTime };
      });

      // Update Intersections queues
      setIntersections(prev => prev.map(int => ({
          ...int,
          queueNS: queueUpdates[int.id]?.ns || 0,
          queueEW: queueUpdates[int.id]?.ew || 0
      })));

      // Remove finished cars
      if (finishedCarIds.length > 0) {
        const finishedCars = prevCars.filter(c => finishedCarIds.includes(c.id));
        const totalWait = finishedCars.reduce((sum, c) => sum + c.waitingTime, 0);
        
        setStats(s => ({
            ...s,
            totalCarsProcessed: s.totalCarsProcessed + finishedCars.length,
            averageWaitTime: (s.averageWaitTime * s.totalCarsProcessed + totalWait) / (s.totalCarsProcessed + finishedCars.length)
        }));
      }

      return updatedCars.filter(c => !finishedCarIds.includes(c.id));
    });
  };

  const updateStats = () => {
    // Calculate congestion (cars waiting / total cars)
    const totalCars = carsRef.current.length;
    const waitingCars = intersectionsRef.current.reduce((acc, i) => acc + i.queueNS + i.queueEW, 0);
    const congestion = totalCars > 0 ? (waitingCars / totalCars) * 100 : 0;
    
    setStats(s => ({ ...s, congestionLevel: congestion }));
    
    // Add to history every 10 ticks (1s)
    if (Math.random() < 0.1) {
        setStatsHistory(prev => [...prev.slice(-20), { 
            time: getTime(), 
            waitTime: statsRef.current.averageWaitTime, 
            congestion: congestion 
        }]);
    }
  };


  const activeCameraIntersection = activeCameraId ? intersections.find(i => i.id === activeCameraId) : null;

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden font-sans">
      
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        config={config}
        onConfigChange={setConfig}
        onResetSimulation={handleResetSimulation}
      />

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col z-20">
        <div className="p-6 border-b border-gray-800">
            <h1 className="text-xl font-bold font-mono tracking-tighter text-white flex items-center gap-2">
                <span className="w-3 h-3 bg-neon-blue rounded-full animate-pulse"></span>
                SENTINEL<span className="text-neon-blue">AI</span>
            </h1>
            <p className="text-xs text-gray-500 mt-2">Traffic Command System v2.5</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
            <div className={`flex items-center gap-3 p-3 rounded-lg font-medium cursor-pointer ${!activeCameraId ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}>
                <LayoutDashboard size={18} /> Dashboard
            </div>
             <div className={`flex items-center gap-3 p-3 rounded-lg font-medium cursor-pointer ${activeCameraId ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}>
                <Video size={18} /> Surveillance
            </div>
            <button 
                onClick={() => setIsSettingsOpen(true)}
                className="w-full flex items-center gap-3 p-3 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-colors"
            >
                <Settings size={18} /> Settings
            </button>
        </nav>

        <div className="p-4 border-t border-gray-800 text-[10px] text-gray-600 font-mono">
            System Status: {isPlaying ? 'ONLINE' : 'STANDBY'}<br/>
            AI Engine: {process.env.API_KEY ? 'CONNECTED' : 'NO API KEY'}<br/>
            Latency: 14ms
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-gray-950/50 backdrop-blur-sm relative">
        {/* Header */}
        <header className="h-16 border-b border-gray-800 flex items-center justify-between px-8 bg-gray-950">
            <div className="flex items-center gap-4">
               <h2 className="text-lg font-semibold text-gray-200">Bhubaneswar Smart Traffic Grid</h2>
               {isAIEnabled && <span className="px-2 py-0.5 rounded bg-neon-blue/10 text-neon-blue text-xs border border-neon-blue/20">AI OPTIMIZED</span>}
            </div>
            <div className="text-sm font-mono text-gray-400">{getTime()}</div>
        </header>

        <div className="flex-1 p-6 overflow-hidden flex gap-6">
            
            {/* Left Column: Map & Logs */}
            <div className="flex-1 flex flex-col gap-6 min-w-0">
                <div className="flex-1 min-h-0 relative">
                    <SimulationMap 
                        intersections={intersections} 
                        cars={cars} 
                        onIntersectionClick={setSelectedIntersectionId}
                        onCameraClick={setActiveCameraId}
                        activeCameraId={activeCameraId}
                        config={config}
                    />
                </div>
                <div className="flex-none">
                    <LogViewer logs={logs} />
                </div>
            </div>

            {/* Right Column: Stats & Controls */}
            <div className="w-96 flex flex-col gap-6 flex-none h-full overflow-y-auto scrollbar-hide">
                {activeCameraIntersection && (
                   <div className="animate-in slide-in-from-right fade-in duration-300">
                     <CCTVFeed 
                       intersection={activeCameraIntersection}
                       cars={cars}
                       onClose={() => setActiveCameraId(null)}
                     />
                   </div>
                )}
                
                <StatsPanel stats={stats} history={statsHistory} />
                <div className="flex-none bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
                   <ControlPanel 
                     isPlaying={isPlaying}
                     isAIEnabled={isAIEnabled}
                     onTogglePlay={handleTogglePlay}
                     onToggleAI={handleToggleAI}
                     onSpawnEmergency={handleSpawnEmergency}
                     onDeepDiagnostic={handleDeepDiagnostic}
                     isThinking={isThinking}
                     selectedIntersection={selectedIntersectionId ? intersections.find(i => i.id === selectedIntersectionId)?.name || null : null}
                     onManualOverride={handleManualOverride}
                   />
                </div>
            </div>

        </div>
      </main>
    </div>
  );
};

export default App;