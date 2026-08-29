import { Text, TextInput, TextInputProps, View } from "react-native";

import { useAppTheme } from "@/theme/use-app-theme";

type TextFieldProps = TextInputProps & {
  description?: string;
  error?: string;
  label?: string;
};

export function TextField({
  description,
  error,
  label,
  style,
  ...props
}: TextFieldProps) {
  const { colors, radius, spacing, typography } = useAppTheme();
  const isInvalid = Boolean(error);

  return (
    <View style={{ gap: spacing[1] }}>
      {label ? (
        <Text
          selectable
          style={{
            color: colors.foreground,
            fontSize: typography.sizes.sm,
            fontWeight: typography.fontWeights.medium,
            lineHeight: typography.lineHeights.sm,
          }}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.fieldPlaceholder}
        style={[
          {
            backgroundColor: colors.field,
            borderColor: isInvalid ? colors.danger : colors.border,
            borderRadius: radius.lg,
            borderWidth: 1,
            color: colors.foreground,
            fontSize: typography.sizes.md,
            minHeight: 44,
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[2],
          },
          style,
        ]}
        {...props}
      />
      {error || description ? (
        <Text
          selectable
          style={{
            color: error ? colors.danger : colors.muted,
            fontSize: typography.sizes.xs,
            lineHeight: typography.lineHeights.xs,
          }}
        >
          {error ?? description}
        </Text>
      ) : null}
    </View>
  );
}
