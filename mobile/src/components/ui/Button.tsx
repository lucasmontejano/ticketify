import { Pressable, Text, ActivityIndicator } from 'react-native';
import * as Haptics from 'expo-haptics';

interface ButtonProps {
  onPress?: () => void;
  children: string;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

const variants = {
  primary: {
    base: 'bg-violet-600 rounded-lg px-6 py-3 items-center justify-center',
    pressed: 'bg-violet-700',
    text: 'text-white font-semibold text-base',
    disabled: 'bg-violet-400',
  },
  secondary: {
    base: 'bg-gray-200 rounded-lg px-6 py-3 items-center justify-center',
    pressed: 'bg-gray-300',
    text: 'text-gray-800 font-semibold text-base',
    disabled: 'bg-gray-100',
  },
  danger: {
    base: 'bg-red-600 rounded-lg px-6 py-3 items-center justify-center',
    pressed: 'bg-red-700',
    text: 'text-white font-semibold text-base',
    disabled: 'bg-red-400',
  },
};

export default function Button({
  onPress,
  children,
  variant = 'primary',
  disabled = false,
  loading = false,
  className = '',
}: ButtonProps) {
  const v = variants[variant];

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      className={`${disabled ? v.disabled : v.base} ${className}`}
      style={({ pressed }) => pressed && !disabled ? { opacity: 0.85 } : {}}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#374151' : '#ffffff'} />
      ) : (
        <Text className={v.text}>{children}</Text>
      )}
    </Pressable>
  );
}
