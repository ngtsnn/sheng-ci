import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "heroui-native/button";
import { Card } from "heroui-native/card";
import { ScrollView, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { StackHeader } from "@/components/ui/stack-header";
import { useAppTheme } from "@/theme/use-app-theme";

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, spacing, typography } = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StackHeader title={t("home.title")} subtitle={t("home.subtitle")} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          gap: spacing[4],
          padding: spacing[4],
          paddingBottom: spacing[8],
        }}
      >
        <Card>
          <Card.Header>
            <Card.Title>{t("home.cardTitle")}</Card.Title>
            <Card.Description>{t("home.cardDescription")}</Card.Description>
          </Card.Header>
          <Card.Body className="mb-2">
            <Text
              selectable
              style={{
                color: colors.muted,
                fontSize: typography.sizes.sm,
                lineHeight: typography.lineHeights.sm,
              }}
            >
              {t("home.stack")}
            </Text>
          </Card.Body>
          <Card.Footer className="pt-1">
            <Button onPress={() => undefined}>
              <Ionicons
                color={colors.accentForeground}
                name="flash"
                size={18}
              />
              <Button.Label>{t("home.primaryAction")}</Button.Label>
            </Button>
          </Card.Footer>
        </Card>
      </ScrollView>
    </View>
  );
}
