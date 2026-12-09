import '../global.css'

import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono'
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk'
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

void SplashScreen.preventAutoHideAsync()
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

export default function Layout() {
  const [loaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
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
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <QueryClientProvider client={queryClient}>
        <SeekerWalletProvider cluster={CLUSTER} identity={IDENTITY}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: C.bg },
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
