/**
 * CreatureCanvas — Minecraft-style pixelated creature
 * Renders a blocky mob using CSS pixel art. No external assets needed.
 */
import type { CreatureState, EvolutionStage } from '../../db/types'
import styles from './CreatureCanvas.module.css'

interface CreatureCanvasProps {
  state: CreatureState
  size?: number
  evolutionStage?: EvolutionStage
}

// Minecraft mob colors per state
const STATE_PALETTE: Record<CreatureState, {
  body: string; bodyShade: string; bodyHighlight: string
  eyes: string; mouth: string; glow: string; label: string
}> = {
  healthy:     { body:'#5C8A3C', bodyShade:'#3D5C28', bodyHighlight:'#7EC850', eyes:'#FFF', mouth:'#2D4A1E', glow:'#7EC850', label:'Healthy' },
  happy:       { body:'#4EEAFF', bodyShade:'#2ABBD4', bodyHighlight:'#80F5FF', eyes:'#FFF', mouth:'#1A8FA0', glow:'#4EEAFF', label:'Happy' },
  hungry:      { body:'#FFD700', bodyShade:'#CC9900', bodyHighlight:'#FFE84D', eyes:'#FFF', mouth:'#996600', glow:'#FFD700', label:'Hungry' },
  bloated:     { body:'#7F7F7F', bodyShade:'#555555', bodyHighlight:'#AAAAAA', eyes:'#CCC', mouth:'#333', glow:'#999', label:'Bloated' },
  tired:       { body:'#74b9ff', bodyShade:'#4A8FD4', bodyHighlight:'#A0D0FF', eyes:'#DDD', mouth:'#2A5F9F', glow:'#74b9ff', label:'Tired' },
  sad:         { body:'#636e72', bodyShade:'#2d3436', bodyHighlight:'#888', eyes:'#AAA', mouth:'#222', glow:'#555', label:'Sad' },
  anxious:     { body:'#fd79a8', bodyShade:'#C0406A', bodyHighlight:'#FFA0C0', eyes:'#FFF', mouth:'#A02050', glow:'#fd79a8', label:'Anxious' },
  sick:        { body:'#e17055', bodyShade:'#A03030', bodyHighlight:'#FF9070', eyes:'#FAB', mouth:'#800', glow:'#FF4444', label:'Sick' },
  sleeping:    { body:'#a29bfe', bodyShade:'#6C5CE7', bodyHighlight:'#C0B8FF', eyes:'#6C5CE7', mouth:'#5040C0', glow:'#a29bfe', label:'Sleeping' },
  celebrating: { body:'#ffeaa7', bodyShade:'#CCAA44', bodyHighlight:'#FFF5CC', eyes:'#FFF', mouth:'#886600', glow:'#FFD700', label:'Celebrating' },
  evolving:    { body:'#FFFFFF', bodyShade:'#CCCCCC', bodyHighlight:'#FFFFFF', eyes:'#6C63FF', mouth:'#4444CC', glow:'#FFFFFF', label:'Evolving!' },
  accessorized:{ body:'#fd79a8', bodyShade:'#C0406A', bodyHighlight:'#FFA0C0', eyes:'#FFF', mouth:'#A02050', glow:'#FFD700', label:'Styled' },
}

// Evolution stage → mob type name
const STAGE_MOB: Record<EvolutionStage, string> = {
  Egg: 'Egg',
  Baby: 'Slime',
  Teen: 'Creeper',
  Adult: 'Enderman',
}

export function CreatureCanvas({ state, size = 200, evolutionStage = 'Baby' }: CreatureCanvasProps) {
  const pal = STATE_PALETTE[state]
  const px = Math.floor(size / 16) // 1 pixel unit = size/16

  return (
    <div
      className={`${styles.wrapper} ${styles[`state_${state}`]}`}
      style={{ width: size, height: size + px * 4 }}
      aria-label={`${STAGE_MOB[evolutionStage]} is ${state}`}
      role="img"
    >
      {/* Glow effect behind mob */}
      <div
        className={styles.glow}
        style={{
          width: size * 1.3,
          height: size * 1.3,
          background: `radial-gradient(circle, ${pal.glow}44 0%, transparent 65%)`,
          boxShadow: `0 0 ${px * 8}px ${pal.glow}66`,
        }}
      />

      {/* The pixelated mob */}
      {evolutionStage === 'Egg' ? (
        <EggMob size={size} pal={pal} state={state} />
      ) : evolutionStage === 'Baby' ? (
        <SlimeMob size={size} pal={pal} state={state} />
      ) : evolutionStage === 'Teen' ? (
        <CreeperMob size={size} pal={pal} state={state} />
      ) : (
        <EndermanMob size={size} pal={pal} state={state} />
      )}

      {/* State label (Minecraft item tooltip style) */}
      <div className={styles.stateLabel} style={{ fontSize: Math.max(6, px * 0.7) }}>
        {pal.label}
      </div>

      {/* Floating particles */}
      {(state === 'celebrating' || state === 'evolving' || state === 'healthy') && (
        <McParticles color={pal.glow} px={px} />
      )}

      {/* Shadow block */}
      <div
        className={styles.shadow}
        style={{
          width: size * 0.6,
          height: px * 2,
          background: 'rgba(0,0,0,0.5)',
          marginTop: px,
        }}
      />
    </div>
  )
}

