import { StyleSheet } from "react-native";

const colors = {
  surface: "#FFFFFF",
  text: "#243329",
  muted: "#778174",
};

const styles = StyleSheet.create({
  categoryScroll: { paddingRight: 20, gap: 12 },
  categorySeeAll: { flexDirection: "row", alignItems: "center", gap: 4 },
  categorySeeAllText: { color: "#28583D", fontSize: 11, fontWeight: "800" },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 11,
  },
  categoryCardGrid: {
    width: "23.5%",
    minWidth: 72,
    backgroundColor: colors.surface,
    borderRadius: 17,
    padding: 7,
    borderWidth: 1,
    borderColor: "#ECEDE5",
    alignItems: "center",
    marginBottom: 1,
  },
  categoryCard: {
    width: 112,
    backgroundColor: colors.surface,
    borderRadius: 19,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ECEDE5",
  },
  categoryImageWrap: {
    width: "100%",
    height: 84,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 10,
  },
  categoryImageGreen: { backgroundColor: "#E5EDE0" },
  categoryImageCream: { backgroundColor: "#F2EBDD" },
  categoryImage: { width: "100%", height: "100%" },
  categoryName: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "800",
    color: colors.text,
    minHeight: 34,
  },
  categoryCount: { fontSize: 10, color: colors.muted, marginTop: 4 },
});

export default styles;
