import { Image, Text, TouchableOpacity, View } from 'react-native';
import { SpaceIcon } from '../../shared/components/EntityIcons';
import { styles } from './MoveItemModal.styles';

export interface SpaceTreeRowProps {
  name: string;
  /** Shown under the name; omitted for the Home row. */
  visibleId?: string;
  /** Local URI of the space photo. Without it a placeholder is shown. */
  imageUri?: string;
  isHome?: boolean;
  depth?: number;
  hasChildren?: boolean;
  isExpanded?: boolean;
  /** Dims the row (current location or invalid destination). */
  dimmed?: boolean;
  /** Already-translated pills shown at the end of the row. */
  badges?: string[];
  onPress: () => void;
  onToggle?: () => void;
}

export function SpaceTreeRow({
  name,
  visibleId,
  imageUri,
  isHome = false,
  depth = 0,
  hasChildren = false,
  isExpanded = false,
  dimmed = false,
  badges = [],
  onPress,
  onToggle,
}: SpaceTreeRowProps) {
  return (
    <TouchableOpacity
      style={[styles.spaceTreeItem, { paddingLeft: 8 + depth * 20 }, dimmed && styles.spaceTreeItemCurrent]}
      onPress={onPress}
      testID="space-tree-row"
    >
      <View style={styles.spaceTreeItemContent}>
        {hasChildren ? (
          <TouchableOpacity onPress={onToggle} style={styles.expandButton} testID="space-tree-row-toggle">
            <Text style={styles.expandIcon}>{isExpanded ? '▼' : '▶'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.expandButton} />
        )}
        <View style={styles.thumbnail}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.thumbnailImage} testID="space-tree-row-image" />
          ) : isHome ? (
            <Text style={styles.thumbnailEmoji}>🏠</Text>
          ) : (
            <SpaceIcon style={styles.thumbnailIcon} />
          )}
        </View>
        <View style={styles.spaceNameContainer}>
          <Text style={[styles.spaceTreeName, dimmed && styles.spaceTreeNameCurrent]} numberOfLines={1}>
            {name}
          </Text>
          {visibleId ? <Text style={styles.spaceTreeId}>({visibleId})</Text> : null}
        </View>
        {badges.map(label => (
          <Text key={label} style={styles.currentBadge}>
            {label}
          </Text>
        ))}
      </View>
    </TouchableOpacity>
  );
}
