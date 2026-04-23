// Client-side helper to call the backend AI API
export async function generateDailyWorkout(profile: any) {
  try {
    const res = await fetch('/api/ai/workout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile })
    });
    return await res.json();
  } catch (error) {
    console.error("Workout Gen Error:", error);
    return null;
  }
}

export async function calculateNutritionTargets(profile: any) {
  try {
    const res = await fetch('/api/ai/targets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile })
    });
    return await res.json();
  } catch (error) {
    console.error("Target Calc Error:", error);
    return null;
  }
}

export async function askNutritionAssistant(query: string) {
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    return await res.json();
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

export async function generateFitnessPlan(profile: any) {
  try {
    const res = await fetch('/api/ai/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile })
    });
    return await res.json();
  } catch (error) {
    console.error("Plan Gen Error:", error);
    return null;
  }
}

export async function analyzeSupplementNutrition(name: string, grams: number) {
  try {
    const res = await fetch('/api/ai/supplement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, grams })
    });
    return await res.json();
  } catch (error) {
    console.error("Supplement AI Error:", error);
    return { calories: 0, protein: 0, carbs: 0, fat: 0, waterAdjustment: 0 };
  }
}

// Re-export schemas for server-side use
import { Type } from "@google/genai";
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
