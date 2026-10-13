import type { ComponentProps } from 'react';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const SPACE_GLYPH: IconName = 'wardrobe-outline';
const ITEM_GLYPH: IconName = 'shape-outline';

/**
 * Icons that represent the two core entities: a space (wardrobe) and an item
 * (shape). `fontSize` in the passed style becomes the icon size and `color`
 * (default: brand primary) the tint; the rest (margins, opacity) is forwarded.
 */
function EntityIcon({
  name,
  style,
  testID,
}: {
  name: IconName;
  style?: StyleProp<TextStyle>;
  testID?: string;
}) {
  const { fontSize, color, ...rest } = StyleSheet.flatten(style) ?? {};
  return (
    <MaterialCommunityIcons
      name={name}
      size={fontSize ?? 20}
      color={color ?? colors.primary}
      style={rest}
      testID={testID}
    />
  );
}

export function SpaceIcon({ style, parent = false }: { style?: StyleProp<TextStyle>; parent?: boolean }) {
  return <EntityIcon name={SPACE_GLYPH} style={style} testID={parent ? 'space-parent-icon' : undefined} />;
}

export function ItemIcon({ style }: { style?: StyleProp<TextStyle> }) {
  return <EntityIcon name={ITEM_GLYPH} style={style} />;
}
