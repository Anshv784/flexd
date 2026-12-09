import { Redirect, Tabs } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Press, T } from '../../components/ui/base'
import { C, F, R } from '../../constants/theme'

const LABELS: Record<string, string> = { home: 'My week', leagues: 'Leagues', me: 'Me' }

export default function TabsLayout() {
  const { account } = useSeekerWallet()
  const insets = useSafeAreaInsets()
  if (!account) return <Redirect href="/welcome" />

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}
      tabBar={({ state, navigateToTab }) => (
        <View
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: insets.bottom + 12,
            flexDirection: 'row',
            backgroundColor: '#17171BEE',
            borderRadius: R.pill,
            borderWidth: 1,
            borderColor: C.line,
            padding: 6,
          }}
        >
          {state.routes.map((route, i) => {
            const active = state.index === i
            return (
              <Press
                key={route.key}
                onPress={() => navigateToTab(route.key)}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: R.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? C.text : 'transparent',
                }}
              >
                <T style={{ fontFamily: F.display, fontSize: 15, color: active ? C.ink : C.dim }}>{LABELS[route.name] ?? route.name}</T>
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
