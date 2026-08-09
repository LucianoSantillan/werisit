import { Text, StyleSheet, StyleProp, TextStyle } from 'react-native';
import { getHighlightedSegments } from '../utils/stringUtils';
import { colors } from '../theme/colors';

interface HighlightedTextProps {
  text: string;
  searchQuery: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
}

export function HighlightedText({
  text,
  searchQuery,
  style,
  numberOfLines,
  ellipsizeMode,
}: HighlightedTextProps) {
  const segments = getHighlightedSegments(text, searchQuery);

  return (
    <Text style={style} numberOfLines={numberOfLines} ellipsizeMode={ellipsizeMode}>
      {segments.map((segment, index) => {
        let segmentStyle: TextStyle | undefined;

        if (segment.highlightType === 'full') {
          segmentStyle = styles.fullMatch;
        } else if (segment.highlightType === 'partial') {
          segmentStyle = styles.partialMatch;
        }

        return (
          <Text key={index} style={segmentStyle}>
            {segment.text}
          </Text>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  fullMatch: {
    backgroundColor: colors.highlightExact,
  },
  partialMatch: {
    backgroundColor: colors.highlightPartial,
  },
});
