import { Redirect, Tabs } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Press, T } from '../../components/ui/base'
import { C, F, R, shadow } from '../../constants/theme'

const LABELS: Record<string, string> = { home: 'My flight', leagues: 'Leagues', me: 'Me' }

export default function TabsLayout() {
  const { account } = useSeekerWallet()
  const insets = useSafeAreaInsets()
  if (!account) return <Redirect href="/welcome" />

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.paper }, animation: 'shift' }}
      tabBar={({ state, navigateToTab }) => (
        <View
          style={[
            {
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: insets.bottom + 10,
              flexDirection: 'row',
              backgroundColor: C.card,
              borderRadius: R.pill,
              padding: 6,
            },
            shadow,
          ]}
        >
          {state.routes.map((route, i) => {
            const active = state.index === i
            return (
              <Press
                key={route.key}
                label={LABELS[route.name]}
                haptic={active ? 'none' : 'light'}
                onPress={() => navigateToTab(route.key)}
                style={{
                  flex: 1,
                  height: 52,
                  borderRadius: R.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? C.ink : 'transparent',
                }}
              >
                <T style={{ fontFamily: F.semibold, fontSize: 15, color: active ? C.white : C.dim }}>{LABELS[route.name] ?? route.name}</T>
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
