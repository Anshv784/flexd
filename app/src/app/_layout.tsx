import '../global.css'

import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans'
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif'
import { JetBrainsMono_500Medium, useFonts } from '@expo-google-fonts/jetbrains-mono'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router, Stack } from 'expo-router'
import * as Notifications from 'expo-notifications'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SeekerWalletProvider } from '../components/seeker-wallet-provider'
import { CLUSTER, IDENTITY } from '../constants/config'
import { C } from '../constants/theme'
import { registerBackgroundSync } from '../lib/background'

// Links that open a league or receipt still get the main tabs underneath, so Back stays in the app.
export const unstable_settings = { initialRouteName: '(tabs)' }

void SplashScreen.preventAutoHideAsync()
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

export default function Layout() {
  const [loaded] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    JetBrainsMono_500Medium,
  })

  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync()
  }, [loaded])

  useEffect(() => {
    void registerBackgroundSync()
    // Tapping a "someone passed you" alert opens that league.
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url
      const id = typeof url === 'string' ? url.match(/league\/(\d+)/)?.[1] : undefined
      if (id) router.push(`/league/${id}`)
    })
    return () => sub.remove()
  }, [])

  if (!loaded) return null

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.paper }}>
      <QueryClientProvider client={queryClient}>
        <SeekerWalletProvider cluster={CLUSTER} identity={IDENTITY}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: C.paper },
              animation: 'fade_from_bottom',
            }}
          >
            <Stack.Screen name="receipt/[league]/[wallet]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="scan" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="create" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          </Stack>
        </SeekerWalletProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
