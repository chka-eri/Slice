import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useColorScheme } from '@/hooks/use-color-scheme';
export default function RootLayout() {
  const cs = useColorScheme();
  return (
    <ThemeProvider value={cs === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack><Stack.Screen name="index" options={{ title: 'Slice', headerShown: false }} /></Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}