import PointsMapScreen from "@/components/map/PointsMapScreen";
import { useProfileContext } from "@/contexts/profile-context";

import CollectorMapScreen from "./collector_map";

/**
 * Màn "Khám phá trên bản đồ" từ Home, hiển thị theo vai trò:
 * - Người thu gom đã được duyệt: các yêu cầu thu gom của người dân (chấm xanh).
 * - Người dân / người dùng khác: điểm thu gom cố định do admin quản lý (chấm tím).
 */
export default function ExploreMapScreen() {
  const { profile } = useProfileContext();
  const isApprovedCollector =
    profile.role === "collector" && profile.collectorStatus === "approved";

  return isApprovedCollector ? <CollectorMapScreen /> : <PointsMapScreen />;
}
