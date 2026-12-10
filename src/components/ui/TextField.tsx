import { ComponentRef, ReactNode, Ref, useState } from 'react';
import { StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { makeStyles, radius, spacing, type, useTheme } from '@/theme';

// What a ref to a TextField points to (has .focus())
export type TextFieldHandle = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  label?: string;
  required?: boolean;
  hint?: string; // small grey text under the field
  error?: string | null; // red text under the field, red border
  invalid?: boolean; // red border only (the message is shown elsewhere)
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  accessory?: ReactNode; // shown inside the box on the right, e.g. a "Σήμερα" button
  ref?: Ref<TextFieldHandle>; // lets a form move the cursor here (e.g. to the first wrong field)
};

// A labelled text box with hint and error text. All forms in the app use it.
export default function TextField({
  label,
  required,
  hint,
  error,
  invalid,
  inputStyle,
  containerStyle,
  accessory,
  ref,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View>
      <TextInput
        ref={ref}
        placeholderTextColor={colors.textFaint}
        // Screen readers read the label, not the placeholder ("π.χ. 001")
        accessibilityLabel={label ? `${label}${required ? ', υποχρεωτικό' : ''}` : undefined}
        accessibilityHint={error || hint || undefined}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.focused,
          error || invalid ? styles.inputError : null,
          accessory ? styles.withAccessory : null,
          inputStyle,
        ]}
      />
      {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
      </View>
      {error ? (
        // Announced by screen readers as soon as it appears
        <Text style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: { marginTop: spacing.md },
  label: { ...type.caption, color: c.textMuted, fontWeight: '600', marginBottom: 6 },
  required: { color: c.danger },
  input: {
    ...type.body,
    color: c.text,
    backgroundColor: c.surface,
    borderRadius: radius.sm + 2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
  },
  focused: { borderColor: c.primary },
  withAccessory: { paddingRight: 96 },
  accessory: { position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center' },
  inputError: { borderColor: c.danger },
  hint: { ...type.caption, color: c.textFaint, marginTop: 4 },
  error: { ...type.caption, color: c.danger, marginTop: 4 },
}));
