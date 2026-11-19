import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
    width: "100%",
  },

  heading: {
    marginBottom: 16,
    marginHorizontal: 16,
    paddingHorizontal: 0,
    justifyContent: "flex-start",
  },

  subtitle: {
    fontSize: 11,
    color: "#829487",
    marginTop: 3,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },

  card: {
    width: 190,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    overflow: "hidden",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#EDF1EC",
    shadowColor: "#234B32",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },

  image: {
    width: "100%",
    height: 120,
    backgroundColor: "#EAF3E9",
  },

  content: {
    paddingHorizontal: 11,
    paddingVertical: 12,
    minHeight: 100,
  },

  title: {
    fontSize: 13,
    fontWeight: "700",
    color: "#244632",
    lineHeight: 19,
    marginBottom: 6,
  },

  description: {
    fontSize: 11,
    color: "#7C8D80",
    lineHeight: 16,
  },
});

export default styles;
