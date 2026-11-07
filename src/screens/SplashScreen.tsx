import React, { useEffect, useRef } from 'react'
import { View, Image, Animated, StyleSheet, StatusBar, Dimensions, Platform } from 'react-native'

const BG = '#F7FAF7'
const { width } = Dimensions.get('window')

export default function SplashScreen() {
  const logoOpacity  = useRef(new Animated.Value(0)).current
  const logoY        = useRef(new Animated.Value(16)).current
  const leaf1Opacity = useRef(new Animated.Value(0)).current
  const leaf1Y       = useRef(new Animated.Value(-12)).current
  const leaf2Opacity = useRef(new Animated.Value(0)).current
  const leaf2Y       = useRef(new Animated.Value(12)).current
  const bowlOpacity  = useRef(new Animated.Value(0)).current
  const bowlY        = useRef(new Animated.Value(40)).current

  useEffect(() => {
    // Leaves + logo fade in together
    Animated.parallel([
      Animated.timing(logoOpacity,  { toValue: 1, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(logoY,        { toValue: 0, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(leaf1Opacity, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(leaf1Y,       { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(leaf2Opacity, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(leaf2Y,       { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(() => {
      // Bowl rises from bottom after logo settles
      Animated.parallel([
        Animated.timing(bowlOpacity, { toValue: 1, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(bowlY,       { toValue: 0, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
      ]).start()
    })
  }, [])

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* Leaf 1 — above logo, shifted right */}
      <Animated.View style={[styles.leaf1, { opacity: leaf1Opacity, transform: [{ translateY: leaf1Y }] }]}>
        <Image
          source={require('../../assets/leaf1.png')}
          style={styles.leafImg1}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Logo — centre */}
      <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ translateY: logoY }] }]}>
        <Image
          source={require('../../assets/splash-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Leaf 2 — below logo, shifted left */}
      <Animated.View style={[styles.leaf2, { opacity: leaf2Opacity, transform: [{ translateY: leaf2Y }] }]}>
        <Image
          source={require('../../assets/leaf2.png')}
          style={styles.leafImg2}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Food bowl — bottom, partially cropped for depth */}
      <Animated.View style={[styles.bowlWrap, { opacity: bowlOpacity, transform: [{ translateY: bowlY }] }]}>
        <Image
          source={require('../../assets/food-bowl.png')}
          style={styles.bowl}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Leaf above logo — upper right of centre */
  leaf1: {
    position: 'absolute',
    top: '18%',
    right: '12%',
  },
  leafImg1: {
    width: 64,
    height: 64,
  },

  /* Logo — dead centre vertically */
  logoWrap: {
    alignItems: 'center',
  },
  logo: {
    width: 240,
    height: 97,
  },

  /* Leaf below logo — lower left of centre */
  leaf2: {
    position: 'absolute',
    top: '56%',
    left: '10%',
  },
  leafImg2: {
    width: 56,
    height: 56,
  },

  /* Bowl at bottom */
  bowlWrap: {
    position: 'absolute',
    bottom: -60,
    alignItems: 'center',
  },
  bowl: {
    width: width * 0.82,
    height: width * 0.82,
  },
})
