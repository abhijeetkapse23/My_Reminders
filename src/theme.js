import { Platform } from 'react-native';

export const colors = {
  bg: '#0A0A0D',
  bgRaised: '#101015',
  surface: '#15151B',
  surface2: '#1D1D25',
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.12)',

  text: '#F4F1EA',
  textDim: '#A3A09A',
  textFaint: '#64625D',

  gold: '#D6B370',
  goldBright: '#E9CD94',
  goldDeep: '#9C7A3C',
  goldSoft: 'rgba(214,179,112,0.12)',
  goldLine: 'rgba(214,179,112,0.35)',

  danger: '#E07F6E',
  dangerSoft: 'rgba(224,127,110,0.12)',

  rose: '#D9A3B4',
  roseSoft: 'rgba(217,163,180,0.12)',

  success: '#86BBA0',
  successSoft: 'rgba(134,187,160,0.12)',
};

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
  sansMedium: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'System' }),
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };
