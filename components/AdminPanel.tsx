import React, { useState } from 'react';
import { HistoryItem } from '../types';
import { 
  X, 
  Activity, 
  Database, 
  Server, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu,
  Search,
  Settings,
  ShieldCheck
} from 'lucide-react';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
}

const AdminPanel: React.FC<AdminPanelProps> = ({ isOpen, onClose, history }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'settings'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  // Calculate Stats
  const totalRequests = history.length;
  const errorCount = history.filter(h => h.response.status === 'error').length;
  const successRate = totalRequests > 0 ? ((totalRequests - errorCount) / totalRequests) * 100 : 100;
  
  const totalTime = history.reduce((acc, curr) => acc + (curr.response.executionTime || 0), 0);
  const avgLatency = totalRequests > 0 ? totalTime / totalRequests : 0;

  const modelDistribution = {
    pro: history.filter(h => h.modelType === 'pro').length,
    flash: history.filter(h => h.modelType === 'flash').length,
    lite: history.filter(h => h.modelType === 'lite').length,
    gpt5: history.filter(h => h.modelType === 'gpt5').length,
  };

  const filteredHistory = history.filter(item => 
    item.query.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.response.result.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-6xl h-full max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-700 bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">System Administration</h2>
              <p className="text-xs text-slate-400 font-mono">SESSION-ID: {Date.now().toString(36).toUpperCase()}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Layout */}
        <div className="flex flex-1 overflow-hidden">
          
          {/* Sidebar */}
          <div className="w-64 bg-slate-900 border-r border-slate-700 p-4 flex flex-col gap-2">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              <Activity className="w-5 h-5" /> Dashboard
            </button>
            <button 
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === 'logs' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              <Database className="w-5 h-5" /> Request Logs
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
            >
              <Settings className="w-5 h-5" /> Settings
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto bg-slate-950/50 p-8">
            
            {/* DASHBOARD VIEW */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900 border border-slate-700 p-5 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                        <Activity className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-slate-500">TOTAL</span>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">{totalRequests}</div>
                    <div className="text-xs text-slate-400">Requests processed</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-700 p-5 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                        <Clock className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-slate-500">LATENCY</span>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">{avgLatency.toFixed(0)}ms</div>
                    <div className="text-xs text-slate-400">Average response time</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-700 p-5 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                        <Server className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-slate-500">SUCCESS</span>
                    </div>
                    <div className="text-3xl font-bold text-white mb-1">{successRate.toFixed(1)}%</div>
                    <div className="text-xs text-slate-400">Successful completions</div>
                  </div>

                  <div className="bg-slate-900 border border-slate-700 p-5 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono text-slate-500">USAGE</span>
                    </div>
                    <div className="flex gap-2 text-xs flex-wrap">
                      <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700">GPT-5: {modelDistribution.gpt5}</span>
                      <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700">Pro: {modelDistribution.pro}</span>
                      <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700">Flash: {modelDistribution.flash}</span>
                      <span className="px-2 py-1 rounded bg-slate-800 border border-slate-700">Lite: {modelDistribution.lite}</span>
                    </div>
                  </div>
                </div>

                {/* Status Section */}
                <div className="bg-slate-900 border border-slate-700 rounded-xl p-6">
                   <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                     <Server className="w-5 h-5 text-indigo-400" /> System Health
                   </h3>
                   <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-lg border border-slate-800">
                         <div className="flex items-center gap-3">
                           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                           <span className="text-slate-300 font-medium">Gemini API Connection</span>
                         </div>
                         <span className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-2 py-1 rounded">OPERATIONAL</span>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-lg border border-slate-800">
                         <div className="flex items-center gap-3">
                           <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                           <span className="text-slate-300 font-medium">LaTeX Rendering Engine</span>
                         </div>
                         <span className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-2 py-1 rounded">v0.16.9 (KaTeX)</span>
                      </div>
                   </div>
                </div>
              </div>
            )}

            {/* LOGS VIEW */}
            {activeTab === 'logs' && (
              <div className="flex flex-col h-full">
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Search logs..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="text-xs text-slate-400 font-mono">
                    Showing {filteredHistory.length} records
                  </div>
                </div>

                <div className="flex-1 overflow-auto rounded-xl border border-slate-700 shadow-sm">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900 text-slate-400 uppercase font-medium text-xs sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-3 border-b border-slate-700">Status</th>
                        <th className="px-4 py-3 border-b border-slate-700">Intent</th>
                        <th className="px-4 py-3 border-b border-slate-700">Timestamp</th>
                        <th className="px-4 py-3 border-b border-slate-700">Model</th>
                        <th className="px-4 py-3 border-b border-slate-700">Latency</th>
                        <th className="px-4 py-3 border-b border-slate-700 w-1/4">Query</th>
                        <th className="px-4 py-3 border-b border-slate-700 w-1/4">Result (Snippet)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                      {filteredHistory.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                            No logs found.
                          </td>
                        </tr>
                      ) : (
                        filteredHistory.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-800/50 transition-colors">
                            <td className="px-4 py-3">
                              {item.response.status === 'success' ? (
                                <span className="flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> 200 OK
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 text-red-400 text-xs font-medium">
                                  <AlertTriangle className="w-3.5 h-3.5" /> ERROR
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                               <span className="text-xs text-slate-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700">
                                 {item.response.intent || 'N/A'}
                               </span>
                            </td>
                            <td className="px-4 py-3 text-slate-400 font-mono text-xs">
                              {new Date(item.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="px-4 py-3">
                               <span className={`text-xs px-2 py-0.5 rounded border ${
                                 item.modelType === 'lite' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                                 item.modelType === 'flash' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                                 item.modelType === 'gpt5' ? 'bg-pink-500/10 text-pink-400 border-pink-500/20' :
                                 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                               }`}>
                                 {item.modelType.toUpperCase()}
                               </span>
                            </td>
                            <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                              {item.response.executionTime ? `${item.response.executionTime.toFixed(0)}ms` : '-'}
                            </td>
                            <td className="px-4 py-3 text-slate-300 max-w-xs truncate" title={item.query}>
                              {item.query}
                            </td>
                            <td className="px-4 py-3 text-slate-400 max-w-xs truncate">
                              {item.response.formatted_result}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SETTINGS VIEW */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl">
                <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Application Config</h3>
                  <p className="text-sm text-slate-400 mb-6">These settings are local to your session.</p>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-lg border border-slate-800">
                      <div>
                        <div className="text-slate-200 font-medium mb-1">Debug Mode</div>
                        <div className="text-xs text-slate-500">Log detailed output to browser console</div>
                      </div>
                      <div className="w-10 h-6 bg-slate-700 rounded-full relative cursor-not-allowed opacity-50">
                        <div className="absolute left-1 top-1 w-4 h-4 bg-slate-400 rounded-full"></div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-lg border border-slate-800">
                      <div>
                        <div className="text-slate-200 font-medium mb-1">Persist History</div>
                        <div className="text-xs text-slate-500">Save session history to LocalStorage</div>
                      </div>
                      <div className="w-10 h-6 bg-indigo-600 rounded-full relative cursor-pointer">
                         <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-red-950/10 border border-red-900/30 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-red-400 mb-4">Danger Zone</h3>
                  <button className="px-4 py-2 bg-red-900/20 hover:bg-red-900/40 text-red-400 border border-red-900/50 rounded-lg text-sm font-medium transition-colors">
                    Reset Application State
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;