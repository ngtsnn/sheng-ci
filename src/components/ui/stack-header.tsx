import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/theme/use-app-theme";

type StackHeaderProps = {
  right?: React.ReactNode;
  subtitle?: string;
  title: string;
};

export function StackHeader({ right, subtitle, title }: StackHeaderProps) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography } = useAppTheme();

  return (
    <View
      style={{
        backgroundColor: colors.background,
        borderBottomColor: colors.separator,
        borderBottomWidth: 1,
        gap: spacing[1],
        paddingBottom: spacing[3],
        paddingHorizontal: spacing[4],
        paddingTop: insets.top + spacing[3],
      }}
    >
      <View
        style={{
          alignItems: "center",
          flexDirection: "row",
          gap: spacing[3],
          justifyContent: "space-between",
        }}
      >
        <Text
          selectable
          style={{
            color: colors.foreground,
            flex: 1,
            fontSize: typography.sizes.xl,
            fontWeight: typography.fontWeights.bold,
            lineHeight: typography.lineHeights.xl,
          }}
        >
          {title}
        </Text>
        {right}
      </View>
      {subtitle ? (
        <Text
          selectable
          style={{
            color: colors.muted,
            fontSize: typography.sizes.sm,
            lineHeight: typography.lineHeights.sm,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
