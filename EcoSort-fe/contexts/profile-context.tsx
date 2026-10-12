import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  fetchProfile,
  updateProfileBasic,
  uploadAvatar as uploadAvatarApi,
  verifyContactChange,
} from "@/services/profile.service";
import { fetchUnreadNotificationCount } from "@/services/notification.service";
import { ProfileData } from "@/types/profile";
import { getToken } from "@/utils/storage";

import { PROFILE_MOCK } from "@/constants/profile.mock";

interface ProfileContextValue {
  profile: ProfileData;
  remoteLoaded: boolean;
  isLoading: boolean;
  isDarkMode: boolean;
  unreadNotificationCount: number;
  setIsDarkMode: (nextValue: boolean) => void;
  refreshProfile: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  saveProfile: (payload: Partial<ProfileData>) => Promise<void>;
  uploadAvatar: (localUri: string) => Promise<void>;
  verifyContact: (changeType: "email" | "phone", otp: string) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState<ProfileData>(() => PROFILE_MOCK.user);
  const [remoteLoaded, setRemoteLoaded] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setUnreadNotificationCount(0);
      return;
    }
    try {
      const count = await fetchUnreadNotificationCount();
      setUnreadNotificationCount(count);
    } catch {
      setUnreadNotificationCount(0);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setRemoteLoaded(false);
      setUnreadNotificationCount(0);
      setProfile(PROFILE_MOCK.user);
      return;
    }
    setIsLoading(true);
    try {
      const data = await fetchProfile();
      setProfile(data);
      setRemoteLoaded(true);
      await refreshUnreadCount();
    } catch {
      setRemoteLoaded(false);
    } finally {
      setIsLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const saveProfile = useCallback(
    async (payload: Partial<ProfileData>) => {
      const token = await getToken();
      const body: Parameters<typeof updateProfileBasic>[0] = {};
      if (payload.fullName !== undefined) body.fullName = payload.fullName;
      if (payload.dateOfBirth !== undefined) body.dateOfBirth = payload.dateOfBirth;
      if (payload.district !== undefined) body.district = payload.district;
      if (payload.address !== undefined) body.address = payload.address;

      if (Object.keys(body).length === 0) {
        return;
      }
      if (!token) {
        setProfile((prev) => ({ ...prev, ...payload }));
        return;
      }

      setIsLoading(true);
      try {
        const updated = await updateProfileBasic(body);
        setProfile(updated);
        await refreshUnreadCount();
      } finally {
        setIsLoading(false);
      }
    },
    [refreshUnreadCount]
  );

  const uploadAvatar = useCallback(
    async (localUri: string) => {
      const token = await getToken();
      if (!token) throw new Error("Cần đăng nhập để đổi ảnh đại diện");
      setIsLoading(true);
      try {
        const updated = await uploadAvatarApi(localUri);
        setProfile(updated);
        setRemoteLoaded(true);
        await refreshUnreadCount();
      } finally {
        setIsLoading(false);
      }
    },
    [refreshUnreadCount]
  );

  const verifyContact = useCallback(
    async (changeType: "email" | "phone", otp: string) => {
      setIsLoading(true);
      try {
        const updated = await verifyContactChange(changeType, otp);
        setProfile(updated);
        await refreshUnreadCount();
      } finally {
        setIsLoading(false);
      }
    },
    [refreshUnreadCount]
  );

  const value = useMemo<ProfileContextValue>(
    () => ({
      profile,
      remoteLoaded,
      isLoading,
      isDarkMode,
      unreadNotificationCount,
      setIsDarkMode,
      refreshProfile,
      refreshUnreadCount,
      saveProfile,
      uploadAvatar,
      verifyContact,
    }),
    [
      profile,
      remoteLoaded,
      isLoading,
      isDarkMode,
      unreadNotificationCount,
      refreshProfile,
      refreshUnreadCount,
      saveProfile,
      uploadAvatar,
      verifyContact,
    ]
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

export function useProfileContext() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error("useProfileContext must be used within ProfileProvider");
  }
  return context;
}
