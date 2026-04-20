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
                name="tv"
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
    minWidth: 65, 
    height: 55, 
    borderRadius: 16,
  },
  tabItemActive: {
    backgroundColor: "#E4F5ED",
    paddingHorizontal: 12,
  },
  tabText: {
    fontSize: 10,
    color: "#999",
    marginTop: 4,
    fontWeight: "500",
  },
  tabTextActive: {
    fontSize: 11,
    color: "#0A704F",
    fontWeight: "700",
    marginTop: 2,
  },
});
