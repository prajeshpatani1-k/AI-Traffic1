import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../types';
import { Terminal, ExternalLink } from 'lucide-react';

interface LogViewerProps {
  logs: LogEntry[];
}

const LogViewer: React.FC<LogViewerProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-hidden flex flex-col h-64 font-mono text-sm">
      <div className="bg-gray-900 p-2 border-b border-gray-800 flex items-center gap-2 text-gray-400 text-xs uppercase tracking-widest">
        <Terminal size={14} /> System Logs
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-hide">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-2">
            <span className="text-gray-600 flex-shrink-0">[{log.timestamp}]</span>
            <span className={`flex-1 ${
              log.type === 'success' ? 'text-green-400' :
              log.type === 'warning' ? 'text-yellow-400' :
              log.type === 'ai' ? 'text-neon-blue' : 'text-gray-300'
            }`}>
              {log.type === 'ai' && '🤖 '}
              {log.message}
              {log.link && (
                 <a 
                   href={log.link} 
                   target="_blank" 
                   rel="noopener noreferrer" 
                   className="ml-2 inline-flex items-center gap-1 underline opacity-70 hover:opacity-100 transition-opacity text-xs"
                 >
                   <ExternalLink size={10} /> View Map
                 </a>
              )}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogViewer;