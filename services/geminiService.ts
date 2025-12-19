
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import type { AnalysisResult, PdfExportOptions } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * A helper function to retry an API call with exponential backoff.
 * @param apiCall The function that makes the API call.
 * @param maxRetries The maximum number of retries.
 * @param initialDelay The initial delay in ms.
 * @returns The result of the API call.
 */
async function withRetry<T>(
  apiCall: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 2000
): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await apiCall();
    } catch (error: any) {
      lastError = error;
      const isRetryable = error?.error?.code >= 500 && error?.error?.code < 600;
      
      if (isRetryable) {
        if (attempt < maxRetries - 1) { // Don't wait after the last attempt
          const delay = initialDelay * Math.pow(2, attempt);
          console.warn(
            `Attempt ${attempt + 1}/${maxRetries} failed with status ${error.error.code}: "${error.error.message}". Retrying in ${delay}ms...`
          );
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } else {
        // Not a retryable error, fail immediately.
        throw error;
      }
    }
  }
  // All retries failed.
  console.error(`API call failed after ${maxRetries} attempts.`);
  throw lastError;
}


const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "Concise 2-3 sentence data summary.",
    },
    kpis: {
        type: Type.ARRAY,
        description: "Array of 2-4 key performance indicators (KPIs).",
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Title of the KPI, e.g., 'Total Revenue'." },
            value: { type: Type.STRING, description: "Value of the KPI, formatted as a string. For financial metrics, infer currency from context and include the symbol (e.g., '$1.2M', '€50,000'). For percentages, include '%'." },
            insight: { type: Type.STRING, nullable: true, description: "A brief, optional insight about the KPI." },
            trend: { type: Type.STRING, nullable: true, enum: ['up', 'down', 'neutral'], description: "Optional trend indicator." },
            icon: {
                type: Type.STRING,
                description: "An icon name representing the KPI's category. Use 'increment' for positive changes/additions and 'decrement' for reductions. Choose the most appropriate from the list.",
                enum: ['currency', 'users', 'growth', 'percent', 'count', 'generic', 'ratio', 'time', 'increment', 'decrement']
            },
            logo: {
                type: Type.STRING,
                nullable: true,
                description: "If the KPI is for a specific, well-known brand or service (e.g., Nintendo, Starbucks, YouTube), provide a lowercase, one-word identifier (e.g., 'nintendo', 'starbucks', 'youtube'). Otherwise, null."
            },
          },
          required: ['title', 'value', 'icon']
        }
    },
    keyInsights: {
      type: Type.OBJECT,
      description: "Categorized list of 2-4 key, actionable insights into positive and negative findings.",
      properties: {
        positive: {
          type: Type.ARRAY,
          description: "List of positive or successful findings.",
          items: { type: Type.STRING }
        },
        negative: {
          type: Type.ARRAY,
          description: "List of negative findings or areas for improvement.",
          items: { type: Type.STRING }
        }
      },
      required: ["positive", "negative"]
    },
    dateColumnInfo: {
      type: Type.OBJECT,
      nullable: true,
      description: "Identifies the primary date column. Return null if no clear date column is found or if date analysis is disabled. Standardize dates to YYYY-MM-DD.",
      properties: {
        columnName: {
          type: Type.STRING,
          description: "The name of the identified date column."
        },
        minDate: {
          type: Type.STRING,
          description: "The earliest date found in the data, formatted as YYYY-MM-DD."
        },
        maxDate: {
          type: Type.STRING,
          description: "The latest date found in the data, formatted as YYYY-MM-DD."
        }
      },
      required: ["columnName", "minDate", "maxDate"],
    },
    visualizations: {
      type: Type.ARRAY,
      description: "Array of diverse chart objects.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "Descriptive chart title.",
          },
          type: {
            type: Type.STRING,
            enum: ['BAR_CHART', 'LINE_CHART', 'PIE_CHART', 'AREA_CHART', 'SCATTER_CHART', 'RADAR_CHART', 'TREEMAP', 'GROUPED_BAR_CHART', 'STACKED_BAR_CHART', 'GAUGE_CHART'],
            description: "Chart type.",
          },
          description: {
            type: Type.STRING,
            description: "Brief 1-sentence chart explanation.",
          },
          xKey: {
            type: Type.STRING,
            nullable: true,
            description: "The key from the data objects to use for the X-axis. Should be null for Gauge charts."
          },
          yKeys: {
            type: Type.ARRAY,
            nullable: true,
            description: "An array of keys from the data objects to use for the Y-axis. Should be null for Gauge charts.",
            items: { type: Type.STRING }
          },
          data: {
            type: Type.ARRAY,
            description: "Array of JSON-stringified data objects for the chart. Each string in the array should be a valid JSON object representing a data point.",
            items: {
              type: Type.STRING
            }
          },
        },
        required: ["title", "type", "description", "data"],
      },
    },
  },
  required: ["summary", "keyInsights", "visualizations", "dateColumnInfo", "kpis"],
};


