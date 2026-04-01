import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: W } = Dimensions.get('window');

const PAGES = [
  {
    key: 'ai-scan',
    title: 'Nhận diện rác thông minh',
    subtitle: 'Ứng dụng AI phân tích hình ảnh giúp bạn phân loại chính xác rác tái chế và rác sinh hoạt.',
    image: require('@/assets/images/onboarding-1.png'),
    cta: 'Tiếp theo',
    cutout: 'bottom-right',
  },
  {
    key: 'handover',
    title: 'Kết nối thu gom dễ dàng',
    subtitle: 'Gửi yêu cầu thu gom rác tái chế của bạn đến những người thu mua gần nhất một cách nhanh chóng.',
    image: require('@/assets/images/onboarding-2.png'),
    cta: 'Tiếp theo',
    cutout: 'bottom-right',
  },
  {
    key: 'rewards',
    title: 'Kinh tế tuần hoàn',
    subtitle: 'Phân loại đúng cách, tái chế hiệu quả, góp phần bảo vệ môi trường và hướng tới phát triển bền vững.',
    image: require('@/assets/images/onboarding-3.png'),
    cta: 'Bắt đầu',
    cutout: 'top-left',
  },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [showSplash, setShowSplash] = useState(true);
  const splashOpacity = useSharedValue(1);

  const scrollX = useSharedValue(0);
  const listRef = useRef<Animated.FlatList<any>>(null);
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      splashOpacity.value = withTiming(0, { duration: 600 }, () => {});
      setTimeout(() => setShowSplash(false), 650);
    }, 2000);
    return () => clearTimeout(t);
  }, []);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const splashStyle = useAnimatedStyle(() => ({
    opacity: splashOpacity.value,
  }));

  const goNext = () => {
    if (pageIndex < PAGES.length - 1) {
      listRef.current?.scrollToOffset({ offset: (pageIndex + 1) * W, animated: true });
    } else {
      router.replace('/(auth)/login');
    }
  };

  const goPrev = () => {
    if (pageIndex > 0) {
      listRef.current?.scrollToOffset({ offset: (pageIndex - 1) * W, animated: true });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={[styles.main, { paddingTop: Math.max(insets.top, 20) }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoAndTitle}>
            <View style={styles.logoIconHeader}>
              <View style={[styles.logoWing, { transform: [{ rotate: '45deg' }], left: 0 }]} />
              <View style={[styles.logoWing, { transform: [{ rotate: '-45deg' }], right: 0 }]} />
            </View>
            <Text style={styles.headerTitle}>EcoSoft</Text>
          </View>
          <Pressable onPress={() => router.replace('/(auth)/login')} hitSlop={15} style={styles.skipBtn}>
            <Text style={styles.skipText}>Bỏ qua</Text>
          </Pressable>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          {PAGES.map((_, i) => {
            const isActive = i <= pageIndex;
            return (
              <View key={i} style={[styles.progressSegment, { backgroundColor: isActive ? '#2ED17B' : '#E8ECEF' }]} />
            );
          })}
        </View>

        {/* Carousel */}
        <Animated.FlatList
          ref={listRef}
          data={PAGES}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / W);
            setPageIndex(idx);
          }}
          keyExtractor={(item) => item.key}
          renderItem={({ item, index }) => (
            <OnboardingItem item={item} index={index} scrollX={scrollX} />
          )}
        />

        {/* Bottom Navigation */}
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          {pageIndex > 0 ? (
             <Pressable onPress={goPrev} style={styles.prevBtn}>
               <Text style={styles.prevBtnText}>Trước</Text>
             </Pressable>
          ) : (
             <View style={{ flex: 1 }} />
          )}
          <Pressable onPress={goNext} style={styles.nextBtn}>
            <Text style={styles.nextBtnText}>{PAGES[pageIndex].cta}</Text>
          </Pressable>
        </View>
      </View>

      {/* Splash Overlay */}
      <Animated.View style={[styles.splashOverlay, splashStyle]} pointerEvents={showSplash ? 'auto' : 'none'}>
        <StatusBar style="light" />
        <View style={styles.splashContent}>
          <View style={styles.splashIcon}>
            <View style={[styles.splashWing, { transform: [{ rotate: '45deg' }], left: -14 }]} />
            <View style={[styles.splashWing, { transform: [{ rotate: '-45deg' }], right: -14 }]} />
          </View>
          <Text style={styles.splashTitle}>EcoSoft</Text>
        </View>
      </Animated.View>
    </View>
  );
}