// ── Egg mob (Stage 1) ─────────────────────────────────────────────────────────
function EggMob({ size, pal, state }: MobProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={`${styles.mob} ${styles[`anim_${state}`]}`}
      style={{ imageRendering: 'pixelated' }}>
      {/* Egg body */}
      <rect x="5" y="2" width="6" height="8" fill={pal.body} />
      <rect x="4" y="3" width="8" height="6" fill={pal.body} />
      <rect x="3" y="4" width="10" height="4" fill={pal.body} />
      {/* Highlight */}
      <rect x="5" y="2" width="2" height="3" fill={pal.bodyHighlight} opacity="0.6" />
      {/* Shade */}
      <rect x="9" y="6" width="3" height="4" fill={pal.bodyShade} />
      {/* Crack (if sick/hungry) */}
      {(state === 'hungry' || state === 'sick') && <>
        <rect x="7" y="4" width="1" height="3" fill="#000" opacity="0.5" />
        <rect x="8" y="5" width="1" height="2" fill="#000" opacity="0.5" />
      </>}
      {/* Eyes peeking */}
      <rect x="6" y="5" width="1" height="1" fill={pal.eyes} />
      <rect x="9" y="5" width="1" height="1" fill={pal.eyes} />
    </svg>
  )
}

// ── Slime mob (Stage 2) ───────────────────────────────────────────────────────
function SlimeMob({ size, pal, state }: MobProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={`${styles.mob} ${styles[`anim_${state}`]}`}
      style={{ imageRendering: 'pixelated' }}>
      {/* Body */}
      <rect x="2" y="4" width="12" height="10" fill={pal.body} />
      {/* Top highlight */}
      <rect x="2" y="4" width="12" height="2" fill={pal.bodyHighlight} />
      {/* Side shade */}
      <rect x="12" y="4" width="2" height="10" fill={pal.bodyShade} />
      <rect x="2" y="12" width="12" height="2" fill={pal.bodyShade} />
      {/* Inner body (lighter) */}
      <rect x="3" y="5" width="10" height="8" fill={pal.body} opacity="0.7" />
      {/* Eyes */}
      <rect x="4" y="6" width="3" height="3" fill={pal.eyes} />
      <rect x="9" y="6" width="3" height="3" fill={pal.eyes} />
      {/* Pupils */}
      <rect x="5" y="7" width="1" height="1" fill="#000" />
      <rect x="10" y="7" width="1" height="1" fill="#000" />
      {/* Eye shine */}
      <rect x="4" y="6" width="1" height="1" fill="#FFF" opacity="0.8" />
      <rect x="9" y="6" width="1" height="1" fill="#FFF" opacity="0.8" />
      {/* Mouth */}
      {state === 'happy' || state === 'healthy' || state === 'celebrating' ? (
        <>
          <rect x="5" y="10" width="6" height="1" fill={pal.mouth} />
          <rect x="4" y="11" width="8" height="1" fill={pal.mouth} />
          <rect x="5" y="12" width="1" height="1" fill={pal.mouth} />
          <rect x="10" y="12" width="1" height="1" fill={pal.mouth} />
        </>
      ) : state === 'sad' || state === 'sick' || state === 'tired' ? (
        <>
          <rect x="5" y="11" width="1" height="1" fill={pal.mouth} />
          <rect x="10" y="11" width="1" height="1" fill={pal.mouth} />
          <rect x="6" y="12" width="4" height="1" fill={pal.mouth} />
        </>
      ) : (
        <rect x="5" y="11" width="6" height="1" fill={pal.mouth} />
      )}
      {/* Legs */}
      <rect x="3" y="14" width="4" height="2" fill={pal.bodyShade} />
      <rect x="9" y="14" width="4" height="2" fill={pal.bodyShade} />
    </svg>
  )
}

