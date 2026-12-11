import { Appearance } from 'react-native';

const isDark = Appearance.getColorScheme() === 'dark';

export const Colors = {
  primary: isDark ? '#149082' : '#0f766e',
  primaryDark: isDark ? '#7ee7d8' : '#115e59',
  primaryLight: isDark ? '#14332d' : '#e6f5f2',
  heroBg: isDark ? '#0f3c37' : '#115e59',
  accent: isDark ? '#4ade80' : '#16a34a',
  accentLight: isDark ? '#153423' : '#eaf7ee',
  errorLight: isDark ? '#3a1d1c' : '#fff2f0',
  errorBorder: isDark ? '#7f3936' : '#ffc9c2',
  pinRed: isDark ? '#ff8074' : '#dc2626',
  surface: isDark ? '#13221e' : '#ffffff',
  background: isDark ? '#0b1412' : '#f5f8f7',
  cardBg: isDark ? '#13221e' : '#ffffff',
  border: isDark ? '#243c35' : '#e4ece9',
  borderStrong: isDark ? '#375950' : '#cbd8d4',
  profileBorder: isDark ? '#4ec3b3' : '#8ab9ad',
  text: isDark ? '#eef7f3' : '#172b27',
  textSecondary: isDark ? '#b4c9c2' : '#52645f',
  textLight: isDark ? '#869e97' : '#74847f',
  star: isDark ? '#fbbf24' : '#f59e0b',
  starLight: isDark ? '#3b2e14' : '#fff6dc',
  success: isDark ? '#4ade80' : '#16a34a',
  warning: isDark ? '#f5b855' : '#d97706',
  error: isDark ? '#ff8178' : '#dc2626',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const Typography = {
  fontFamily: 'System',
};
