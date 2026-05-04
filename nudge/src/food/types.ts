export interface PreparationVariant {
  id: string
  name: string
  gutImpactScore: number
}

export interface FoodItem {
  id: string
  name: string
  nameHindi: string
  category: 'North Indian' | 'South Indian' | 'East Indian' | 'West Indian' | 'Street Food'
  gutImpactScore: number // 1–10
  spiceLevel: 'low' | 'medium' | 'high' | 'very_high'
  bestTimeToEat: 'breakfast' | 'lunch' | 'dinner' | 'any' | 'avoid_after_9pm'
  acidityRisk: 'low' | 'medium' | 'high'
  bloatingRisk: 'low' | 'medium' | 'high'
  preparationVariants: PreparationVariant[]
}
