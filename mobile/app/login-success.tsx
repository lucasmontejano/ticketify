import { useEffect, useRef } from 'react';
import { View, Text, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';

export default function LoginSuccessScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate in: checkmark scales up, then text fades in
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          tension: 60,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Navigate to tabs after delay
    const timer = setTimeout(() => {
      router.replace('/(tabs)');
    }, 1800);

    return () => clearTimeout(timer);
  }, []);

  const firstName = user?.name?.split(' ')[0] || '';

  return (
    <View className="flex-1 bg-violet-600 items-center justify-center px-6">
      <Animated.View
        style={{ transform: [{ scale }], opacity }}
        className="w-24 h-24 rounded-full bg-white/20 items-center justify-center mb-6"
      >
        <Ionicons name="checkmark" size={56} color="#ffffff" />
      </Animated.View>

      <Animated.View style={{ opacity: textOpacity }} className="items-center">
        <Text className="text-3xl font-bold text-white mb-2">
          {firstName ? `Olá, ${firstName}!` : 'Login realizado!'}
        </Text>
        <Text className="text-violet-200 text-base text-center">
          Bem-vindo de volta ao Ticketify
        </Text>
      </Animated.View>
    </View>
  );
}
