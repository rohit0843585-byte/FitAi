import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export const nutritionAssistantSchema = {
  type: Type.OBJECT,
  properties: {
    calories: { type: Type.NUMBER, description: "Estimated calories" },
    protein: { type: Type.NUMBER, description: "Protein in grams" },
    carbs: { type: Type.NUMBER, description: "Carbs in grams" },
    fat: { type: Type.NUMBER, description: "Fat in grams" },
    response: { type: Type.STRING, description: "A friendly response in Hinglish/English with tips" },
    mealName: { type: Type.STRING, description: "Identified meal name" }
  },
  required: ["calories", "protein", "carbs", "fat", "response", "mealName"]
};

export const planSchema = {
  type: Type.OBJECT,
  properties: {
    mealPlan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING },
          breakfast: { type: Type.STRING },
          lunch: { type: Type.STRING },
          dinner: { type: Type.STRING },
          macros: {
            type: Type.OBJECT,
            properties: {
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER }
            },
            required: ["calories", "protein", "carbs", "fat"]
          }
        },
        required: ["day", "breakfast", "lunch", "dinner", "macros"]
      }
    },
    workoutRoutine: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.STRING },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                durationReps: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["running", "sprinting", "jumping", "strength", "stretching", "cardio"] },
                intensity: { type: Type.STRING }
              },
              required: ["name", "description", "durationReps", "type"]
            }
          }
        },
        required: ["day", "exercises"]
      }
    }
  },
  required: ["mealPlan", "workoutRoutine"]
};

export const nutritionTargetSchema = {
  type: Type.OBJECT,
  properties: {
    calories: { type: Type.NUMBER },
    protein: { type: Type.NUMBER },
    carbs: { type: Type.NUMBER },
    fat: { type: Type.NUMBER },
    water: { type: Type.NUMBER, description: "Hydration target in liters" },
    detectedSupplements: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING, enum: ["creatine", "protein", "multivitamin", "viva", "others"] } 
    }
  },
  required: ["calories", "protein", "carbs", "fat", "water", "detectedSupplements"]
};

export const workoutPlanSchema = {
  type: Type.OBJECT,
  properties: {
    exercises: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          durationReps: { type: Type.STRING },
          difficulty: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] },
          type: { type: Type.STRING },
          previewUrl: { type: Type.STRING, description: "Descriptive unsplash keyword for the exercise image" },
          instructions: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Step-by-step performance guide"
          },
          tips: { type: Type.STRING, description: "Pro tip for form or efficiency" }
        },
        required: ["id", "name", "description", "durationReps", "difficulty", "type", "instructions", "tips"]
      }
    }
  },
  required: ["exercises"]
};

export async function generateDailyWorkout(profile: any) {
  try {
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
    - tips: Provide one critical form tip (e.g., 'Keep your back flat', 'Breathe out on the way up').
    - previewUrl: Return a single keyword or short phrase that describes the exercise perfectly for an image search (e.g. 'pushups', 'squats', 'plank').
    - Each exercise should have a unique ID like 'ex_1', 'ex_2'.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: workoutPlanSchema,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Workout Gen Error:", error);
    return null;
  }
}

export async function calculateNutritionTargets(profile: any) {
  try {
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

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: nutritionTargetSchema,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Target Calc Error:", error);
    return null;
  }
}

export async function askNutritionAssistant(query: string) {
  try {
    const response = await ai.models.generateContent({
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

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Error:", error);
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      response: "Sorry, I am having trouble calculating that right now. Please try again later.",
      mealName: "Unknown"
    };
  }
}

export async function generateFitnessPlan(userProfile: any) {
  try {
    const prompt = `Generate a personalized 7-day meal plan and a 7-day workout routine.
    User Profile: ${JSON.stringify(userProfile)}
    The user has selected these goals: ${(userProfile.goals || []).join(', ')}.
    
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

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: planSchema,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Plan Gen Error:", error);
    return null;
  }
}

export const supplementNutritionSchema = {
  type: Type.OBJECT,
  properties: {
    calories: { type: Type.NUMBER },
    protein: { type: Type.NUMBER },
    carbs: { type: Type.NUMBER },
    fat: { type: Type.NUMBER },
    waterAdjustment: { type: Type.NUMBER, description: "Additional water needed in ml (e.g., for creatine)" }
  },
  required: ["calories", "protein", "carbs", "fat", "waterAdjustment"]
};

export async function analyzeSupplementNutrition(name: string, grams: number) {
  try {
    const prompt = `Analyze the nutritional content of this supplement:
    Supplement: ${name}
    Amount: ${grams}g
    
    Provide accurate estimates for:
    - Calories
    - Protein (g)
    - Carbs (g)
    - Fats (g)
    - Water Adjustment (ml): Additional water recommended due to this supplement (e.g., creatine usually needs 300-500ml extra).
    
    Return 0 for macros if the supplement doesn't have them (like creatine or multivitamins).`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: supplementNutritionSchema,
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Supplement AI Error:", error);
    return { calories: 0, protein: 0, carbs: 0, fat: 0, waterAdjustment: 0 };
  }
}
