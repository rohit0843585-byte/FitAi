/**
 * FitAI Central AI Functionality
 * Powered by Hugging Face Inference API via backend proxy
 */

export async function generateDailyWorkout(profile: any) {
  try {
    const res = await fetch('/api/ai/workout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile })
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "API Failure");
    }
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
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "API Failure");
    }
    const data = await res.json();
    return {
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fats || data.fat, // Map 'fats' from AI to app's 'fat'
      water: data.water_liters || data.water, // Map 'water_liters' to 'water'
      vitaminD: data.vitamin_d || data.vitaminD || 0,
      calcium: data.calcium || 0,
      zinc: data.zinc || 0
    };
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
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "API Failure");
    }
    const data = await res.json();
    return {
      ...data,
      fat: data.fats || data.fat, // Map 'fats' to 'fat'
      vitaminD: data.vitamin_d || data.vitaminD || 0,
      calcium: data.calcium || 0,
      zinc: data.zinc || 0
    };
  } catch (error: any) {
    console.error("AI Error:", error);
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      vitaminD: 0,
      calcium: 0,
      zinc: 0,
      response: error.message || "Unable to fetch AI data. Please try again later.",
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
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "API Failure");
    }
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
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "API Failure");
    }
    const data = await res.json();
    return {
      ...data,
      fat: data.fats || data.fat // Map 'fats' to 'fat'
    };
  } catch (error) {
    console.error("Supplement AI Error:", error);
    return { calories: 0, protein: 0, carbs: 0, fat: 0, waterAdjustment: 0 };
  }
}
