import { StyleSheet } from 'react-native';
import { colors } from '../../shared/theme/colors';

export const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 28,
    minWidth: 72,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.aiAccentSoft,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.aiAccent,
  },
});
