import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { View, Text, StyleSheet, Animated, Platform } from 'react-native'
import { Colors, Radius, FontSize, LineHeight, FontWeight } from '../theme/colors'

type ToastType = 'success' | 'error' | 'info'

type ToastCtx = {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastCtx | null>(null)

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>')
  return ctx
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <View style={[styles.container, styles[toast.type]]}>
          <Text style={styles.text}>{toast.message}</Text>
        </View>
      )}
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    padding: 14,
    borderRadius: Radius.md,
    zIndex: 9999,
    ...Platform.select({
      web:     { boxShadow: '0px 2px 6px rgba(0,0,0,0.15)' },
      default: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 6, elevation: 8 },
    }),
  },
  text: {
    color: Colors.textInverse,
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    textAlign: 'center',
  },
  success: { backgroundColor: Colors.success },
  error:   { backgroundColor: Colors.error },
  info:    { backgroundColor: Colors.info },
})
