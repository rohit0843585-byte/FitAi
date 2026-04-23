/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extra_active';
export type Goal = 'lose' | 'maintain' | 'gain' | 'height' | 'stamina';

export type SupplementSelection = 'creatine' | 'protein' | 'both' | 'none';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  height: number; // in cm
  weight: number; // in kg
  activityLevel: ActivityLevel;
  goals: Goal[];
  dailyCalorieGoal: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTarget: number;
  vitaminDTarget: number;
  calciumTarget: number;
  zincTarget: number;
  supplements: string; // user text (legacy)
  detectedSupplements: string[]; // ['creatine', 'protein', etc]
  supplementSelection: SupplementSelection;
  onboarded: boolean;
  streak: number;
  lastActive: any; // ISO string or timestamp
  waterCupSize: number; // in ml, default 250
  supplementDosages?: Record<string, number>; // { creatine: 5, protein: 25 }
  aiPlan?: any;
  workoutPlan?: WorkoutPlan;
  planUpdatedAt?: any;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  durationReps: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  type: string;
  previewUrl?: string; // e.g. https://images.unsplash.com/photo-1517836357463-d25dfeac3438
  instructions?: string[]; // Step by step
  tips?: string; // Correct posture etc
}

export interface WorkoutPlan {
  id: string;
  exercises: Exercise[];
  createdAt: any;
}

export interface FoodEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  vitaminD: number;
  calcium: number;
  zinc: number;
  timestamp: any;
}

export interface WaterEntry {
  id: string;
  amount: number; // in ml
  timestamp: any;
}

export interface SupplementEntry {
  id: string;
  name: string; // e.g., 'creatine', 'whey protein'
  amount: number; // in grams
  timestamp: any;
}

export interface WeightEntry {
  id?: string;
  date: any;
  weight: number;
}
