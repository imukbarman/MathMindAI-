export interface GraphData {
  type: '2d';
  function_equation: string; // Used for display, e.g. "y = x^2"
  javascript_formula: string;  // Used for evaluation, e.g. "x**2"
  suggested_x_range: [number, number];
  suggested_y_range: [number, number];
  key_points: Array<{x: number, y: number, label: string}>;
  description?: string;
}

export interface MathResponse {
  status: 'success' | 'error';
  intent: 'calculation' | 'graphing' | 'explanation' | 'conversion';
  result: string;
  formatted_result: string;
  steps: string[];
  formula_used?: string;
  graph_data?: GraphData;
  error_message?: string;
  executionTime?: number;
}

export interface HistoryItem {
  id: string;
  query: string;
  response: MathResponse;
  timestamp: number;
  modelType: 'pro' | 'flash' | 'lite' | 'gpt5';
}