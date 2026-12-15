import { Redirect, Tabs } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Press, T } from '../../components/ui/base'
import { C, F } from '../../constants/theme'

const LABELS: Record<string, string> = { home: 'My week', leagues: 'Leagues', me: 'Me' }

export default function TabsLayout() {
  const { account } = useSeekerWallet()
  const insets = useSafeAreaInsets()
  if (!account) return <Redirect href="/welcome" />

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.paper }, animation: 'shift' }}
      tabBar={({ state, navigateToTab }) => (
        <View style={{ flexDirection: 'row', backgroundColor: C.paper, borderTopWidth: 3, borderTopColor: C.ink, paddingBottom: insets.bottom }}>
          {state.routes.map((route, i) => {
            const active = state.index === i
            return (
              <Press
                key={route.key}
                label={LABELS[route.name]}
                haptic={active ? 'none' : 'light'}
                onPress={() => navigateToTab(route.key)}
                style={{ flex: 1, height: 58, alignItems: 'center', justifyContent: 'center' }}
              >
                {active ? <View style={{ position: 'absolute', top: 0, left: '25%', right: '25%', height: 4, backgroundColor: C.red }} /> : null}
                <T style={{ fontFamily: F.monoBold, fontSize: 12, letterSpacing: 1.4, color: active ? C.red : C.ink }}>{(LABELS[route.name] ?? route.name).toUpperCase()}</T>
              </Press>
            )
          })}
        </View>
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="leagues" />
      <Tabs.Screen name="me" />
    </Tabs>
  )
}
