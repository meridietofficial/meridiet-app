import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors, Radius, FontSize, LineHeight, FontWeight } from '../theme/colors'

type Props = TextInputProps & {
  label?: string
  error?: string
  containerStyle?: ViewStyle
  isPassword?: boolean
  icon?: React.ComponentProps<typeof Ionicons>['name']
  required?: boolean
}

export default function Input({ label, error, containerStyle, isPassword, icon, required, ...props }: Props) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        {icon && (
          <View style={styles.iconLeft}>
            <Ionicons name={icon} size={18} color="#667085" />
          </View>
        )}
        <TextInput
          style={[styles.input, !icon && styles.inputNoIcon]}
          placeholderTextColor={Colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          autoCapitalize="none"
          {...props}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
            <Ionicons
              name={showPassword ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color="#667085"
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: {
    fontSize: FontSize.caption, lineHeight: LineHeight.caption,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  required: {
    color: '#DC3545',
    fontWeight: FontWeight.semibold,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1,
    borderColor: '#667085',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  iconLeft: {
    paddingLeft: 16,
    paddingRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: 52,
    paddingRight: 12,
    fontSize: FontSize.body,
    color: Colors.text,
    // lineHeight must NOT be set on TextInput — causes text to jump on Android
    ...Platform.select({
      ios:     { paddingVertical: 16.5 },
      android: { paddingVertical: 0, textAlignVertical: 'center', includeFontPadding: false },
      default: { paddingVertical: 16.5 },
    }),
  },
  inputNoIcon: {
    paddingLeft: 16,
  },
  inputError: { borderColor: Colors.error },
  errorText: {
    fontSize: FontSize.label, lineHeight: LineHeight.label,
    color: Colors.error,
  },
  eyeBtn: { paddingHorizontal: 12 },
})
