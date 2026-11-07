import React from 'react'
import {
  View,
  Image,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors, FontSize, LineHeight, FontWeight, Spacing } from '../theme/colors'

type IconName = React.ComponentProps<typeof Ionicons>['name']

type Props = {
  /** Screen title shown to the right of the logo — omit to show logo only */
  title?: string
  /** Show a back arrow on the left instead of the logo */
  showBack?: boolean
  onBack?: () => void
  /** Right-side icon button */
  rightIcon?: IconName
  onRightPress?: () => void
  /** Second right icon (e.g. notifications + settings) */
  rightIcon2?: IconName
  onRightPress2?: () => void
}

export default function AppHeader({
  title,
  showBack,
  onBack,
  rightIcon,
  onRightPress,
  rightIcon2,
  onRightPress2,
}: Props) {
  return (
    <View style={styles.wrapper}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <View style={styles.container}>

        {/* Left — back button OR logo */}
        {showBack ? (
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={24} color={Colors.text} />
          </TouchableOpacity>
        ) : (
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        )}

        {/* Center title — only when there's a back button */}
        {showBack && title ? (
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        ) : null}

        {/* Right actions */}
        <View style={styles.rightRow}>
          {rightIcon2 && (
            <TouchableOpacity style={styles.iconBtn} onPress={onRightPress2} activeOpacity={0.7}>
              <Ionicons name={rightIcon2} size={22} color={Colors.text} />
            </TouchableOpacity>
          )}
          {rightIcon && (
            <TouchableOpacity style={styles.iconBtn} onPress={onRightPress} activeOpacity={0.7}>
              <Ionicons name={rightIcon} size={22} color={Colors.text} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}

const STATUS_HEIGHT = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.background,
    paddingTop: STATUS_HEIGHT,
    zIndex: 10,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    paddingHorizontal: Spacing.md,
  },
  logo: {
    width: 110,
    height: 44,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -4,
  },
  title: {
    flex: 1,
    fontSize: FontSize.cardHeading, lineHeight: LineHeight.cardHeading,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginLeft: 4,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceAlt,
  },
})
