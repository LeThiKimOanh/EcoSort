import { useEffect, useState } from "react";

import {
  subscribeCollectorShareStatus,
  subscribeSharingPosts,
  type CollectorShareStatus,
} from "@/services/collector_location_share";

export function useCollectorShareStatus() {
  const [status, setStatus] = useState<CollectorShareStatus>("off");
  useEffect(() => subscribeCollectorShareStatus(setStatus), []);
  return status;
}

export function useSharingPostIds() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => subscribeSharingPosts(setIds), []);
  return ids;
}
