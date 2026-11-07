import React from 'react'
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native'
import { Colors, FontSize, LineHeight, FontWeight } from '../theme/colors'

type Props = { message?: string; fullScreen?: boolean }

export default function LoadingSpinner({ message, fullScreen = false }: Props) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
})
