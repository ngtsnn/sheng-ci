import { PropsWithChildren } from "react";
import { Text, View, ViewProps } from "react-native";

import { useAppTheme } from "@/theme/use-app-theme";

type CardVariant = "transparent" | "default" | "secondary" | "tertiary";

type CardProps = PropsWithChildren<
  ViewProps & {
    variant?: CardVariant;
  }
>;

function CardRoot({ children, style, variant = "default", ...props }: CardProps) {
  const { colors, radius, spacing } = useAppTheme();

  const backgroundColor = {
    default: colors.surface,
    secondary: colors.backgroundSecondary,
    tertiary: colors.default,
    transparent: "transparent",
  }[variant];

  return (
    <View
      style={[
        {
          backgroundColor,
          borderColor: variant === "transparent" ? "transparent" : colors.border,
          borderRadius: radius.lg,
          borderWidth: 1,
          gap: spacing[4],
          padding: spacing[4],
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}

function CardHeader({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  const { spacing } = useAppTheme();

  return (
    <View style={[{ gap: spacing[1] }, style]} {...props}>
      {children}
    </View>
  );
}

function CardTitle({ children }: PropsWithChildren) {
  const { colors, typography } = useAppTheme();

  return (
    <Text
      selectable
      style={{
        color: colors.foreground,
        fontSize: typography.sizes.lg,
        fontWeight: typography.fontWeights.semibold,
        lineHeight: typography.lineHeights.lg,
      }}
    >
      {children}
    </Text>
  );
}

function CardDescription({ children }: PropsWithChildren) {
  const { colors, typography } = useAppTheme();

  return (
    <Text
      selectable
      style={{
        color: colors.muted,
        fontSize: typography.sizes.sm,
        lineHeight: typography.lineHeights.sm,
      }}
    >
      {children}
    </Text>
  );
}

function CardContent({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  return (
    <View style={style} {...props}>
      {children}
    </View>
  );
}

function CardFooter({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  const { spacing } = useAppTheme();

  return (
    <View style={[{ flexDirection: "row", gap: spacing[3] }, style]} {...props}>
      {children}
    </View>
  );
}

export const Card = Object.assign(CardRoot, {
  Content: CardContent,
  Description: CardDescription,
  Footer: CardFooter,
  Header: CardHeader,
  Title: CardTitle,
});
