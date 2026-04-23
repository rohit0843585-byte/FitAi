/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ActivityLevel, Goal } from '../types';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  extra_active: 1.9,
};

export const GOAL_ADJUSTMENTS: Record<Goal, number> = {
  lose: -500,
  maintain: 0,
  gain: 500,
  height: 0,
  stamina: 0,
};

export const INDIAN_MEAL_SUGGESTIONS = [
  { name: 'Roti with Dal', calories: 350, description: 'Budget friendly and protein rich.', budget: 'Low', meal: 'Lunch/Dinner' },
  { name: 'Oats with Milk & Banana', calories: 400, description: 'Perfect low cost energy breakfast.', budget: 'Low', meal: 'Breakfast' },
  { name: 'Rice with Curd', calories: 300, description: 'Easy on the stomach and wallet.', budget: 'Low', meal: 'Lunch' },
  { name: 'Boiled Eggs (2)', calories: 155, description: 'Cheapest source of high quality protein.', budget: 'Low', meal: 'Snack' },
  { name: 'Poha with Peanuts', calories: 250, description: 'Light yet filling Indian breakfast.', budget: 'Low', meal: 'Breakfast' },
];

/**
 * Mifflin-St Jeor Equation
 * BMR = 10 * weight (kg) + 6.25 * height (cm) - 5 * age (y) + s
 * where s is +5 for males and -161 for females.
 */
export function calculateDailyGoal(weight: number, height: number, age: number, gender: string, activity: ActivityLevel, goal: Goal): number {
  const s = gender === 'male' ? 5 : -161;
  const bmr = 10 * weight + 6.25 * height - 5 * age + s;
  const tdee = bmr * ACTIVITY_MULTIPLIERS[activity];
  return Math.round(tdee + GOAL_ADJUSTMENTS[goal]);
}
