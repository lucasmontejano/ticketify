import { type ReactNode } from 'react';
import { Pressable, type ViewStyle } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';

const AnimatedPressableView = Animated.createAnimatedComponent(Pressable);

interface AnimatedPressableProps {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
  style?: ViewStyle;
  disabled?: boolean;
  scaleDown?: number;
}

export default function AnimatedPressable({
  children,
  onPress,
  className,
  style,
  disabled,
  scaleDown = 0.97,
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressableView
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => { scale.value = withSpring(scaleDown, { damping: 15, stiffness: 300 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 15, stiffness: 300 }); }}
      className={className}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressableView>
  );
}
