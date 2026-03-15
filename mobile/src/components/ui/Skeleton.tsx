import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

export default function Skeleton({ className = '' }: { className?: string }) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <View className={className}>
      <Animated.View
        style={{ opacity, flex: 1, backgroundColor: '#e5e7eb', borderRadius: 8 }}
        className={className}
      />
    </View>
  );
}
