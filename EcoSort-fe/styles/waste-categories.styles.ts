import { StyleSheet } from "react-native";

const categoryStyles = StyleSheet.create({
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  headingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },

  headingIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#E8F7ED",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionSubtitle: {
    fontSize: 11,
    color: "#8A9B8F",
    marginTop: 3,
  },

  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: "#EAF7EF",
  },

  seeAllText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#16834A",
  },

  categoryList: {
    paddingVertical: 4,
    paddingRight: 16,
  },

  categorySeparator: {
    width: 12,
  },

  categoryCard: {
    width: 155,
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#EDF2EE",
    overflow: "hidden",

    shadowColor: "#164A2E",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.07,
    shadowRadius: 9,
    elevation: 3,
  },

  categoryCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },

  categoryImageWrap: {
    height: 120,
    margin: 9,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },

  categoryImage: {
    width: "100%",
    height: "100%",
  },

  categoryIconBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },

  categoryInfo: {
    paddingHorizontal: 12,
    paddingBottom: 13,
  },

  categoryName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#183B29",
    marginBottom: 9,
  },

  categoryBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 5,
  },

  categoryDescription: {
    fontSize: 10,
    color: "#8A9B8F",
    flex: 1,
  },
});

export default categoryStyles;