export const analyzeCsvData = async (
  csvData: string, 
  analyzeForDates: boolean,
  dateRange?: { from: string; to: string },
  numVisualizations: number = 4,
  visualizationDemand?: string,
  preferredCharts?: string,
): Promise<AnalysisResult> => {
  const model = "gemini-2.5-flash";

  const dateAnalysisInstruction = analyzeForDates 
    ? `- Identify the primary date/time column if one exists. Find the minimum and maximum dates and return them in YYYY-MM-DD format. If no date column is found, return null for 'dateColumnInfo'.`
    : `- Do not analyze for date columns; return null for 'dateColumnInfo'.`;

  const summaryInstruction = dateRange
    ? `- Summarize in 2-3 sentences, explicitly mentioning the data covers the period from ${dateRange.from} to ${dateRange.to}.`
    : `- Summarize in 2-3 sentences.`;
  
  const visualizationInstruction = visualizationDemand
    ? `- Create ${numVisualizations} visualizations. Strictly prioritize the user's specific request: "${visualizationDemand}". If the request is vague or asks for fewer charts than the requested number, use your best judgment to create other relevant charts to meet the total number.`
    : `- Create ${numVisualizations} diverse visualizations.`;
  
  const preferenceInstruction = preferredCharts
    ? `- The user has expressed a preference for the following chart types: ${preferredCharts}. Prioritize generating these types if they are suitable for the data.`
    : '';

  const prompt = `
    Analyze this CSV data sample. Generate a JSON output conforming strictly to the provided schema.
    - Generate 2-4 insightful Key Performance Indicators (KPIs). For each KPI:
      - Determine an appropriate 'icon' from this list: ['currency', 'users', 'growth', 'percent', 'count', 'generic', 'ratio', 'time', 'increment', 'decrement']. Use 'increment' for KPIs representing a positive change (e.g., 'New Subscribers') and 'decrement' for a reduction (e.g., 'Cancellations').
      - If the KPI title or context refers to a specific, recognizable company, brand, or service (e.g., 'Nintendo Sales', 'YouTube Views', 'Instagram Followers'), populate a 'logo' field with a single, lowercase, one-word identifier for that brand (e.g., 'nintendo', 'youtube', 'instagram'). If no specific brand is identified, this field should be null.
      - For financial values, infer the currency from the data (e.g., column names like 'NA_Sales' suggest USD '$', 'EU_Sales' suggests Euro '€') and include the symbol in the 'value' string.
      - For non-financial metrics (counts, percentages, ratios), do not add a currency symbol unless it's part of the unit (e.g., '%').
    ${dateAnalysisInstruction}
    ${summaryInstruction}
    - Provide key insights, categorized into 'positive' and 'negative' findings. Aim for 2-3 positive and 1-2 negative insights.
    ${visualizationInstruction}
    ${preferenceInstruction}
    
    IMPORTANT Data Structure Rules for Visualizations:
    - The 'data' field for each visualization MUST be an array of JSON-stringified objects. Each string must represent a single data point.
    - Example: "data": ["{\\"Month\\":\\"Jan\\",\\"Sales\\":100}", "{\\"Month\\":\\"Feb\\",\\"Sales\\":120}"]
    - The keys INSIDE the JSON strings (e.g., 'Month', 'Sales') must perfectly match the names provided in 'xKey' and 'yKeys'.
    - For GAUGE_CHART, the data array should contain one JSON-stringified object, e.g., ["{\\"value\\": 75, \\"maxValue\\": 100, \\"unit\\": \\"%\\"}"]
    - For PIE_CHART and TREEMAP: Use the 'xKey' for the label/name and the first element of 'yKeys' for the value inside the JSON strings.
    - For pie charts, group small slices into an "Other" category.

    CSV Data:
    ---
    ${csvData}
    ---
  `;

  try {
    const apiCall = () => ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    });

    const response: GenerateContentResponse = await withRetry(apiCall);
    
    const jsonText = response.text;
    
    if (!jsonText) {
      console.error("Gemini API response text is empty.", { response });
      const finishReason = response?.candidates?.[0]?.finishReason;
      let errorMessage = "The AI model returned an empty response.";

      switch(finishReason) {
        case 'SAFETY':
          errorMessage = "The analysis was blocked because the CSV data may violate the safety policy. Please try a different file.";
          break;
        case 'MAX_TOKENS':
          errorMessage = "The analysis could not be completed because the input file is too large. Please try a smaller file.";
          break;
        case 'RECITATION':
           errorMessage = "The analysis was blocked due to recitation policy. Please check your file for copyrighted material.";
           break;
        default:
          errorMessage = `The AI model failed to generate a response. (Reason: ${finishReason || 'Unknown'})`;
      }
      throw new Error(errorMessage);
    }
    
    const result = JSON.parse(jsonText.trim()) as any;
    
    // Post-process the stringified data in visualizations back into objects
    if (result.visualizations && Array.isArray(result.visualizations)) {
      result.visualizations.forEach((vis: any) => {
        try {
          if (Array.isArray(vis.data) && vis.data.length > 0 && typeof vis.data[0] === 'string') {
            vis.data = vis.data.map((itemStr: string) => JSON.parse(itemStr));
          }
        } catch (e) {
          console.error("Failed to parse stringified chart data from Gemini", e, vis.data);
          vis.data = []; // Clear data on parsing error to prevent crashing the chart component
        }
      });
    }

    if (!result.summary || !result.keyInsights || !result.visualizations || !result.keyInsights.positive || !result.keyInsights.negative || !result.kpis) {
        throw new Error("The AI model returned an unexpected data structure.");
    }
    
    return result as AnalysisResult;
  } catch (error: any) {
    console.error("Error calling Gemini API:", error);

    if (error?.error?.code >= 500 && error?.error?.code < 600) {
        throw new Error("The AI model is temporarily unavailable or encountered an internal error. Please try again in a few moments.");
    }

    if (error?.error?.code === 504 || (error instanceof Error && /timeout/i.test(error.message))) {
        throw new Error("The analysis took too long and timed out. This can happen with very large or complex datasets. Please try again with a smaller file.");
    }

    if (error instanceof SyntaxError) {
      throw new Error("The AI model returned an invalid response that could not be processed.");
    }
    
    if (error instanceof Error) {
        throw error;
    }
    
    throw new Error("The AI model failed to generate a valid analysis for the provided data.");
  }
};

