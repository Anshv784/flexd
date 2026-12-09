import * as Haptics from 'expo-haptics'
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { ActivityIndicator, Modal, Pressable, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import Animated, {
  Extrapolation,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { C, F, R, shadow, TOUCH } from '../../constants/theme'
import { BalloonArt } from '../balloon'

type Variant = 'hero' | 'display' | 'title' | 'body' | 'strong' | 'label' | 'mono' | 'caption'

const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontFamily: F.serif, fontSize: 68, lineHeight: 70, letterSpacing: -1.5, color: C.ink },
  display: { fontFamily: F.serif, fontSize: 44, lineHeight: 48, letterSpacing: -0.8, color: C.ink },
  title: { fontFamily: F.serif, fontSize: 30, lineHeight: 34, letterSpacing: -0.3, color: C.ink },
  body: { fontFamily: F.sans, fontSize: 16, lineHeight: 23, color: C.ink },
  strong: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22, color: C.ink },
  label: { fontFamily: F.semibold, fontSize: 13, letterSpacing: 0.4, color: C.dim },
  mono: { fontFamily: F.mono, fontSize: 12, color: C.dim },
  caption: { fontFamily: F.sans, fontSize: 15, lineHeight: 21, color: C.dim },
}

/** Text. Big numerals cap their font scaling so large-text users don't get clipped numbers. */
export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  const big = v === 'hero' || v === 'display'
  return <Text maxFontSizeMultiplier={big ? 1.15 : 1.4} {...rest} style={[VARIANTS[v], style]} />
}

const APressable = Animated.createAnimatedComponent(Pressable)

/** Every tappable thing: springs down on press, ticks the haptics, never smaller than 48dp to hit. */
export function Press({
  children,
  onPress,
  style,
  disabled,
  haptic = 'light',
  label,
}: {
  children: ReactNode
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  haptic?: 'light' | 'medium' | 'none'
  label?: string
}) {
  const s = useSharedValue(1)
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  return (
    <APressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => {
        s.value = withSpring(0.97, { damping: 18, stiffness: 420 })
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

type Kind = 'primary' | 'sun' | 'light' | 'ghost'
const KIND: Record<Kind, { bg: string; fg: string; border?: string }> = {
  primary: { bg: C.ink, fg: C.white },
  sun: { bg: C.sun, fg: C.ink },
  light: { bg: '#FFFFFFE6', fg: C.ink },
  ghost: { bg: 'transparent', fg: C.ink, border: C.line },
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
  kind?: Kind
  busy?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const k = KIND[kind]
  return (
    <Press
      label={label}
      onPress={onPress}
      disabled={disabled || busy}
      haptic="medium"
      style={[
        {
          minHeight: 56,
          borderRadius: R.pill,
          backgroundColor: k.bg,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          borderWidth: k.border ? 1.5 : 0,
          borderColor: k.border,
        },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={k.fg} /> : <T style={{ fontFamily: F.bold, fontSize: 17, color: k.fg }}>{label}</T>}
    </Press>
  )
}

/** Round 48dp button for back / close, readable on sky or paper. */
export function IconButton({ glyph, onPress, label, onSky }: { glyph: '‹' | '×'; onPress: () => void; label: string; onSky?: boolean }) {
  return (
    <Press
      label={label}
      onPress={onPress}
      haptic="none"
      style={[
        { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
        onSky ? { backgroundColor: '#FFFFFFCC' } : { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
      ]}
    >
      <T style={{ fontFamily: F.medium, fontSize: glyph === '‹' ? 34 : 28, lineHeight: glyph === '‹' ? 36 : 30, marginTop: -3, marginLeft: glyph === '‹' ? -2 : 0 }}>{glyph}</T>
    </Press>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: C.card, borderRadius: R.lg, padding: 20 }, shadow, style]}>{children}</View>
}

export function Pill({ label, color = C.dim, filled }: { label: string; color?: string; filled?: boolean }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        height: 30,
        justifyContent: 'center',
        borderRadius: R.pill,
        backgroundColor: filled ? color : `${color}1F`,
      }}
    >
      <T style={{ fontFamily: F.semibold, fontSize: 13, color: filled ? C.white : color }}>{label}</T>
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
    <View style={{ gap: 2, flexShrink: 1 }}>
      <T v="label">{label}</T>
      <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 32, color: color ?? C.ink }}>
        {value}
      </T>
    </View>
  )
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: C.line, marginVertical: 14 }, style]} />
}

/** Placeholder block that breathes while data loads. */
export function Skeleton({ height, style }: { height: number; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(0.5)
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 800 }), -1, true)
  }, [o])
  const a = useAnimatedStyle(() => ({ opacity: o.value }))
  return <Animated.View style={[{ height, borderRadius: R.lg, backgroundColor: C.sunk }, a, style]} />
}

/** Something went wrong: say what, and offer the obvious next step. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card style={{ gap: 12, alignItems: 'flex-start' }}>
      <T v="strong">Couldn't load this</T>
      <T v="caption">{friendlyError(message)}</T>
      {onRetry ? <Button kind="ghost" label="Try again" onPress={onRetry} style={{ alignSelf: 'stretch' }} /> : null}
    </Card>
  )
}

export function friendlyError(message: string) {
  if (/network request failed|fetch/i.test(message)) return "You're offline or Flexd can't be reached. Check your connection."
  if (/cancel|declin|reject/i.test(message)) return 'You cancelled in your wallet. Nothing was sent.'
  if (/SeekerRequired|6012/.test(message)) return 'This league is for verified Seeker owners. Verify your Seeker first.'
  if (/LeagueFull/.test(message)) return 'This league is full.'
  if (/LeagueEnded/.test(message)) return 'This league has already ended.'
  return message
}

/** Bottom action bar in the thumb zone, clear of the gesture bar. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: insets.bottom + 14,
        backgroundColor: `${C.paper}F2`,
        borderTopWidth: 1,
        borderTopColor: C.line,
        gap: 10,
      }}
    >
      {children}
    </View>
  )
}

/**
 * Shown while the wallet app is open. Without it, people come back to a frozen-looking
 * screen and tap again, sending twice.
 */
export function WalletWait({ visible, what }: { visible: boolean; what: string }) {
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View entering={FadeIn} exiting={FadeOut} style={{ flex: 1, backgroundColor: '#16213B99', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 28, paddingBottom: 48, alignItems: 'center', gap: 10 }}>
          <BalloonArt wallet="wait" size={56} me />
          <T v="title" style={{ textAlign: 'center' }}>
            Approve in your wallet
          </T>
          <T v="caption" style={{ textAlign: 'center' }}>
            {what}. Come back here when you're done; we'll confirm it on Solana.
          </T>
          <ActivityIndicator color={C.ink} style={{ marginTop: 8 }} />
        </View>
      </Animated.View>
    </Modal>
  )
}

/** Tracks scroll so a paper backdrop can fade in behind the status bar once the sky has scrolled away. */
export function useScrim(threshold: number) {
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  const style = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [threshold - 60, threshold], [0, 1], Extrapolation.CLAMP) }))
  return { onScroll, style }
}

/** Paper behind the status bar, so scrolled content never sits under the clock. */
export function StatusScrim({ style }: { style?: ComponentProps<typeof Animated.View>['style'] }) {
  const insets = useSafeAreaInsets()
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 4, backgroundColor: C.paper }, style]}
    />
  )
}
