import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { LevelDefinition } from '@/core/types';
import { Palette, Spacing } from '@/constants/theme';

interface LevelPickerProps {
  readonly levels: readonly LevelDefinition[];
  readonly currentId: string;
  /** Ids of levels the player has solved at least once. */
  readonly completedIds: ReadonlySet<string>;
  readonly onSelect: (level: LevelDefinition) => void;
}

/** Segmented control for the bundled levels. */
export function LevelPicker({ levels, currentId, completedIds, onSelect }: LevelPickerProps) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {levels.map((level) => {
        const selected = level.id === currentId;
        const done = completedIds.has(level.id);
        return (
          <Pressable
            key={level.id}
            onPress={() => onSelect(level)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={done ? `${level.name}, solved` : level.name}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              pressed && !selected && styles.optionPressed,
            ]}>
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {level.size}×{level.size}
              {done ? ' ✓' : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    backgroundColor: Palette.well,
    borderRadius: 12,
    padding: Spacing.xs,
    gap: Spacing.xs,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  optionSelected: {
    backgroundColor: Palette.surface,
    boxShadow: '0 1px 3px rgba(59, 47, 42, 0.18)',
  },
  optionPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  labelSelected: {
    color: Palette.text,
  },
});