export const analyzeVisualFile = async (
    file: { data: string; mimeType: string },
    numVisualizations: number = 4,
    visualizationDemand?: string,
    preferredCharts?: string,
  ): Promise<AnalysisResult> => {
    const model = "gemini-2.5-flash";
  
    const visualizationInstruction = visualizationDemand
      ? `- Create ${numVisualizations} visualizations. Strictly prioritize the user's specific request: "${visualizationDemand}". If the request is vague, use your best judgment to create other relevant charts to meet the total number.`
      : `- Create ${numVisualizations} diverse visualizations.`;
    
    const preferenceInstruction = preferredCharts
      ? `- The user prefers these chart types: ${preferredCharts}. Prioritize these if they are suitable.`
      : '';
    
    const fileTypeContext = file.mimeType.startsWith('image/')
      ? "The user has uploaded an image."
      : "The user has uploaded a document (PDF).";
  
    const prompt = `
      Analyze the provided file content. ${fileTypeContext} It may contain text, tables, charts, or other visual data.
      Your task is to act as an expert data analyst and generate a complete dashboard analysis based on the file's content.
      - If the file contains tabular data, extract it and perform analysis.
      - If it contains charts, interpret them and extract their underlying data.
      - If it's text-based, perform a qualitative analysis and extract key metrics.
  
      Generate a JSON output conforming strictly to the provided schema.
      - Generate 2-4 insightful Key Performance Indicators (KPIs). For each KPI:
        - Determine an appropriate 'icon' from this list: ['currency', 'users', 'growth', 'percent', 'count', 'generic', 'ratio', 'time', 'increment', 'decrement']. Use 'increment' for KPIs representing a positive change (e.g., 'New Subscribers') and 'decrement' for a reduction (e.g., 'Cancellations').
        - If the KPI title or context refers to a specific, recognizable company, brand, or service (e.g., 'Nintendo Sales', 'YouTube Views', 'Instagram Followers'), populate a 'logo' field with a single, lowercase, one-word identifier for that brand (e.g., 'nintendo', 'youtube', 'instagram'). If no specific brand is identified, this field should be null.
        - For financial values, infer the currency (e.g., $, €, £) from context and include the symbol in the 'value' string.
        - For non-financial metrics (counts, percentages), do not add a currency symbol.
      - Summarize the file's content in 2-3 sentences.
      - Provide key insights, categorized into 'positive' and 'negative' findings.
      ${visualizationInstruction}
      ${preferenceInstruction}
      - IMPORTANT: Date analysis is not required for this file type. Return null for 'dateColumnInfo'.
      
      IMPORTANT Data Structure Rules for Visualizations:
      - The 'data' field for each visualization MUST be an array of JSON-stringified objects. Each string must represent a single data point.
      - Example: "data": ["{\\"Month\\":\\"Jan\\",\\"Sales\\":100}", "{\\"Month\\":\\"Feb\\",\\"Sales\\":120}"]
      - The keys INSIDE the JSON strings (e.g., 'Month', 'Sales') must perfectly match the names provided in 'xKey' and 'yKeys'.
      - For GAUGE_CHART, the data array should contain one JSON-stringified object, e.g., ["{\\"value\\": 75, \\"maxValue\\": 100, \\"unit\\": \\"%\\"}"]
      - For PIE_CHART and TREEMAP: Use the 'xKey' for the label/name and the first element of 'yKeys' for the value inside the JSON strings.
    `;
  
    const contents = {
      parts: [
        { inlineData: { mimeType: file.mimeType, data: file.data } },
        { text: prompt },
      ],
    };
  
    try {
      const apiCall = () => ai.models.generateContent({
        model: model,
        contents: contents,
        config: {
          responseMimeType: "application/json",
          responseSchema: analysisSchema,
        },
      });
  
      const response: GenerateContentResponse = await withRetry(apiCall);
      
      const jsonText = response.text;
      
      if (!jsonText) {
        console.error("Gemini API response text is empty.", { response });
        const finishReason = response?.candidates?.[0]?.finishReason;
        let errorMessage = "The AI model returned an empty response.";
        if (finishReason === 'SAFETY') {
            errorMessage = "The analysis was blocked because the file may violate the safety policy.";
        }
        throw new Error(errorMessage);
      }
      
      const result = JSON.parse(jsonText.trim()) as any;
      
      if (result.visualizations && Array.isArray(result.visualizations)) {
        result.visualizations.forEach((vis: any) => {
          try {
            if (Array.isArray(vis.data) && vis.data.length > 0 && typeof vis.data[0] === 'string') {
              vis.data = vis.data.map((itemStr: string) => JSON.parse(itemStr));
            }
          } catch (e) {
            console.error("Failed to parse stringified chart data from Gemini", e, vis.data);
            vis.data = [];
          }
        });
      }
  
      if (!result.summary || !result.keyInsights || !result.visualizations || !result.kpis) {
          throw new Error("The AI model returned an unexpected data structure.");
      }
      
      return result as AnalysisResult;
    } catch (error: any) {
      console.error("Error calling Gemini API for visual file:", error);
      if (error?.error?.code >= 500 && error?.error?.code < 600) {
          throw new Error("The AI model is temporarily unavailable. Please try again in a few moments.");
      }
      if (error instanceof SyntaxError) {
        throw new Error("The AI model returned an invalid response that could not be processed.");
      }
      if (error instanceof Error) {
          throw error;
      }
      throw new Error("The AI model failed to generate a valid analysis for the provided file.");
    }
};

