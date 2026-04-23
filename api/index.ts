import express from 'express';
import { HfInference } from '@huggingface/inference';

const app = express();
app.use(express.json());

const hf = new HfInference(process.env.HF_API_KEY || '');

// Performance: Simple in-memory cache
const aiCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// Support for standard models
const PRIMARY_MODEL = "meta-llama/Meta-Llama-3-8B-Instruct";
const FALLBACK_MODEL = "mistralai/Mistral-7B-Instruct-v0.3";

/**
 * Robust JSON extraction from AI response
 */
function extractJSON(text: string) {
  console.log("Raw AI Response:", text); // Debug log
  try {
    const cleaned = text.trim();
    // Remove potential markdown blocks
    const jsonStr = cleaned.replace(/^```json/, '').replace(/```$/, '').trim();
    return JSON.parse(jsonStr);
  } catch (e) {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        console.log("Extracted JSON from block:", parsed);
        return parsed;
      } catch (innerE) {
        console.error("Failed to parse matched JSON block:", innerE);
      }
    }
    throw new Error("Could not extract valid JSON from AI response.");
  }
}

async function callHFAI(prompt: string, systemInstruction: string = "You are a helpful assistant.", retryCount: number = 2) {
  const cacheKey = `${systemInstruction}:${prompt}`;
  const cached = aiCache.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
    console.log("Serving from cache...");
    return cached.data;
  }

  const apiKey = process.env.HF_API_KEY;
  if (!apiKey) {
    throw new Error("HF_API_KEY is not configured.");
  }

  const model = retryCount < 2 ? FALLBACK_MODEL : PRIMARY_MODEL;

  try {
    const response = await hf.chatCompletion({
      model: model,
      messages: [
        { 
          role: "system", 
          content: `${systemInstruction} 
          CRITICAL: Return ONLY a valid JSON object. 
          No conversation, no markdown, no explanation, no extra text. 
          The response must start with '{' and end with '}'.` 
        },
        { role: "user", content: prompt }
      ],
      max_tokens: 1000,
      temperature: 0.1,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("Empty response from Hugging Face AI");
    
    const result = extractJSON(content);
    console.log("Extracted JSON:", result); // Debug log for parsed data
    
    // Save to cache
    aiCache.set(cacheKey, { data: result, timestamp: Date.now() });
    
    return result;
  } catch (error: any) {
    console.error(`HF AI Error (Model: ${model}, Retry: ${2 - retryCount}):`, error?.message || error);
    
    if (retryCount > 0) {
        console.log(`Retrying... (${retryCount} left)`);
        return callHFAI(prompt, systemInstruction, retryCount - 1);
    }
    
    throw error;
  }
}

/**
 * Fallback Manual Calculations
 */
function calculateFallbackTargets(profile: any) {
  const weight = profile.weight || 70;
  const height = profile.height || 170;
  const age = profile.age || 25;
  const gender = profile.gender || 'male';
  
  // Revised Harris-Benedict Formula
  let bmr = 0;
  if (gender === 'male') {
    bmr = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
  } else {
    bmr = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
  }

  // Activity Multiplier
  const activityLevels: any = {
    'Sedentary': 1.2,
    'Light': 1.375,
    'Moderate': 1.55,
    'Active': 1.725,
    'Very Active': 1.9
  };
  const multiplier = activityLevels[profile.activityLevel || profile.activity] || 1.2;
  let calories = Math.round(bmr * multiplier);

  // Goal Adjustment
  if (profile.goal === 'Lose Weight') calories -= 500;
  if (profile.goal === 'Gain Muscle') calories += 400;

  // Water Calculation: Base weight * 0.033
  let water = weight * 0.033;
  if (profile.activityLevel === 'Active' || profile.activityLevel === 'Very Active') water += 0.5;
  if (profile.goal === 'Stamina') water += 0.3;
  
  // Check for creatine in detected supplements or if mentioned
  const hasCreatine = (profile.detectedSupplements || []).some((s: string) => s.toLowerCase().includes('creatine'));
  if (hasCreatine) water += 1.0;

  return {
    calories,
    protein: Math.round(weight * 2.0), // Fixed protein target for muscle retention
    carbs: Math.round((calories * 0.45) / 4),
    fats: Math.round((calories * 0.25) / 9),
    water_liters: Number(water.toFixed(1)),
    vitamin_d: 0.015, // 15mcg (0.015mg) as general target
    calcium: 1000, // 1000mg
    zinc: 11, // 11mg
    detectedSupplements: []
  };
}

// API Routes
app.post('/api/ai/workout', async (req, res) => {
  try {
    const { profile } = req.body;
    const system = "You are an elite AI Fitness Coach. Return ONLY valid JSON.";
    const prompt = `Generate a personalized daily workout session for:
    Profile: ${JSON.stringify(profile)}
    Return ONLY JSON:
    {
      "exercises": [
        {
          "id": string,
          "name": string,
          "description": string,
          "durationReps": string,
          "difficulty": "Beginner" | "Intermediate" | "Advanced",
          "type": string,
          "previewUrl": string,
          "instructions": string[],
          "tips": string
        }
      ]
    }`;

    const data = await callHFAI(prompt, system);
    res.json(data);
  } catch (error: any) {
    console.error("Workout Fallback Triggered");
    res.json({
      exercises: [
        { id: "f1", name: "Pushups", description: "Standard pushups", durationReps: "3 sets of 12", difficulty: "Beginner", type: "Strength", previewUrl: "pushups", instructions: ["Hands shoulder width", "Lower body", "Push back up"], tips: "Keep core tight" },
        { id: "f2", name: "Squats", description: "Bodyweight squats", durationReps: "3 sets of 15", difficulty: "Beginner", type: "Strength", previewUrl: "squats", instructions: ["Feet shoulder width", "Lower hips", "Stand back up"], tips: "Chest up" }
      ]
    });
  }
});

app.post('/api/ai/targets', async (req, res) => {
  const { profile } = req.body;
  try {
    const system = "You are an expert sports nutritionist. Return ONLY valid JSON.";
    const prompt = `Calculate total daily nutrition targets for:
    Age: ${profile.age}, Weight: ${profile.weight}kg, Height: ${profile.height}cm, Activity: ${profile.activityLevel}, Goal: ${profile.goal}
    
    Water Rule: Base = weight * 0.033. +0.5L if Active. +1.0L if using Creatine.
    
    Return ONLY JSON:
    {
      "calories": number,
      "protein": number,
      "carbs": number,
      "fats": number,
      "water_liters": number,
      "vitamin_d": number,
      "calcium": number,
      "zinc": number,
      "detectedSupplements": string[]
    }
    No explanation.`;

    const data = await callHFAI(prompt, system);
    res.json(data);
  } catch (error: any) {
    console.error("Nutrition Targets Fallback Triggered");
    res.json(calculateFallbackTargets(profile));
  }
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { query } = req.body;
    const system = "You are FitAI assistant. Respond in Hinglish/English. Return ONLY valid JSON.";
    const prompt = `Calculate total nutrition for: "${query}"
    
    Return ONLY JSON:
    {
      "calories": number,
      "protein": number,
      "carbs": number,
      "fats": number,
      "vitamin_d": number,
      "calcium": number,
      "zinc": number,
      "response": "Conversational advice",
      "mealName": "Name of food identified"
    }
    No extra text.`;

    const data = await callHFAI(prompt, system);
    res.json(data);
  } catch (error: any) {
    res.json({
      calories: 0, protein: 0, carbs: 0, fats: 0,
      response: "Unable to connect to AI. Please try logging a specific food like '2 boiled eggs'.",
      mealName: "Error"
    });
  }
});

