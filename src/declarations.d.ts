declare module '*.svg' {
  import React from 'react'
  import { SvgProps } from 'react-native-svg'
  const content: React.FC<SvgProps>
  export default content
}

// Web globals used in Platform.OS === 'web' branches
declare const document: any
declare const window: any
