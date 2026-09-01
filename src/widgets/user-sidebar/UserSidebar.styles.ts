import { StyleSheet } from 'react-native';
import { colors } from '../../shared/theme/colors';

export const styles = StyleSheet.create({
  trigger: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebar: {
    width: 280,
    height: '100%',
    backgroundColor: colors.surface,
  },
  sidebarContent: {
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  dismissArea: {
    flex: 1,
  },
  avatarLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarLargeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  displayName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 32,
  },
  usageSection: {
    marginBottom: 24,
  },
  usageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  usageTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  usageLine: {
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  usageHelpButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  usageHelpButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  languageLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  languageOptions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  languageOption: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  languageOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  languageOptionText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  languageOptionTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.danger,
    alignItems: 'center',
  },
  signOutButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.danger,
  },
});
