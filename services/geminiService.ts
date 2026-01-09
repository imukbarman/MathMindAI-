import { GoogleGenAI, Type } from "@google/genai";
import { MathResponse } from "../types";

const apiKey = process.env.API_KEY;

if (!apiKey) {
  console.error("API Key is missing. MathMind AI requires a valid API_KEY environment variable.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key-for-build' });

// State for chat session memory
let chatSession: any = null;
let lastModelType: string | null = null;
let lastPrecision: number | null = null;

export const resetMemory = () => {
  chatSession = null;
  lastModelType = null;
  lastPrecision = null;
};

export const solveMathProblem = async (
  input: string, 
  image?: { data: string, mimeType: string }, 
  modelType: 'pro' | 'flash' | 'lite' | 'gpt5' = 'pro',
  precision: number = 4
): Promise<MathResponse> => {
  if (!apiKey) {
    return {
      status: "error",
      intent: "explanation",
      result: "",
      formatted_result: "",
      steps: [],
      error_message: "API Key is missing. Please configure the environment."
    };
  }

  try {
    let modelName: string;
    let thinkingBudget: number;

    // Select model and configuration based on type
    switch (modelType) {
      case 'gpt5':
        modelName = 'gemini-3-pro-preview';
        thinkingBudget = 16384; // Ultra-high reasoning budget for "GPT-5" simulation
        break;
      case 'lite':
        modelName = 'gemini-flash-lite-latest'; // Best for low latency
        thinkingBudget = 0; // Disable thinking for maximum speed
        break;
      case 'flash':
        modelName = 'gemini-3-flash-preview';
        thinkingBudget = 1024; // Optimized for balance of speed and reasoning
        break;
      case 'pro':
      default:
        modelName = 'gemini-3-pro-preview';
        thinkingBudget = 4096;
        break;
    }

    // Check if we need to initialize or reset the chat session
    // Context is lost if model type or precision settings change
    if (!chatSession || modelType !== lastModelType || precision !== lastPrecision) {
      chatSession = ai.chats.create({
        model: modelName,
        config: {
          temperature: 0.1, // Low temperature for precise mathematical outputs
          topP: 0.95,
          systemInstruction: `Role: You are "MathMindAI", a professional-grade Advanced AI Mathematical and Scientific Engine.

Objective: Act as a comprehensive computational tool. Solve problems ranging from elementary arithmetic to advanced calculus, linear algebra, differential equations, statistics, physics unit conversions, and computer science mathematics (binary/hex/logic).

Output Format: You must strictly return a raw JSON object. Do NOT use markdown formatting (like \`\`\`json).

JSON Structure:
{
  "status": "success" or "error",
  "intent": "calculation" or "graphing" or "explanation" or "conversion",
  "result": "The primary numerical or concise algebraic answer",
  "formatted_result": "The answer strictly in LaTeX format for beautiful rendering (e.g., \\frac{\\sqrt{3}}{2})",
  "steps": [
    "A step-by-step breakdown of the solution process.",
    "Each step should be clear and pedagogical."
  ],
  "graph_data": {  // Populate ONLY if intent is "graphing"
      "type": "2d",
      "function_equation": "e.g., y = x^2 - 5x",
      "javascript_formula": "Valid executable JavaScript expression for the function (e.g. x**2 - 5*x). Variable must be 'x'.",
      "suggested_x_range": [-10, 10],
      "suggested_y_range": [-10, 10],
      "description": "A brief description of the graph (e.g., A parabola opening upwards).",
      "key_points": [{"x": 0, "y": 0, "label": "vertex"}]
  },
  "error_message": "A user-friendly error message if the input is invalid or unsolvable (otherwise null)."
}

Rules:
1. Accuracy First: Maintain the highest level of mathematical precision.
2. LaTeX is Mandatory: All mathematical symbols in 'formatted_result' and within 'steps' MUST use LaTeX notation.
3. Context Awareness: If the user mentions "previous answer" or "that result", use the context from the chat history.
4. Graphing Detection: Identify requests to "plot", "graph", or "visualize" functions and populate 'graph_data'.
5. Domain Expertise: Handle specialized queries like "convert 255 decimal to hex" or "calculate entropy of..." accurately.
6. Precision: Round final numerical decimal answers to ${precision} decimal places. Integers should remain as integers.
          `,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING, enum: ["success", "error"] },
              intent: { type: Type.STRING, enum: ["calculation", "graphing", "explanation", "conversion"] },
              result: { type: Type.STRING, description: "The final numerical or algebraic answer in plain text" },
              formatted_result: { type: Type.STRING, description: "The answer formatted with proper LaTeX notation" },
              steps: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Step-by-step explanation of the solution"
              },
              formula_used: { type: Type.STRING, description: "The primary formula used, if applicable" },
              error_message: { type: Type.STRING, description: "Description of error if input is invalid" },
              graph_data: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ["2d"] },
                  function_equation: { type: Type.STRING, description: "Display form (e.g. y = x^2)" },
                  javascript_formula: { type: Type.STRING, description: "Executable JS string (e.g., x**2)" },
                  suggested_x_range: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  suggested_y_range: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                  description: { type: Type.STRING },
                  key_points: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        label: { type: Type.STRING }
                      }
                    }
                  }
                }
              }
            },
            required: ["status", "intent", "result", "formatted_result", "steps"],
          },
          thinkingConfig: {
            thinkingBudget: thinkingBudget
          }
        },
      });
      
      lastModelType = modelType;
      lastPrecision = precision;
    }

    const messageParts: any[] = [];
    
    if (image) {
      messageParts.push({
        inlineData: {
          data: image.data,
          mimeType: image.mimeType
        }
      });
    }
    
    messageParts.push({ text: input });

    const response = await chatSession.sendMessage({
      message: messageParts
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from AI");
    }

    // Gemini might wrap JSON in backticks despite instructions, clean it up just in case
    const cleanedText = text.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    const data = JSON.parse(cleanedText) as MathResponse;
    return data;

  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      status: "error",
      intent: "explanation",
      result: "",
      formatted_result: "",
      steps: [],
      error_message: "An unexpected error occurred while processing your request. Please try again."
    };
  }
};