import * as Haptics from 'expo-haptics'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { C, F, R } from '../../constants/theme'

type Variant = 'display' | 'title' | 'body' | 'label' | 'mono' | 'caption'

const VARIANTS: Record<Variant, TextStyle> = {
  display: { fontFamily: F.display, fontSize: 56, letterSpacing: -2.5, color: C.text },
  title: { fontFamily: F.display, fontSize: 26, letterSpacing: -0.8, color: C.text },
  body: { fontFamily: F.body, fontSize: 16, color: C.text },
  label: { fontFamily: F.bold, fontSize: 12, letterSpacing: 1.6, color: C.dim, textTransform: 'uppercase' },
  mono: { fontFamily: F.mono, fontSize: 12, color: C.dim },
  caption: { fontFamily: F.regular, fontSize: 14, color: C.dim, lineHeight: 20 },
}

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[VARIANTS[v], style]} />
}

const APressable = Animated.createAnimatedComponent(Pressable)

/** Every tappable thing: springs down on press and ticks the haptics. */
export function Press({
  children,
  onPress,
  style,
  disabled,
  haptic = 'light',
}: {
  children: ReactNode
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  haptic?: 'light' | 'medium' | 'none'
}) {
  const s = useSharedValue(1)
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  return (
    <APressable
      disabled={disabled}
      onPressIn={() => {
        s.value = withSpring(0.96, { damping: 18, stiffness: 420 })
        if (haptic !== 'none') void Haptics.impactAsync(haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light)
      }}
      onPressOut={() => {
        s.value = withSpring(1, { damping: 14, stiffness: 300 })
      }}
      onPress={onPress}
      style={[a, style, disabled ? { opacity: 0.45 } : null]}
    >
      {children}
    </APressable>
  )
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  busy,
  disabled,
  style,
}: {
  label: string
  onPress?: () => void
  kind?: 'primary' | 'ghost' | 'danger'
  busy?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const bg = kind === 'primary' ? C.up : kind === 'danger' ? C.down : C.raised
  const fg = kind === 'ghost' ? C.text : C.ink
  return (
    <Press
      onPress={onPress}
      disabled={disabled || busy}
      haptic="medium"
      style={[
        {
          height: 58,
          borderRadius: R.pill,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          borderWidth: kind === 'ghost' ? 1 : 0,
          borderColor: C.line,
        },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <T style={{ fontFamily: F.display, fontSize: 17, color: fg }}>{label}</T>}
    </Press>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: C.card, borderRadius: R.lg, padding: 20, borderWidth: 1, borderColor: C.line }, style]}>
      {children}
    </View>
  )
}

export function Pill({ label, color = C.dim, filled }: { label: string; color?: string; filled?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        height: 28,
        borderRadius: R.pill,
        borderWidth: 1,
        borderColor: filled ? color : `${color}66`,
        backgroundColor: filled ? color : 'transparent',
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: filled ? C.ink : color }} />
      <T style={{ fontFamily: F.bold, fontSize: 12, letterSpacing: 0.8, color: filled ? C.ink : color }}>{label}</T>
    </View>
  )
}

/** Animates a number from its last value to the new one. */
export function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(target)
  const from = useRef(0)
  useEffect(() => {
    const start = Date.now()
    const begin = from.current
    let raf = 0
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / ms)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(begin + (target - begin) * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}

export function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <T v="label">{label}</T>
      <T style={{ fontFamily: F.display, fontSize: 20, color: color ?? C.text }}>{value}</T>
    </View>
  )
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line, marginVertical: 16 }} />
}