function OnboardingItem({ item, index, scrollX }: { item: typeof PAGES[0]; index: number; scrollX: any }) {
  const animatedImageStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const scale = interpolate(scrollX.value, inputRange, [0.85, 1, 0.85], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.5, 1, 0.5], Extrapolation.CLAMP);
    return { transform: [{ scale }], opacity };
  });

  const animatedTextStyle = useAnimatedStyle(() => {
    const inputRange = [(index - 1) * W, index * W, (index + 1) * W];
    const translateY = interpolate(scrollX.value, inputRange, [40, 0, 40], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0, 1, 0], Extrapolation.CLAMP);
    return { transform: [{ translateY }], opacity };
  });

  return (
    <View style={{ width: W, paddingHorizontal: 24, paddingVertical: 10 }}>
      <Animated.View style={[styles.imageShape, animatedImageStyle]}>
        <Image source={item.image} style={styles.heroImage} contentFit="cover" />
        {item.cutout === 'bottom-right' && (
          <View style={styles.cutoutCornerBottomRight} />
        )}
        {item.cutout === 'top-left' && (
          <View style={styles.cutoutCornerTopLeft} />
        )}
      </Animated.View>
      
      <Animated.View style={[styles.textContainer, animatedTextStyle]}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.subtitle}>{item.subtitle}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  main: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 24, 
    marginBottom: 20 
  },
  logoAndTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logoIconHeader: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' },
  logoWing: { width: 8, height: 16, backgroundColor: '#2ED17B', borderRadius: 4, position: 'absolute' },
  headerTitle: { fontWeight: '800', fontSize: 18, color: '#1B1E21' },
  skipBtn: { borderWidth: 1, borderColor: '#E8ECEF', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  skipText: { fontSize: 14, color: '#1B1E21', fontWeight: 'bold' },
  
  progressContainer: { flexDirection: 'row', paddingHorizontal: 24, gap: 8, marginBottom: 30 },
  progressSegment: { flex: 1, height: 6, borderRadius: 4 },
  
  imageShape: { 
    width: '100%', 
    aspectRatio: 1.15, 
    backgroundColor: '#F7F9FA', 
    borderRadius: 32,
    overflow: 'hidden', 
    marginBottom: 40 
  },
  heroImage: { width: '100%', height: '100%' },
  cutoutCornerBottomRight: { 
    position: 'absolute', 
    bottom: -25, 
    right: -25, 
    width: 80, 
    height: 80, 
    backgroundColor: '#FFFFFF', 
    borderRadius: 30 
  },
  cutoutCornerTopLeft: {
    position: 'absolute', 
    top: -25, 
    left: -25, 
    width: 80, 
    height: 80, 
    backgroundColor: '#FFFFFF', 
    borderRadius: 30 
  },
  
  textContainer: { alignItems: 'center', paddingHorizontal: 12 },
  title: { fontSize: 26, fontWeight: '800', color: '#1B1E21', textAlign: 'center', marginBottom: 16, lineHeight: 32 },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 24 },
  
  footer: { flexDirection: 'row', paddingHorizontal: 24, paddingTop: 10, gap: 16, alignItems: 'center' },
  prevBtn: { 
    flex: 1, 
    height: 52, 
    borderRadius: 26, 
    borderWidth: 1.5, 
    borderColor: '#E8ECEF', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  prevBtnText: { color: '#1B1E21', fontSize: 16, fontWeight: 'bold' },
  nextBtn: { 
    flex: 1.5, 
    height: 52, 
    borderRadius: 26, 
    backgroundColor: '#2ED17B', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  nextBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },

  splashOverlay: { 
    ...StyleSheet.absoluteFillObject, 
    backgroundColor: '#2ED17B', 
    justifyContent: 'center', 
    alignItems: 'center', 
    zIndex: 100 
  },
  splashContent: { alignItems: 'center' },
  splashIcon: { 
    width: 80, 
    height: 80, 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  splashWing: { 
    width: 32, 
    height: 54, 
    backgroundColor: '#FFF', 
    borderRadius: 16, 
    position: 'absolute' 
  },
  splashTitle: { color: '#FFF', fontSize: 40, fontWeight: '900' }
});