app.post('/api/ai/plan', async (req, res) => {
  try {
    const { profile } = req.body;
    const system = "You are a professional fitness planner. Return a JSON object for a 7-day plan.";
    const prompt = `Generate a 7-day meal and workout plan for: ${JSON.stringify(profile)}
    
    Return exactly this JSON structure:
    {
      "mealPlan": [
        { "day": "Monday", "breakfast": "Text", "lunch": "Text", "dinner": "Text", "macros": { "calories": 2000, "protein": 150, "carbs": 200, "fat": 60 } }
      ],
      "workoutRoutine": [
        { "day": "Monday", "exercises": [ { "name": "Ex", "description": "Desc", "durationReps": "10", "type": "Strength", "intensity": "High" } ] }
      ]
    }`;

    const data = await callHFAI(prompt, system);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "AI Connection Error" });
  }
});

app.post('/api/ai/supplement', async (req, res) => {
  try {
    const { name, grams } = req.body;
    const system = "You are a supplement nutrition expert. Return a JSON object.";
    const prompt = `Analyze supplement: ${name}, ${grams}g
    
    Return exactly this JSON structure:
    {
      "calories": 20,
      "protein": 5,
      "carbs": 0,
      "fat": 0,
      "vitamin_d": 0,
      "calcium": 0,
      "zinc": 0,
      "waterAdjustment": 500
    }`;

    const data = await callHFAI(prompt, system);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "AI Connection Error" });
  }
});

export default app;
