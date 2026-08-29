import { ActivityIndicator, Pressable, PressableProps, Text } from "react-native";

import { useAppTheme } from "@/theme/use-app-theme";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "outline"
  | "ghost"
  | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = Omit<PressableProps, "children" | "disabled"> & {
  children: string;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  isPending?: boolean;
  size?: ButtonSize;
  variant?: ButtonVariant;
};

export function Button({
  children,
  disabled,
  fullWidth,
  icon,
  isPending,
  size = "md",
  style,
  variant = "primary",
  ...props
}: ButtonProps) {
  const { colors, radius, spacing, typography } = useAppTheme();
  const isDisabled = disabled || isPending;

  const variantStyle = {
    danger: {
      backgroundColor: colors.danger,
      borderColor: colors.danger,
      color: colors.dangerForeground,
    },
    ghost: {
      backgroundColor: "transparent",
      borderColor: "transparent",
      color: colors.foreground,
    },
    outline: {
      backgroundColor: "transparent",
      borderColor: colors.border,
      color: colors.foreground,
    },
    primary: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
      color: colors.accentForeground,
    },
    secondary: {
      backgroundColor: colors.default,
      borderColor: colors.default,
      color: colors.defaultForeground,
    },
    tertiary: {
      backgroundColor: colors.surface,
      borderColor: colors.separator,
      color: colors.surfaceForeground,
    },
  }[variant];

  const sizeStyle = {
    lg: { height: 48, paddingHorizontal: spacing[5] },
    md: { height: 42, paddingHorizontal: spacing[4] },
    sm: { height: 34, paddingHorizontal: spacing[3] },
  }[size];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={(state) => [
        {
          alignItems: "center",
          alignSelf: fullWidth ? "stretch" : "flex-start",
          backgroundColor: variantStyle.backgroundColor,
          borderColor: variantStyle.borderColor,
          borderRadius: radius.lg,
          borderWidth: 1,
          flexDirection: "row",
          gap: spacing[2],
          height: sizeStyle.height,
          justifyContent: "center",
          opacity: isDisabled ? 0.5 : state.pressed ? 0.86 : 1,
          paddingHorizontal: sizeStyle.paddingHorizontal,
        },
        typeof style === "function" ? style(state) : style,
      ]}
      {...props}
    >
      {isPending ? <ActivityIndicator color={variantStyle.color} size="small" /> : icon}
      <Text
        style={{
          color: variantStyle.color,
          fontSize: typography.sizes.sm,
          fontWeight: typography.fontWeights.semibold,
          lineHeight: typography.lineHeights.sm,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}
