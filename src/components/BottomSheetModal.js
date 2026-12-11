import { Feather } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Colors, Spacing } from '../constants/theme';

export default function BottomSheetModal({
  visible,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close modal',
  maxHeight = '80%',
  scrollOffsetRef,
  children,
}) {
  const translateY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
    }
  }, [translateY, visible]);

  const closeImmediately = () => {
    onCloseRef.current?.();
  };

  const animateClose = () => {
    Animated.timing(translateY, {
      toValue: 500,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      onCloseRef.current?.();
    });
  };

  const handlePanMove = (_, gestureState) => {
    if (gestureState.dy > 0) {
      translateY.setValue(gestureState.dy);
    }
  };

  const handlePanRelease = (_, gestureState) => {
    if (gestureState.dy > 70 || gestureState.vy > 0.45) {
      animateClose();
    } else {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        bounciness: 4,
      }).start();
    }
  };

  const headerPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: handlePanMove,
      onPanResponderRelease: handlePanRelease,
      onPanResponderTerminate: handlePanRelease,
    }),
  ).current;

  const cardPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, g) => {
        const listScrolled = (scrollOffsetRef?.current ?? 0) > 2;
        if (listScrolled) return false;
        return g.dy > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2;
      },
      onPanResponderMove: handlePanMove,
      onPanResponderRelease: handlePanRelease,
      onPanResponderTerminate: handlePanRelease,
    }),
  ).current;

  return (
    <Modal
      animationType="slide"
      onRequestClose={closeImmediately}
      transparent
      visible={visible}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel={closeLabel}
          onPress={closeImmediately}
          style={styles.backdrop}
        />
        <Animated.View
          {...cardPanResponder.panHandlers}
          style={[styles.modalCard, { maxHeight, transform: [{ translateY }] }]}
        >
          <View {...headerPanResponder.panHandlers} style={styles.dragZone}>
            <View style={styles.dragHandle} />
            <View style={styles.modalHeader}>
              <View style={styles.headerText}>
                <Text style={styles.modalTitle}>{title}</Text>
                {subtitle ? <Text style={styles.modalSubtitle}>{subtitle}</Text> : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
                hitSlop={8}
                onPress={closeImmediately}
                style={styles.closeButton}
              >
                <Feather name="x" size={20} color={Colors.text} />
              </Pressable>
            </View>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  dragZone: {
    paddingTop: Spacing.xs,
  },
  dragHandle: {
    alignSelf: 'center',
    backgroundColor: Colors.border,
    borderRadius: 999,
    height: 5,
    marginBottom: Spacing.sm,
    width: 48,
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  headerText: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
});