export interface PdfLayoutSuggestion {
    recommendedOrientation: PdfExportOptions['orientation'];
    recommendedLayout: PdfExportOptions['layout'];
    chartOrder: string[]; // array of chart titles
    commentary: string;
}
  
const pdfLayoutSchema = {
      type: Type.OBJECT,
      properties: {
        recommendedOrientation: {
          type: Type.STRING,
          enum: ['portrait', 'landscape'],
          description: "The best page orientation for the report."
        },
        recommendedLayout: {
          type: Type.STRING,
          enum: ['1-col', '2-col', '3-col', '2x2-grid', '3x2-grid', '2x3-grid'],
          description: "The best layout grid for subsequent pages."
        },
        chartOrder: {
          type: Type.ARRAY,
          description: "An array of the exact chart titles in the recommended order to tell a cohesive story.",
          items: { type: Type.STRING }
        },
        commentary: {
          type: Type.STRING,
          description: "A brief, 1-2 sentence explanation for the chosen layout and order, explaining the narrative flow."
        }
      },
      required: ["recommendedOrientation", "recommendedLayout", "chartOrder", "commentary"]
};

export const getPdfLayoutSuggestion = async (
    charts: { title: string; description: string }[]
): Promise<PdfLayoutSuggestion> => {
    const model = "gemini-2.5-flash";

    const chartList = charts.map(c => `- Title: "${c.title}" (Description: ${c.description})`).join('\n');

    const prompt = `
        You are an expert data analyst and report designer. Your task is to organize a set of data visualizations into a professional PDF report that tells a clear and compelling story.

        Analyze the following charts and their descriptions:
        ${chartList}

        Based on your analysis, provide a JSON output conforming to the provided schema with the following:
        1.  **recommendedOrientation**: Choose the best page orientation ('portrait' or 'landscape') to display these charts effectively.
        2.  **recommendedLayout**: Choose the most suitable layout for pages after the initial summary page. Consider the number of charts and the orientation.
        3.  **chartOrder**: Provide an array of the exact chart titles, ordered logically to create a narrative. Start with high-level summaries and move to more detailed views. Group related charts together.
        4.  **commentary**: Write a brief, insightful comment (1-2 sentences) explaining why you chose this arrangement and the story it tells.

        The goal is a professional, easy-to-understand report.
    `;

    try {
        const apiCall = () => ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: pdfLayoutSchema,
            },
        });
        
        const response: GenerateContentResponse = await withRetry(apiCall);

        const jsonText = response.text;
        if (!jsonText) {
        throw new Error("The AI model returned an empty response for the layout suggestion.");
        }
        
        return JSON.parse(jsonText.trim()) as PdfLayoutSuggestion;

    } catch (error: any) {
        console.error("Error calling Gemini API for PDF layout:", error);
        
        if (error?.error?.code >= 500 && error?.error?.code < 600) {
            throw new Error("The AI model is temporarily unavailable or encountered an internal error. Please try again.");
        }

        if (error instanceof SyntaxError) {
        throw new Error("The AI model returned an invalid response for the layout suggestion.");
        }
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("The AI model failed to generate a valid layout suggestion.");
    }
};