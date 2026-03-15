import { useCallback, useMemo, type ReactNode } from 'react';
import { View, Text, Pressable } from 'react-native';
import GorhomBottomSheet, { BottomSheetBackdrop, type BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';

interface BottomSheetProps {
  sheetRef: React.RefObject<GorhomBottomSheet | null>;
  title?: string;
  snapPoints?: (string | number)[];
  children: ReactNode;
  onClose?: () => void;
}

export default function BottomSheet({
  sheetRef,
  title,
  snapPoints: customSnapPoints,
  children,
  onClose,
}: BottomSheetProps) {
  const snapPoints = useMemo(() => customSnapPoints || ['50%', '80%'], [customSnapPoints]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    []
  );

  return (
    <GorhomBottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onChange={(index) => {
        if (index === -1) onClose?.();
      }}
      backgroundStyle={{
        backgroundColor: '#ffffff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
      }}
      handleIndicatorStyle={{ backgroundColor: '#d1d5db', width: 40 }}
    >
      {title && (
        <View className="flex-row items-center justify-between px-5 pb-3 border-b border-gray-100">
          <Text className="text-lg font-bold text-gray-900">{title}</Text>
          <Pressable onPress={() => sheetRef.current?.close()}>
            <Ionicons name="close" size={24} color="#6b7280" />
          </Pressable>
        </View>
      )}
      <View className="px-5 pt-4 flex-1">
        {children}
      </View>
    </GorhomBottomSheet>
  );
}
