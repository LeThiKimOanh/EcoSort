import { useEffect, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

type Props = {
  source: number;
  title?: string;
  subtitle?: string;
  corner?: ReactNode;
};

export default function AuthNatureHero({
  source,
  title,
  subtitle,
  corner,
}: Props) {
  const player = useVideoPlayer(source, (video) => {
    video.loop = true;
    video.muted = true;
    video.play();
  });

  useEffect(() => {
    return () => {
      player.pause();
    };
  }, [player]);

  return (
    <View style={styles.frame}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      {title ? (
        <View
          style={[styles.caption, corner ? styles.captionWithCorner : null]}
          pointerEvents="none"
        >
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
      {corner ? (
        <View style={styles.corner} pointerEvents="none">
          {corner}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 168,
    borderRadius: 22,
    overflow: "hidden",
    marginBottom: 22,
    backgroundColor: "#173C2D",
  },
  caption: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 168,
    zIndex: 2,
    alignItems: "flex-start",
    justifyContent: "center",
    paddingLeft: 22,
    paddingRight: 28,
  },
  captionWithCorner: {
    paddingRight: 78,
  },
  corner: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 3,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    textAlign: "left",
    includeFontPadding: false,
  },
  subtitle: {
    marginTop: 6,
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "400",
    textAlign: "left",
    includeFontPadding: false,
  },
});
