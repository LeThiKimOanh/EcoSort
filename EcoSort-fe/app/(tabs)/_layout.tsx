import { Tabs } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { ReactNode } from "react";
import { Easing, Text, StyleSheet, useWindowDimensions, View } from "react-native";

const TAB_COUNT = 5;

function TabButton({
  focused,
  label,
  width,
  children,
}: {
  focused: boolean;
  label: string;
  width: number;
  children: ReactNode;
}) {
  return (
    <View style={[styles.tabItem, { width }, focused && styles.tabItemActive]}>
      {children}
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={focused ? styles.tabTextActive : styles.tabText}
      >
        {label}
      </Text>
    </View>
  );
}

export default function TabLayout() {
  const { width: screenWidth } = useWindowDimensions();
  const itemWidth = Math.min(72, Math.floor(screenWidth / TAB_COUNT) - 8);

  return (
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        animation: "shift",
        transitionSpec: {
          animation: "timing",
          config: {
            duration: 340,
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          },
        },
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            opacity: current.progress.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [0.72, 1, 0.72],
            }),
            transform: [
              {
                translateX: current.progress.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [-8, 0, 8],
                }),
              },
            ],
          },
        }),
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        tabBarItemStyle: styles.tabBarItem,
        tabBarIconStyle: { width: itemWidth, height: 52 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabButton focused={focused} label="Trang chủ" width={itemWidth}>
              <Feather
                name="home"
                size={18}
                color={focused ? "#0A704F" : "#999"}
              />
            </TabButton>
          ),
        }}
      />
      <Tabs.Screen
        name="scan_home"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabButton focused={focused} label="Quét rác" width={itemWidth}>
              <Ionicons
                name="scan-outline"
                size={20}
                color={focused ? "#0A704F" : "#999"}
              />
            </TabButton>
          ),
        }}
      />
      <Tabs.Screen
        name="collection_post"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabButton focused={focused} label="Bài đăng" width={itemWidth}>
              <Feather
                name="package"
                size={20}
                color={focused ? "#0A704F" : "#999"}
              />
            </TabButton>
          ),
        }}
      />
      <Tabs.Screen
        name="collection_hub"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabButton focused={focused} label="Thu gom" width={itemWidth}>
              <Ionicons
                name="bicycle-outline"
                size={20}
                color={focused ? "#0A704F" : "#999"}
              />
            </TabButton>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabButton focused={focused} label="Cá nhân" width={itemWidth}>
              <Feather
                name="user"
                size={20}
                color={focused ? "#0A704F" : "#999"}
              />
            </TabButton>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 80,
    paddingBottom: 8,
    paddingTop: 8,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    position: "absolute",
    backgroundColor: "#fff",
    borderTopWidth: 0,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -3 },
    shadowRadius: 10,
  },

  tabBarItem: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 0,
  },

  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    borderRadius: 16,
    flexDirection: "column",
  },

  tabItemActive: {
    backgroundColor: "#E4F5ED",
  },

  tabText: {
    fontSize: 10,
    lineHeight: 13,
    color: "#999",
    marginTop: 2,
    fontWeight: "500",
    textAlign: "center",
    width: "100%",
  },

  tabTextActive: {
    fontSize: 10,
    lineHeight: 13,
    color: "#0A704F",
    fontWeight: "700",
    marginTop: 2,
    textAlign: "center",
    width: "100%",
  },
});
