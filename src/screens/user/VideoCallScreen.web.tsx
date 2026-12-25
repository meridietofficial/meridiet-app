import React from 'react'
import { View, Text, StyleSheet } from 'react-native'

export default function VideoCallScreen() {
  return (
    <View style={styles.root}>
      <Text style={styles.text}>Video calls are only available on the mobile app.</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d0d0d' },
  text: { color: '#fff', fontSize: 16, textAlign: 'center', paddingHorizontal: 32 },
})
