import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "heroui-native/button";
import { Card } from "heroui-native/card";
import { Input } from "heroui-native/input";
import { Label } from "heroui-native/label";
import { TextField } from "heroui-native/text-field";
import { ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";

import { StackHeader } from "@/components/ui/stack-header";
import { useAppTheme } from "@/theme/use-app-theme";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, spacing } = useAppTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StackHeader
        title={t("profile.title")}
        subtitle={t("profile.subtitle")}
      />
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
            <Card.Title>{t("profile.accountTitle")}</Card.Title>
            <Card.Description>
              {t("profile.accountDescription")}
            </Card.Description>
          </Card.Header>
          <Card.Body className="mb-2">
            <TextField isDisabled>
              <Label>{t("profile.displayNameLabel")}</Label>
              <Input value={t("profile.displayName")} />
            </TextField>
          </Card.Body>
          <Card.Footer className="pt-1">
            <Button variant="secondary" onPress={() => undefined}>
              <Ionicons
                color={colors.defaultForeground}
                name="settings"
                size={18}
              />
              <Button.Label>{t("profile.secondaryAction")}</Button.Label>
            </Button>
          </Card.Footer>
        </Card>
      </ScrollView>
    </View>
  );
}
