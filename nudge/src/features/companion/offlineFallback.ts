/**
 * offlineFallback.ts — Rule-based engine for 20 common gut symptom patterns
 * Activated when navigator.onLine === false
 */

export interface FallbackRule {
  keywords: string[]
  response: string
}

export const DISCLAIMER =
  'ℹ️ This is informational guidance only and is not a substitute for medical advice. Please consult a healthcare professional for medical concerns.'

const RULES: FallbackRule[] = [
  {
    keywords: ['bloat', 'bloated', 'bloating', 'full', 'puffed'],
    response:
      'Bloating is often caused by gas buildup. Try sipping warm water with a pinch of ajwain (carom seeds). Avoid carbonated drinks and raw vegetables for now. A short walk of 5–10 minutes can help move gas along.',
  },
  {
    keywords: ['acidity', 'acid', 'acidic', 'sour', 'belch'],
    response:
      'Acidity can be triggered by spicy or oily foods. Try a glass of cold milk or a small piece of jaggery after meals. Avoid lying down immediately after eating. Eating smaller, more frequent meals helps.',
  },
  {
    keywords: ['heartburn', 'chest burn', 'burning', 'gerd', 'reflux'],
    response:
      'Heartburn often worsens when lying flat. Elevate your head slightly when sleeping. Avoid tea, coffee, and citrus fruits close to bedtime. Chewing a small piece of raw ginger can provide relief.',
  },
  {
    keywords: ['gas', 'gassy', 'flatulence', 'fart', 'wind'],
    response:
      'Excess gas is commonly caused by beans, lentils, or cruciferous vegetables. Soaking dal before cooking and adding hing (asafoetida) while cooking can reduce gas. Avoid swallowing air by eating slowly.',
  },
  {
    keywords: ['constipat', 'hard stool', 'no motion', 'irregular'],
    response:
      'Constipation often improves with increased water intake and dietary fibre. Try warm water with lemon first thing in the morning. Include more fruits, vegetables, and whole grains. Triphala churna at bedtime is a traditional remedy.',
  },
  {
    keywords: ['loose stool', 'diarrhea', 'diarrhoea', 'watery', 'loose motion'],
    response:
      'For loose stools, stay well hydrated with ORS or coconut water. Eat light foods like khichdi, curd rice, or plain rice. Avoid dairy, spicy food, and raw vegetables until symptoms improve.',
  },
  {
    keywords: ['nausea', 'nauseous', 'vomit', 'sick', 'queasy'],
    response:
      'Nausea can be eased by sipping ginger tea or plain warm water. Avoid strong smells and heavy meals. Eating small amounts of dry toast or plain crackers can help settle the stomach.',
  },
  {
    keywords: ['cramp', 'cramping', 'stomach pain', 'abdominal pain', 'stomach ache'],
    response:
      'Stomach cramps may be caused by gas, indigestion, or food intolerance. A warm compress on the abdomen can provide relief. Avoid cold drinks and try sipping warm jeera (cumin) water.',
  },
  {
    keywords: ['tired', 'fatigue', 'energy', 'sluggish', 'lethargic'],
    response:
      'Post-meal fatigue often indicates a blood sugar spike. Try eating smaller portions and including more protein and fibre. A 10-minute walk after meals can help regulate energy levels.',
  },
  {
    keywords: ['brain fog', 'foggy', 'concentration', 'focus', 'mental clarity'],
    response:
      'Brain fog after eating may be linked to blood sugar fluctuations or food sensitivities. Try eliminating refined carbohydrates and sugar for a few days. Staying hydrated and getting adequate sleep also helps.',
  },
  {
    keywords: ['ibs', 'irritable bowel', 'bowel', 'colon'],
    response:
      'IBS symptoms can be managed with a low-FODMAP approach. Common triggers include onion, garlic, wheat, and dairy. Keeping a food diary to identify personal triggers is very helpful.',
  },
  {
    keywords: ['indigestion', 'dyspepsia', 'upset stomach', 'heavy'],
    response:
      'Indigestion often improves with smaller meal portions and slower eating. Avoid lying down for at least 2 hours after meals. Sipping warm water with a few drops of lemon juice can aid digestion.',
  },
  {
    keywords: ['spicy', 'chilli', 'chili', 'hot food'],
    response:
      'Spicy foods can irritate the gut lining. If you experience discomfort after spicy meals, try cooling foods like curd, cucumber raita, or buttermilk. Gradually reducing spice levels helps the gut adapt.',
  },
  {
    keywords: ['dairy', 'milk', 'lactose', 'cheese', 'paneer'],
    response:
      'Dairy sensitivity is common. If you notice bloating or discomfort after dairy, try switching to curd or buttermilk which are easier to digest. Lactose-free options are also available.',
  },
  {
    keywords: ['gluten', 'wheat', 'roti', 'bread', 'atta'],
    response:
      'Wheat sensitivity can cause bloating and discomfort. Try replacing some wheat meals with rice, jowar, or bajra rotis and observe if symptoms improve over 2–3 weeks.',
  },
  {
    keywords: ['stress', 'anxiety', 'nervous', 'worried', 'tension'],
    response:
      'The gut-brain connection is real — stress directly affects digestion. Try deep breathing or a 5-minute meditation before meals. Eating in a calm environment without screens can significantly improve digestion.',
  },
  {
    keywords: ['sleep', 'insomnia', 'night', 'late eating'],
    response:
      'Eating late at night disrupts digestion and sleep quality. Try to finish your last meal at least 2–3 hours before bedtime. A light walk after dinner and avoiding screens helps prepare the body for sleep.',
  },
  {
    keywords: ['water', 'hydration', 'dehydrated', 'thirsty', 'dry'],
    response:
      'Dehydration worsens almost every gut symptom. Aim for 8–10 glasses of water daily. Coconut water and buttermilk are excellent hydrating options. Avoid excessive tea and coffee which can dehydrate.',
  },
  {
    keywords: ['probiotic', 'gut bacteria', 'microbiome', 'curd', 'yogurt'],
    response:
      'Probiotics support a healthy gut microbiome. Include curd, buttermilk, or fermented foods like idli and dosa in your daily diet. These help maintain the balance of beneficial gut bacteria.',
  },
  {
    keywords: ['movement', 'exercise', 'walk', 'yoga', 'sedentary'],
    response:
      'Physical movement is one of the best things for gut health. Even a 10-minute walk after meals significantly improves digestion. Yoga poses like Vajrasana and Pawanmuktasana are specifically beneficial for the gut.',
  },
]

/**
 * Get a rule-based response for a given message.
 * Returns a response with disclaimer appended.
 */
export function getOfflineResponse(message: string): string {
  const lower = message.toLowerCase()

  for (const rule of RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return `${rule.response}\n\n${DISCLAIMER}`
    }
  }

  return `I'm currently offline and can't access the full AI companion. Based on general gut health principles: stay hydrated, eat slowly, and avoid processed foods. If symptoms persist, please consult a healthcare professional.\n\n${DISCLAIMER}`
}
