import { Tabs } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { View, Text, StyleSheet } from "react-native";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather
                name="home"
                size={20}
                color={focused ? "#0A704F" : "#999"}
              />
              <Text style={focused ? styles.tabTextActive : styles.tabText}>
                Home
              </Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="scan_home"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Ionicons
                name="scan-outline"
                size={22}
                color={focused ? "#0A704F" : "#999"}
              />
              <Text style={focused ? styles.tabTextActive : styles.tabText}>
                Scan
              </Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="collection_post"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather
                name="package"
                size={22}
                color={focused ? "#0A704F" : "#999"}
              />
              <Text style={focused ? styles.tabTextActive : styles.tabText}>
                Collection
              </Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather
                name="user"
                size={22}
                color={focused ? "#0A704F" : "#999"}
              />
              <Text style={focused ? styles.tabTextActive : styles.tabText}>
                Profile
              </Text>
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
const styles = StyleSheet.create({
  tabBar: {
    height: 80,
    paddingBottom: 10,
    paddingTop: 10,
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

  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    width: 70, // FIX: cố định width để không wrap
    height: 55,
    borderRadius: 16,
    flexDirection: "column",
  },

  tabItemActive: {
    backgroundColor: "#E4F5ED",
    // ❌ không dùng paddingHorizontal nữa (gây vỡ layout)
  },

  tabText: {
    fontSize: 10,
    color: "#999",
    marginTop: 3,
    fontWeight: "500",
    textAlign: "center",
  },

  tabTextActive: {
    fontSize: 10, // giữ same size để không nhảy layout
    color: "#0A704F",
    fontWeight: "700",
    marginTop: 3,
    textAlign: "center",
  },
});