// ── Creeper mob (Stage 3) ─────────────────────────────────────────────────────
function CreeperMob({ size, pal, state }: MobProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 20" className={`${styles.mob} ${styles[`anim_${state}`]}`}
      style={{ imageRendering: 'pixelated' }}>
      {/* Head */}
      <rect x="3" y="0" width="10" height="10" fill={pal.body} />
      <rect x="3" y="0" width="10" height="2" fill={pal.bodyHighlight} />
      <rect x="11" y="0" width="2" height="10" fill={pal.bodyShade} />
      {/* Eyes */}
      <rect x="4" y="2" width="3" height="3" fill={pal.eyes} />
      <rect x="9" y="2" width="3" height="3" fill={pal.eyes} />
      <rect x="5" y="3" width="1" height="1" fill="#000" />
      <rect x="10" y="3" width="1" height="1" fill="#000" />
      {/* Creeper face */}
      <rect x="6" y="5" width="4" height="1" fill={pal.mouth} />
      <rect x="5" y="6" width="2" height="2" fill={pal.mouth} />
      <rect x="9" y="6" width="2" height="2" fill={pal.mouth} />
      <rect x="6" y="7" width="4" height="1" fill={pal.mouth} />
      {/* Body */}
      <rect x="4" y="10" width="8" height="7" fill={pal.body} />
      <rect x="4" y="10" width="8" height="1" fill={pal.bodyHighlight} />
      <rect x="10" y="10" width="2" height="7" fill={pal.bodyShade} />
      {/* Legs */}
      <rect x="4" y="17" width="3" height="3" fill={pal.bodyShade} />
      <rect x="9" y="17" width="3" height="3" fill={pal.bodyShade} />
      {/* Angry eyes if sick/anxious */}
      {(state === 'sick' || state === 'anxious') && <>
        <rect x="4" y="2" width="3" height="1" fill="#FF0000" opacity="0.7" />
        <rect x="9" y="2" width="3" height="1" fill="#FF0000" opacity="0.7" />
      </>}
    </svg>
  )
}

// ── Enderman mob (Stage 4) ────────────────────────────────────────────────────
function EndermanMob({ size, pal, state }: MobProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 24" className={`${styles.mob} ${styles[`anim_${state}`]}`}
      style={{ imageRendering: 'pixelated' }}>
      {/* Head */}
      <rect x="4" y="0" width="8" height="8" fill={pal.body} />
      <rect x="4" y="0" width="8" height="1" fill={pal.bodyHighlight} />
      <rect x="10" y="0" width="2" height="8" fill={pal.bodyShade} />
      {/* Eyes (purple/glowing) */}
      <rect x="5" y="2" width="2" height="2" fill="#FF00FF" />
      <rect x="9" y="2" width="2" height="2" fill="#FF00FF" />
      <rect x="5" y="2" width="1" height="1" fill="#FF88FF" />
      <rect x="9" y="2" width="1" height="1" fill="#FF88FF" />
      {/* Mouth */}
      <rect x="6" y="5" width="4" height="1" fill={pal.mouth} />
      {/* Long neck */}
      <rect x="7" y="8" width="2" height="2" fill={pal.body} />
      {/* Body */}
      <rect x="5" y="10" width="6" height="8" fill={pal.body} />
      <rect x="5" y="10" width="6" height="1" fill={pal.bodyHighlight} />
      <rect x="9" y="10" width="2" height="8" fill={pal.bodyShade} />
      {/* Long arms */}
      <rect x="2" y="10" width="3" height="10" fill={pal.body} />
      <rect x="11" y="10" width="3" height="10" fill={pal.bodyShade} />
      {/* Long legs */}
      <rect x="5" y="18" width="2" height="6" fill={pal.bodyShade} />
      <rect x="9" y="18" width="2" height="6" fill={pal.bodyShade} />
      {/* Particle eyes glow */}
      <rect x="5" y="2" width="2" height="2" fill="#FF00FF" opacity="0.5" />
      <rect x="9" y="2" width="2" height="2" fill="#FF00FF" opacity="0.5" />
      {/* Crown if celebrating */}
      {state === 'celebrating' && <>
        <rect x="4" y="-2" width="2" height="2" fill="#FFD700" />
        <rect x="7" y="-3" width="2" height="3" fill="#FFD700" />
        <rect x="10" y="-2" width="2" height="2" fill="#FFD700" />
        <rect x="4" y="-1" width="8" height="1" fill="#FFD700" />
      </>}
    </svg>
  )
}

// ── Minecraft particles ───────────────────────────────────────────────────────
function McParticles({ color, px }: { color: string; px: number }) {
  const particles = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    x: 20 + Math.sin(i * 45 * Math.PI / 180) * 60,
    y: -20 + Math.cos(i * 45 * Math.PI / 180) * 40,
    delay: i * 0.2,
  }))

  return (
    <div className={styles.particles}>
      {particles.map((p) => (
        <div
          key={p.id}
          className={styles.mcParticle}
          style={{
            width: px * 2,
            height: px * 2,
            background: color,
            left: `calc(50% + ${p.x}px)`,
            top: `calc(50% + ${p.y}px)`,
            animationDelay: `${p.delay}s`,
            boxShadow: `0 0 ${px}px ${color}`,
          }}
        />
      ))}
    </div>
  )
}

interface MobProps {
  size: number
  pal: { body: string; bodyShade: string; bodyHighlight: string; eyes: string; mouth: string; glow: string; label: string }
  state: CreatureState
}
