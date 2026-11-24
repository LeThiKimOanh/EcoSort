import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";

/** Legacy route: redirect map/nearby deep links to the unified detail screen. */
export default function CollectionPostIdRedirect() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();

  useEffect(() => {
    const postId = Array.isArray(id) ? id[0] : id;
    if (!postId) {
      router.replace("/(tabs)/collection_post");
      return;
    }
    router.replace({
      pathname: "/collection_post_detail",
      params: { id: String(postId) },
    });
  }, [id, router]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F8F9FA",
        }}
      >
        <ActivityIndicator size="large" color="#087653" />
      </View>
    </>
  );
}
