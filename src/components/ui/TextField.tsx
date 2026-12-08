import { useState } from 'react';
import { StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { makeStyles, radius, spacing, type, useTheme } from '../../theme';

type Props = TextInputProps & {
  label?: string;
  required?: boolean;
  hint?: string; // small grey text under the field
  error?: string | null; // red text under the field, red border
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

// A labelled text box with hint and error text. All forms in the app use it.
export default function TextField({ label, required, hint, error, inputStyle, containerStyle, onFocus, onBlur, ...input }: Props) {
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
      <TextInput
        placeholderTextColor={colors.textFaint}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, focused && styles.focused, error ? styles.inputError : null, inputStyle]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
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
    borderColor: c.border,
  },
  focused: { borderColor: c.primary },
  inputError: { borderColor: c.danger },
  hint: { ...type.caption, color: c.textFaint, marginTop: 4 },
  error: { ...type.caption, color: c.danger, marginTop: 4 },
}));
