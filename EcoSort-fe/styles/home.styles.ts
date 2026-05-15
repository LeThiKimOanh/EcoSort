import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  scrollContent: { paddingTop: 10, paddingBottom: 100 },
  sectionContainer: { paddingHorizontal: 20, marginBottom: 24 },
  headerContainer: { paddingHorizontal: 20, marginBottom: 20 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  logoContainer: { flexDirection: "row", alignItems: "center" },
  logoText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0A704F",
    marginLeft: 8,
  },
  greetingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greetingTextContainer: { flex: 1, paddingRight: 16 },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  welcomeSubtitle: { fontSize: 13, color: "#666", lineHeight: 18 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#E4F5ED",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 48,
    marginHorizontal: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: "#333" },
  sectionTitleSmall: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#888",
    letterSpacing: 1,
    marginBottom: 12,
  },
  guideRow: { flexDirection: "row", justifyContent: "space-between" },
  guideCard: {
    backgroundColor: "#fff",
    width: "48%",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  guideCardTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 6,
  },
  guideCardDesc: { fontSize: 12, color: "#666", lineHeight: 18 },
  aiCard: {
    backgroundColor: "#0A704F",
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    position: "relative",
    overflow: "hidden",
  },
  aiCardBgIcon: { position: "absolute", right: -10, top: 20 },
  aiCardIcon: { marginBottom: 16 },
  aiCardTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  aiCardSubtitle: { color: "#E4F5ED", fontSize: 13 },
  postCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  postCardIcon: { marginBottom: 16 },
  postCardTitle: {
    color: "#0A704F",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  postCardSubtitle: { color: "#666", fontSize: 13 },
  statsContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  statItem: { alignItems: "center", flex: 1 },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 4,
  },
  statLabel: { fontSize: 10, color: "#666", fontWeight: "600" },
  statDivider: { width: 1, height: 30, backgroundColor: "#EAEAEA" },
  progressContainer: { marginTop: 8 },
  progressBarBg: {
    height: 6,
    backgroundColor: "#EAEAEA",
    borderRadius: 3,
    marginBottom: 10,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#66DF98",
    borderRadius: 3,
  },
  progressTextRow: { flexDirection: "row", justifyContent: "space-between" },
  progressText: { fontSize: 12, color: "#666" },
  progressTextDark: { fontSize: 12, fontWeight: "bold", color: "#333" },
  nearbyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitleDark: { fontSize: 18, fontWeight: "bold", color: "#1A1A1A" },
  seeAllText: { fontSize: 14, color: "#0A704F", fontWeight: "600" },
  trashItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  trashInfo: { flex: 1 },
  trashTagRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  tagBlue: {
    backgroundColor: "#E4F0FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  tagTextBlue: { color: "#0066FF", fontSize: 10, fontWeight: "bold" },
  timeText: { fontSize: 11, color: "#999" },
  tipsSection: { marginBottom: 30 },
  tipsScrollContent: { paddingHorizontal: 20, paddingBottom: 10 },
  tipCard: {
    flexDirection: "row",
    width: 280,
    borderRadius: 16,
    padding: 16,
    marginRight: 16,
  },
  tipIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  tipContent: { flex: 1 },
  tipTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginBottom: 6,
  },
  tipDesc: { fontSize: 13, color: "#555", lineHeight: 20 },
  fab: {
    position: "absolute",
    bottom: 90,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#0A704F",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 5,
    elevation: 8,
    zIndex: 999,
  },
  sectionSubTitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },

  seeAllBtn: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },

  trashCard: {
    width: 280,
    backgroundColor: "#fff",
    borderRadius: 24,
    marginRight: 16,
    overflow: "hidden",

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,

    elevation: 4,
  },

  trashImage: {
    width: "100%",
    height: 180,
  },

  typeBadge: {
    position: "absolute",
    top: 14,
    left: 14,

    backgroundColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },

  typeBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "capitalize",
  },

  trashContent: {
    padding: 16,
  },

  trashTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    lineHeight: 22,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  trashLocation: {
    marginLeft: 6,
    color: "#6B7280",
    flex: 1,
    fontSize: 13,
  },

  footerRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  distanceText: {
    marginLeft: 4,
    color: "#2563EB",
    fontWeight: "600",
    fontSize: 12,
  },

  receiveButton: {
    backgroundColor: "#16A34A",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },

  receiveButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },

  emptyText: {
    marginTop: 10,
    color: "#6B7280",
    fontSize: 14,
  },
  tipsHeader: {
    paddingHorizontal: 20,
    marginBottom: 18,
  },

  modernTipCard: {
    width: 260,
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 18,
    marginRight: 16,

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.06,
    shadowRadius: 12,

    elevation: 4,
  },

  tipTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },

  modernTipIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },

  tipBadge: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  tipBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
  },

  modernTipTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 10,
    lineHeight: 24,
  },

  modernTipDesc: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 22,
  },
});

export default styles;
