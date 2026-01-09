import React from 'react';

interface ExamplePromptsProps {
  onSelect: (prompt: string) => void;
}

const prompts = [
  "Solve x^2 + 5x + 6 = 0",
  "Graph y = x^2 - 4x + 3",
  "Derive f(x) = x^3 * ln(x)",
  "What is the speed of light?",
  "Simplify (3 + 2i) * (1 - 4i)",
  "Matrix multiplication of [[1,2],[3,4]] and [[0,1],[1,0]]"
];

const ExamplePrompts: React.FC<ExamplePromptsProps> = ({ onSelect }) => {
  return (
    <div className="mt-8 w-full max-w-2xl">
      <p className="text-slate-400 text-sm mb-3 text-center uppercase tracking-wider font-semibold">Try asking...</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {prompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => onSelect(prompt)}
            className="text-left px-4 py-3 bg-slate-800/50 hover:bg-slate-700/80 border border-slate-700/50 rounded-lg text-slate-300 text-sm transition-all duration-200 hover:shadow-md hover:border-indigo-500/30 group"
          >
            <span className="group-hover:text-indigo-400 transition-colors">➜ </span>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ExamplePrompts;