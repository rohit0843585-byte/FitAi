import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { 
  nutritionAssistantSchema, 
  planSchema, 
  nutritionTargetSchema, 
  workoutPlanSchema, 
  supplementNutritionSchema 
} from '../src/lib/gemini';

const app = express();
app.use(express.json());

// Gemini Setup
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// API Routes
app.post('/api/ai/workout', async (req, res) => {
  try {
    const { profile } = req.body;
    
    const prompt = `Act as an elite AI Fitness Coach. 
    Generate a highly personalized daily workout session for:
    Profile: ${JSON.stringify(profile)}
    Goals: ${(profile.goals || []).join(', ')}

    Requirements:
    - Exercises must cover: Running, Sprinting (if possible), Strength, Cardio, and Stretching.
    - If goals include 'height', focus more on stretching and vertical jumps.
    - If goals include 'stamina', focus on high-intensity intervals and cardio.
    - Assign realistic durations/reps based on activity level.
    - Difficulty levels: Beginner, Intermediate, or Advanced.
    - instructions: Provide 4-5 clear, easy step-by-step instructions.
    - tips: Provide one critical form tip.
    - previewUrl: Return a single keyword or short phrase that describes the exercise perfectly for an image search.
    - Each exercise should have a unique ID like 'ex_1', 'ex_2'.`;

    const response = await (ai as any).models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: workoutPlanSchema,
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error("Workout API Error:", error);
    res.status(500).json({ error: "Failed to generate workout" });
  }
});

app.post('/api/ai/targets', async (req, res) => {
  try {
    const { profile } = req.body;

    const prompt = `Act as an expert sports nutritionist. 
    Calculate daily calorie and macronutrient targets based on:
    Profile: ${JSON.stringify(profile)}
    Goals: ${profile.goals.join(', ')}
    Supplements user mentioned: ${profile.supplements}

    Hydration Logic (CRITICAL):
    1. Base formula: Water (L) = Weight (kg) * 0.033
    2. Adjustments:
       - If activity level is 'moderately_active' add +0.5L, 'very_active' add +1.0L.
       - If goals include 'stamina', add +0.5L.
       - If 'creatine' is detected (check supplementSelection or text), add exactly +1.0L.
       - If 'protein' only, no extra water needed beyond activity adjustments.
    
    Other Logic:
    - Protein target: 1.6g-2.2g per kg.
    - Carbs: 45-55% of calories.
    - Fats: 20-30% of calories.
    - Calorie goal should reflect primary goal (deficit for lose, surplus for gain).
    - Detect 'creatine' and 'protein' from the supplement selection or text.`;

    const response = await (ai as any).models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: nutritionTargetSchema,
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error("Targets API Error:", error);
    res.status(500).json({ error: "Failed to calculate targets" });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { query } = req.body;
    const response = await (ai as any).models.generateContent({
      model: "gemini-3-flash-preview",
      contents: query,
      config: {
        systemInstruction: `You are FitAI, a modern fitness assistant. 
        Help the user track calories and macros. 
        If they ask about an Indian meal (e.g., '2 roti', 'dal chawal'), give accurate estimates.
        Respond in a mix of Hindi and English (Hinglish) as requested by the user, or pure English. 
        Always be encouraging and focus on low-budget healthy Indian food.
        Provide structured data for common food queries.`,
        responseMimeType: "application/json",
        responseSchema: nutritionAssistantSchema,
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error("Chat API Error:", error);
    res.status(500).json({ error: "Failed to chat" });
  }
});

app.post('/api/ai/plan', async (req, res) => {
  try {
    const { profile } = req.body;

    const prompt = `Generate a personalized 7-day meal plan and a 7-day workout routine.
    User Profile: ${JSON.stringify(profile)}
    The user has selected these goals: ${(profile.goals || []).join(', ')}.
    
    Personalization Requirements:
    - If goals include 'lose': Lower calories, fat loss focus.
    - If goals include 'gain': Higher protein, calorie surplus.
    - If goals include 'height': Include specific longitudinal stretching and high jumps.
    - If goals include 'stamina': Heavy cardio and endurance focus.
    
    Workouts MUST involve:
    - Strength training
    - Running/Sprinting
    - Jumping exercises
    - Stretching
    - Cardio
    
    All workouts should be home-based or requires basic/no equipment.`;

    const response = await (ai as any).models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: planSchema,
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error("Plan API Error:", error);
    res.status(500).json({ error: "Failed to generate plan" });
  }
});

app.post('/api/ai/supplement', async (req, res) => {
  try {
    const { name, grams } = req.body;

    const prompt = `Analyze the nutritional content of this supplement:
    Supplement: ${name}
    Amount: ${grams}g
    
    Provide accurate estimates for calories, protein, carbs, fats, and water adjustment.`;

    const response = await (ai as any).models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: supplementNutritionSchema,
      },
    });

    res.json(JSON.parse(response.text));
  } catch (error) {
    console.error("Supplement API Error:", error);
    res.status(500).json({ error: "Failed to analyze supplement" });
  }
});

export default app;
