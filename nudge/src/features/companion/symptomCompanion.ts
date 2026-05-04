/**
 * symptomCompanion.ts — AI Symptom Companion
 * Calls OpenAI API (or mock) and stores conversation in Dexie.
 */

import { db } from '../../db/NudgeDB'
import type { Conversation, ConversationMessage } from '../../db/types'
import { nanoid } from '../../utils/nanoid'
import { toDateString } from '../../utils/date'
import { getOfflineResponse, DISCLAIMER } from './offlineFallback'
import { getPatternAlert } from './patternSurfacing'
import { foodSearchSync } from '../../food/foodSearch'

const OPENAI_ENDPOINT = import.meta.env.VITE_OPENAI_ENDPOINT ?? 'https://api.openai.com/v1/chat/completions'
const OPENAI_KEY = import.meta.env.VITE_OPENAI_KEY ?? ''

const SYSTEM_PROMPT = `You are NUDGE's gut health companion. You help users understand their gut symptoms based on their personal food and symptom history. 
You NEVER provide medical diagnoses. You always recommend consulting a doctor for serious symptoms.
You suggest relevant Indian foods from the user's food database when dietary changes are applicable.
Keep responses concise, warm, and practical. Always end with the disclaimer.`

/**
 * Build context from last 7 days of check-ins.
 */
async function buildContext(userId: string): Promise<string> {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const checkIns = await db.checkIns
    .where('userId')
    .equals(userId)
    .filter((c) => c.createdAt >= sevenDaysAgo)
    .toArray()

  if (checkIns.length === 0) return 'No recent check-in data available.'

  const lines = checkIns.map((c) => {
    const date = toDateString(new Date(c.createdAt))
    const foods = c.foods.map((f) => `${f.foodName}(${f.gutImpactScore}/10)`).join(', ')
    const symptoms = c.symptoms.filter((s) => s !== 'none').join(', ') || 'none'
    return `${date}: foods=[${foods}], symptoms=[${symptoms}], mood=${c.mood}`
  })

  return `User's last 7 days:\n${lines.join('\n')}`
}

/**
 * Inject food suggestions when response involves dietary changes.
 */
function injectFoodSuggestions(response: string, query: string): string {
  const dietKeywords = ['eat', 'food', 'diet', 'avoid', 'include', 'consume', 'meal']
  const hasDietContent = dietKeywords.some((kw) => response.toLowerCase().includes(kw))
  if (!hasDietContent) return response

  const results = foodSearchSync(query, 3)
  if (results.length === 0) return response

  const suggestions = results
    .filter((r) => r.item.gutImpactScore >= 6)
    .map((r) => `• ${r.item.name} (gut score: ${r.item.gutImpactScore}/10)`)
    .join('\n')

  if (!suggestions) return response

  return `${response}\n\n🥗 Gut-friendly foods to consider:\n${suggestions}`
}

/**
 * Get or create conversation for a user.
 */
async function getOrCreateConversation(userId: string): Promise<Conversation> {
  const existing = await db.conversations
    .where('userId')
    .equals(userId)
    .reverse()
    .first()

  if (existing) return existing

  const conversation: Conversation = {
    id: nanoid(),
    userId,
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await db.conversations.add(conversation)
  return conversation
}

/**
 * Send a message to the symptom companion.
 * Builds context from last 7 days, calls OpenAI or offline fallback,
 * appends disclaimer, stores conversation in Dexie.
 */
export async function sendMessage(
  userId: string,
  text: string,
  lang: string = 'en'
): Promise<string> {
  const conversation = await getOrCreateConversation(userId)
  const isFirstMessage = conversation.messages.length === 0

  // Add user message
  const userMsg: ConversationMessage = {
    role: 'user',
    content: text,
    timestamp: Date.now(),
    lang,
  }

  let responseText: string

  if (!navigator.onLine) {
    // Offline fallback
    responseText = getOfflineResponse(text)
  } else {
    try {
      const context = await buildContext(userId)
      const messages = [
        { role: 'system', content: `${SYSTEM_PROMPT}\n\nContext:\n${context}` },
        ...conversation.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: text },
      ]

      if (!OPENAI_KEY) {
        // Mock response when no API key
        responseText = `I understand you're experiencing some gut discomfort. Based on your recent check-ins, here are some suggestions: Stay hydrated, eat slowly, and consider lighter meals for the next day. If symptoms persist, please consult a healthcare professional.\n\n${DISCLAIMER}`
      } else {
        const res = await fetch(OPENAI_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({ model: 'gpt-4o-mini', messages, max_tokens: 500 }),
        })

        if (!res.ok) throw new Error(`API error: ${res.status}`)
        const data = await res.json() as { choices: { message: { content: string } }[] }
        responseText = data.choices[0]?.message?.content ?? ''

        // Ensure disclaimer is always present
        if (!responseText.includes(DISCLAIMER)) {
          responseText = `${responseText}\n\n${DISCLAIMER}`
        }
      }
    } catch {
      responseText = getOfflineResponse(text)
    }
  }

  // Inject food suggestions
  responseText = injectFoodSuggestions(responseText, text)

  // Prepend pattern alert on first message
  if (isFirstMessage) {
    const patternAlert = await getPatternAlert(userId)
    if (patternAlert) {
      responseText = `${patternAlert}\n\n${responseText}`
    }
  }

  const assistantMsg: ConversationMessage = {
    role: 'assistant',
    content: responseText,
    timestamp: Date.now(),
    lang,
  }

  // Persist conversation
  const updatedMessages = [...conversation.messages, userMsg, assistantMsg]
  await db.conversations.update(conversation.id, {
    messages: updatedMessages,
    updatedAt: Date.now(),
  })

  return responseText
}
