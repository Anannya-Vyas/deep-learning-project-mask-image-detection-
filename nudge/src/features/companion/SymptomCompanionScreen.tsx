import { useState, useRef, useEffect } from 'react'
import { useGameState } from '../../context/GameStateContext'
import { sendMessage } from './symptomCompanion'
import type { ConversationMessage } from '../../db/types'
import styles from './SymptomCompanionScreen.module.css'

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
]

export function SymptomCompanionScreen() {
  const { userId } = useGameState()
  const [messages, setMessages] = useState<ConversationMessage[]>([])
  const [input, setInput] = useState('')
  const [lang, setLang] = useState('en')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')

    const userMsg: ConversationMessage = { role: 'user', content: text, timestamp: Date.now(), lang }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const response = await sendMessage(userId, text, lang)
      const aiMsg: ConversationMessage = { role: 'assistant', content: response, timestamp: Date.now() }
      setMessages((prev) => [...prev, aiMsg])
    } catch {
      const errMsg: ConversationMessage = {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again. ⚠️\n\n*I'm an AI assistant, not a doctor. For medical diagnosis, please consult a physician.*",
        timestamp: Date.now(),
      }
      setMessages((prev) => [...prev, errMsg])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>💬 Ask NUDGE</h1>
        <div className={styles.langSelector}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              className={`${styles.langBtn} ${lang === l.code ? styles.langActive : ''}`}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.messages}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <span className={styles.emptyEmoji}>🤔</span>
            <p>Describe your symptoms or ask about your gut health. I'll use your personal data to give you specific advice.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`${styles.bubble} ${msg.role === 'user' ? styles.userBubble : styles.aiBubble}`}>
            {msg.role === 'assistant' && <span className={styles.aiAvatar}>🐾</span>}
            <div className={styles.bubbleContent}>
              <p className={styles.bubbleText}>{msg.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className={`${styles.bubble} ${styles.aiBubble}`}>
            <span className={styles.aiAvatar}>🐾</span>
            <div className={styles.typing}>
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className={styles.inputRow}>
        <input
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Describe your symptoms..."
          disabled={loading}
        />
        <button className={styles.sendBtn} onClick={handleSend} disabled={loading || !input.trim()}>
          ➤
        </button>
      </div>
    </div>
  )
}
