import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { HeroUINativeProvider } from "heroui-native/provider";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import "../../global.css";
import { AppProvider } from "@/providers/app-provider";
import { theme } from "@sheng-ci/theme";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <AppProvider>
          <NativeTabs
            backgroundColor={theme.light.colors.surface}
            blurEffect="systemMaterial"
            iconColor={{
              default: theme.light.colors.muted,
              selected: theme.light.colors.accent,
            }}
            tintColor={theme.light.colors.accent}
          >
            <NativeTabs.Trigger
              name="(home)"
              contentStyle={{ backgroundColor: theme.light.colors.background }}
            >
              <NativeTabs.Trigger.Icon
                src={{
                  default: (
                    <NativeTabs.Trigger.VectorIcon
                      family={Ionicons}
                      name="home-outline"
                    />
                  ),
                  selected: (
                    <NativeTabs.Trigger.VectorIcon
                      family={Ionicons}
                      name="home"
                    />
                  ),
                }}
              />
              <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>

            <NativeTabs.Trigger
              name="(profile)"
              contentStyle={{ backgroundColor: theme.light.colors.background }}
            >
              <NativeTabs.Trigger.Icon
                src={{
                  default: (
                    <NativeTabs.Trigger.VectorIcon
                      family={Ionicons}
                      name="person-outline"
                    />
                  ),
                  selected: (
                    <NativeTabs.Trigger.VectorIcon
                      family={Ionicons}
                      name="person"
                    />
                  ),
                }}
              />
              <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
          </NativeTabs>
        </AppProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
