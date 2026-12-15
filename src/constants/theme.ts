/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1E293B',
    background: '#E8ECEF',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#DCE3EA',
    textSecondary: '#64748B',
    menu: '#F7FAFC',
    field: '#DCE3EA',
    border: '#CBD5E1',
    accent: '#E0700A',
    accentBlue: '#0070B0',
    success: '#00808F',
    danger: '#D64545',
  },
  dark: {
    text: '#EAF1F8',
    background: '#0D2A47',
    backgroundElement: '#13335A',
    backgroundSelected: '#0F2C4D',
    textSecondary: '#8FA3BC',
    menu: '#081A2E',
    field: '#0F2C4D',
    border: '#2B476A',
    accent: '#F08010',
    accentBlue: '#2B9FE8',
    success: '#2BC4D6',
    danger: '#FF7A7A',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
