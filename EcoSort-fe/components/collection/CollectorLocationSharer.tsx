import { useEffect } from "react";

import { resumeCollectorShare } from "@/services/collector_location_share";

/** Chỉ khôi phục các đơn người thu gom đã bấm Bắt đầu thu gom. */
export default function CollectorLocationSharer() {
  useEffect(() => {
    void resumeCollectorShare();
  }, []);
  return null;
}
