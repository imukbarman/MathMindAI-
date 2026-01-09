import React, { useState, useRef, useEffect } from 'react';
import { solveMathProblem, resetMemory } from './services/geminiService';
import { MathResponse, HistoryItem } from './types';
import MathRenderer from './components/MathRenderer';
import ExamplePrompts from './components/ExamplePrompts';
import AdminPanel from './components/AdminPanel';
import Graph2D from './components/Graph2D';
import SettingsModal from './components/SettingsModal';
import { 
  Calculator, 
  Send, 
  Loader2, 
  History, 
  Trash2, 
  AlertCircle,
  Sigma,
  Image as ImageIcon,
  X,
  Zap,
  BrainCircuit,
  Feather,
  Timer,
  ShieldCheck,
  Sparkles,
  Settings
} from 'lucide-react';

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentResponse, setCurrentResponse] = useState<MathResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{data: string, mimeType: string} | null>(null);
  const [modelType, setModelType] = useState<'pro' | 'flash' | 'lite' | 'gpt5'>('pro');
  const [precision, setPrecision] = useState(4);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Extract base64 data and mime type
        // Data URL format: "data:image/jpeg;base64,/9j/4AAQSk..."
        const match = base64String.match(/^data:(.+);base64,(.+)$/);
        if (match) {
          setSelectedImage({
            mimeType: match[1],
            data: match[2]
          });
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset file input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !selectedImage) || isLoading) return;

    setIsLoading(true);
    setCurrentResponse(null); // Clear previous result to focus on loading

    const startTime = performance.now();
    const response = await solveMathProblem(input, selectedImage || undefined, modelType, precision);
    const endTime = performance.now();
    
    // Inject execution time
    response.executionTime = endTime - startTime;
    
    setIsLoading(false);
    setCurrentResponse(response);
    
    // Clear image after successful submission
    if (response.status === 'success') {
      setSelectedImage(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        query: input || (selectedImage ? 'Image Problem' : 'Math Problem'),
        response: response,
        timestamp: Date.now(),
        modelType: modelType // Track which model was used
      };
      setHistory(prev => [newItem, ...prev]);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setShowHistory(false);
    resetMemory(); // Clear AI context
  };

  const loadFromHistory = (item: HistoryItem) => {
    setInput(item.query);
    setCurrentResponse(item.response);
    setShowHistory(false);
    // Sync the model selector to what was used in history, or keep current? 
    // Let's keep current to allow trying same query on different model.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Admin Panel: Ctrl + Shift + A
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setShowAdmin(prev => !prev);
        return;
      }

      // Ignore if modifier keys are pressed (e.g. Ctrl+H, Alt+H)
      // Exception: Ctrl+Shift+A handled above
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const isInputFocused = document.activeElement === inputRef.current;

      // Toggle History (H) - only if not typing in the input
      if (e.key.toLowerCase() === 'h' && !isInputFocused) {
        e.preventDefault();
        setShowHistory(prev => !prev);
      }

      // Clear Input / Close History / Close Admin / Close Settings (Escape)
      if (e.key === 'Escape') {
        if (showAdmin) {
          setShowAdmin(false);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showHistory) {
          setShowHistory(false);
          return;
        }

        if (input || selectedImage) {
          e.preventDefault();
          setInput('');
          setSelectedImage(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
          inputRef.current?.focus(); // Focus back to input for quick typing
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [input, selectedImage, showHistory, showAdmin, showSettings]);

  // Auto scroll to result when it appears
  useEffect(() => {
    if (currentResponse && !isLoading && bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentResponse, isLoading]);

  const getModelLabel = () => {
    switch(modelType) {
      case 'gpt5': return 'GPT-5.2 (Preview)';
      case 'pro': return 'Gemini 3 Pro';
      case 'flash': return 'Gemini 3 Flash';
      case 'lite': return 'Gemini Flash Lite';
    }
  };

  const getModelColorClass = (isActive: boolean, type: string) => {
    if (!isActive) return 'text-slate-400 hover:text-slate-300';
    if (type === 'gpt5') return 'bg-pink-500/10 text-pink-400 shadow-sm';
    if (type === 'pro') return 'bg-indigo-500/10 text-indigo-400 shadow-sm';
    if (type === 'flash') return 'bg-amber-500/10 text-amber-400 shadow-sm';
    if (type === 'lite') return 'bg-emerald-500/10 text-emerald-400 shadow-sm';
    return '';
  };

  const getModelDescription = () => {
    switch(modelType) {
      case 'gpt5': return 'next-gen reasoning';
      case 'pro': return 'complex reasoning';
      case 'flash': return 'standard tasks';
      case 'lite': return 'lightning fast answers';
    }
  };

  const getModelColorText = () => {
    switch(modelType) {
      case 'gpt5': return 'text-pink-400 font-medium';
      case 'pro': return 'text-indigo-400 font-medium';
      case 'flash': return 'text-amber-400 font-medium';
      case 'lite': return 'text-emerald-400 font-medium';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30">
      <AdminPanel isOpen={showAdmin} onClose={() => setShowAdmin(false)} history={history} />
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} precision={precision} setPrecision={setPrecision} />
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-400">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Sigma className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">MathMind<span className="text-indigo-400">AI</span></span>
          </div>
          <div className="flex items-center gap-3">
             {/* Model Toggle in Header for Desktop or clean look */}
             <div className="hidden sm:flex bg-slate-900 rounded-lg p-1 border border-slate-800">
                <button
                  onClick={() => setModelType('lite')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'lite', 'lite')}`}
                >
                  <Feather className="w-3 h-3" />
                  Lite
                </button>
                <button
                  onClick={() => setModelType('flash')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'flash', 'flash')}`}
                >
                  <Zap className="w-3 h-3" />
                  Flash
                </button>
                <button
                  onClick={() => setModelType('pro')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'pro', 'pro')}`}
                >
                  <BrainCircuit className="w-3 h-3" />
                  Pro
                </button>
                <button
                  onClick={() => setModelType('gpt5')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'gpt5', 'gpt5')}`}
                >
                  <Sparkles className="w-3 h-3" />
                  GPT-5.2
                </button>
             </div>

            <button 
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium hover:bg-slate-800 text-slate-400"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={`p-2 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium
                ${showHistory ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
              title="History (H)"
            >
              <History className="w-5 h-5" />
              <span className="hidden sm:inline">History</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-20 px-4 max-w-3xl mx-auto flex flex-col items-center min-h-[calc(100vh-80px)]">
        
        {/* Intro / Empty State */}
        {!currentResponse && !isLoading && (
          <div className="text-center mt-10 mb-8 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 bg-gradient-to-r from-indigo-300 via-purple-300 to-indigo-300 bg-clip-text text-transparent">
              Fast & Accurate.
            </h1>
            <p className="text-slate-400 text-lg max-w-md mx-auto">
              Solve anything from basic arithmetic to advanced calculus.
            </p>
          </div>
        )}

        {/* Input Area */}
        <div className="w-full sticky top-20 z-40 mb-8">
           {/* Model Toggle for Mobile */}
           <div className="sm:hidden flex justify-center mb-3">
              <div className="bg-slate-900 rounded-lg p-1 border border-slate-800 inline-flex flex-wrap justify-center">
                <button
                  onClick={() => setModelType('lite')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'lite', 'lite')}`}
                >
                  <Feather className="w-3 h-3" />
                  Lite
                </button>
                <button
                  onClick={() => setModelType('flash')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'flash', 'flash')}`}
                >
                  <Zap className="w-3 h-3" />
                  Flash
                </button>
                <button
                  onClick={() => setModelType('pro')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'pro', 'pro')}`}
                >
                  <BrainCircuit className="w-3 h-3" />
                  Pro
                </button>
                <button
                  onClick={() => setModelType('gpt5')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${getModelColorClass(modelType === 'gpt5', 'gpt5')}`}
                >
                  <Sparkles className="w-3 h-3" />
                  GPT-5.2
                </button>
             </div>
           </div>

          <form onSubmit={handleSubmit} className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-30 transition-opacity duration-300"></div>
            
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl transition-colors focus-within:border-indigo-500 flex flex-col">
              
              {/* Image Preview Area */}
              {selectedImage && (
                <div className="p-3 pb-0">
                  <div className="relative inline-block">
                    <img 
                      src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} 
                      alt="Preview" 
                      className="h-20 w-auto rounded-lg border border-slate-600"
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-md transition-colors"
                      title="Remove (Esc)"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center p-2">
                {/* File Input Trigger */}
                <input 
                  type="file" 
                  accept="image/*"
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleImageSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-xl transition-colors"
                  title="Upload Image"
                >
                  <ImageIcon className="w-6 h-6" />
                </button>

                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={selectedImage ? "Add context (optional)..." : "Enter a math problem..."}
                  className="w-full bg-transparent border-none text-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none font-mono"
                  autoFocus={!selectedImage}
                />
                <button
                  type="submit"
                  disabled={(!input.trim() && !selectedImage) || isLoading}
                  className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg shadow-indigo-900/20"
                  title="Submit (Enter)"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </form>
          
          <div className="mt-2 text-center">
            <p className="text-xs text-slate-500">
               Using <span className={getModelColorText()}>
                  {getModelLabel()}
               </span> for {getModelDescription()}
            </p>
          </div>

        </div>

        {/* Error Display */}
        {currentResponse?.status === 'error' && (
          <div className="w-full bg-red-950/30 border border-red-500/30 rounded-xl p-6 mb-8 text-red-200 animate-slide-up flex items-start gap-4">
            <AlertCircle className="w-6 h-6 flex-shrink-0 text-red-400 mt-1" />
            <div>
              <h3 className="font-semibold text-lg mb-1">Could not solve</h3>
              <p className="text-red-300/80">{currentResponse.error_message || "Please check your input and try again."}</p>
            </div>
          </div>
        )}

        {/* Success Result Display */}
        {currentResponse?.status === 'success' && (
          <div className="w-full animate-slide-up space-y-6">
            
            {/* Main Result Card */}
            <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <Sigma className="w-32 h-32 text-indigo-500" />
              </div>

              {/* Header with Timing */}
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-slate-400 text-sm font-medium uppercase tracking-wider">Result</h2>
                {currentResponse.executionTime && (
                  <div className={`flex items-center gap-1 text-xs font-mono px-2 py-1 rounded-full border 
                    ${currentResponse.executionTime < 1000 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                    <Timer className="w-3 h-3" />
                    <span>{(currentResponse.executionTime / 1000).toFixed(2)}s</span>
                  </div>
                )}
              </div>
              
              {/* LaTeX Rendered Result */}
              <div className="text-3xl md:text-4xl text-white font-medium mb-6 overflow-x-auto pb-2">
                <MathRenderer expression={currentResponse.formatted_result} />
              </div>

              {/* Graph Renderer (if graph_data is present) */}
              {currentResponse.graph_data && (
                <div className="mb-6 animate-fade-in">
                  <Graph2D data={currentResponse.graph_data} className="mt-4" />
                </div>
              )}

              {/* Formula Used (if any) */}
              {currentResponse.formula_used && (
                <div className="mb-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
                   <div className="text-xs text-indigo-300 font-semibold uppercase tracking-wide mb-2">Formula</div>
                   <MathRenderer expression={currentResponse.formula_used} className="text-slate-300 text-lg" />
                </div>
              )}
            </div>

            {/* Steps Accordion */}
            {currentResponse.steps.length > 0 && (
              <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-2xl overflow-hidden shadow-lg">
                <div className="p-4 border-b border-slate-800 bg-slate-800/30 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-green-400"></div>
                   <h3 className="font-semibold text-slate-200">Step-by-Step Solution</h3>
                </div>
                <div className="p-6 space-y-6">
                  {currentResponse.steps.map((step, index) => (
                    <div key={index} className="flex gap-4 group">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-indigo-400 flex items-center justify-center font-mono text-sm font-bold group-hover:border-indigo-500/50 transition-colors">
                        {index + 1}
                      </div>
                      <div className="flex-grow pt-1 text-slate-300 leading-relaxed">
                        {step.includes('\\') || step.includes('=') ? (
                           <MathRenderer expression={step} className="text-lg" />
                        ) : (
                          <span>{step}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div ref={bottomRef} className="h-4" />
          </div>
        )}

        {/* Suggestions when empty */}
        {!currentResponse && !isLoading && (
          <ExamplePrompts onSelect={(val) => {
            setInput(val);
            // Optional: Auto submit on select
          }} />
        )}

      </main>

      {/* History Slide-over */}
      {showHistory && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity"
            onClick={() => setShowHistory(false)}
          />
          <div className="fixed top-0 right-0 h-full w-full max-w-sm bg-slate-900 border-l border-slate-800 z-50 shadow-2xl transform transition-transform duration-300 ease-out overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" /> Calculation History
              </h2>
              <button 
                onClick={handleClearHistory}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                title="Clear History"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {history.length === 0 ? (
                <div className="text-center text-slate-500 py-10">
                  <p>No history yet.</p>
                </div>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadFromHistory(item)}
                    className="w-full text-left p-4 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500/50 transition-all group"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-xs text-slate-500 font-mono">
                        {new Date(item.timestamp).toLocaleTimeString()}
                      </div>
                      {item.response.executionTime && (
                         <div className="text-[10px] text-emerald-500/80 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/10">
                           {(item.response.executionTime/1000).toFixed(2)}s
                         </div>
                      )}
                    </div>
                    <div className="text-white font-medium mb-2 truncate font-mono">
                      {item.query}
                    </div>
                    <div className="text-indigo-300 text-sm truncate">
                      = <MathRenderer expression={item.response.formatted_result} />
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
      
      {/* Footer */}
      <footer className="fixed bottom-4 left-4 right-4 z-40 flex justify-between items-end pointer-events-none">
        <div className="text-[10px] text-slate-700 font-mono pointer-events-auto opacity-60">
          Powered by UK
        </div>
        <button 
          onClick={() => setShowAdmin(true)}
          className="pointer-events-auto p-1.5 rounded-full bg-slate-900/50 text-slate-700 hover:text-slate-400 hover:bg-slate-800 transition-colors"
          title="Admin Panel (Ctrl+Shift+A)"
        >
          <ShieldCheck className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};

export default App;