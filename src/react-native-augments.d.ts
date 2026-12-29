// StatusBar.backgroundColor is Android-only and was removed from RN strict types.
// Re-add it so existing screens don't need per-file suppression.
import 'react-native'

declare module 'react-native' {
  interface StatusBarProps {
    backgroundColor?: string
  }
}
