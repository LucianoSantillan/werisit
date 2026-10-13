import type { ComponentProps } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { LIST_LAYOUTS, type ListLayout } from '../../../shared/lib/list-layout';
import { colors } from '../../../shared/theme/colors';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const LAYOUT_ICONS: Record<ListLayout, IconName> = {
  compact: 'view-headline',
  large: 'view-agenda-outline',
  grid: 'view-grid-outline',
};

interface ListLayoutToggleProps {
  layout: ListLayout;
  onChange: (layout: ListLayout) => void;
}

export function ListLayoutToggle({ layout, onChange }: ListLayoutToggleProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.container} accessibilityRole="radiogroup" accessibilityLabel={t('listLayout.label')}>
      {LIST_LAYOUTS.map((option) => {
        const selected = option === layout;
        return (
          <TouchableOpacity
            key={option}
            style={[styles.option, selected && styles.optionSelected]}
            onPress={() => onChange(option)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={t(`listLayout.${option}`)}
            testID={`list-layout-${option}`}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={LAYOUT_ICONS[option]}
              size={20}
              color={selected ? '#fff' : colors.textMuted}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 2,
  },
  option: {
    width: 36,
    height: 30,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionSelected: {
    backgroundColor: colors.primary,
  },
});
