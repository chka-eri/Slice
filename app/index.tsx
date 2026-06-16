import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const STORAGE_KEY = '@Slice:presets';
const SCREEN = Dimensions.get('window');
const WHEEL_SIZE = Math.min(SCREEN.width - 64, 300);

const lightColors: Record<string, string> = {
  bg: '#F8F0F4', surface: 'rgba(255,255,255,0.8)', surfaceBorder: 'rgba(0,0,0,0.06)',
  text: '#2E1A26', textSecondary: '#8B6B7D', primary: '#E63946', primaryLight: '#FF6B6B',
  primaryGlow: 'rgba(230,57,70,0.1)', accent: '#F4A261', accentGlow: 'rgba(244,162,97,0.15)',
  cardShadow: '#E63946', headerBg: '#E63946', inputBg: 'rgba(230,57,70,0.05)',
  white: '#FFFFFF', danger: '#E63946', success: '#2A9D8F',
};

const darkColors: Record<string, string> = {
  bg: '#1A1418', surface: 'rgba(255,255,255,0.06)', surfaceBorder: 'rgba(255,255,255,0.08)',
  text: '#F0E8EC', textSecondary: '#9B8B9D', primary: '#FF6B6B', primaryLight: '#FF8E8E',
  primaryGlow: 'rgba(255,107,107,0.12)', accent: '#F4A261', accentGlow: 'rgba(244,162,97,0.12)',
  cardShadow: '#000000', headerBg: '#B82A30', inputBg: 'rgba(255,255,255,0.05)',
  white: '#FFFFFF', danger: '#FF6B6B', success: '#2A9D8F',
};

const SEGMENT_COLORS = [
  '#E63946', '#F4A261', '#2A9D8F', '#264653', '#6D597A',
  '#B56576', '#0077B6', '#7209B7', '#E9C46A', '#06D6A0',
  '#118AB2', '#EF476F', '#FFD166', '#06D6A0', '#B5179E',
];

function ScaleButton({ onPress, style, children, haptic, ...props }: any) {
  const scale = useSharedValue(1);
  const as = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[as, style]}>
      <Pressable
        onPress={() => { if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(); }}
        onPressIn={() => { scale.value = withSpring(0.92, { damping: 14, stiffness: 250 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 14, stiffness: 250 }); }}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  const [options, setOptions] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [displayText, setDisplayText] = useState('');
  const [presets, setPresets] = useState<string[][]>([]);

  const spinRotation = useSharedValue(0);
  const spinIndex = useRef(0);
  const spinTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((s) => { if (s) setPresets(JSON.parse(s)); });
  }, []);

  const persistPresets = useCallback(async (p: string[][]) => {
    setPresets(p); await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const addOption = () => {
    const t = input.trim();
    if (!t || options.length >= 15) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOptions([...options, t]);
    setInput('');
    setResult(null);
  };

  const removeOption = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOptions(options.filter((_, idx) => idx !== i));
    setResult(null);
  };

  const savePreset = () => {
    if (options.length < 2) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    persistPresets([...presets, [...options]]);
  };

  const loadPreset = (p: string[]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOptions([...p]);
    setResult(null);
  };

  const deletePreset = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    persistPresets(presets.filter((_, idx) => idx !== i));
  };

  const spin = () => {
    if (options.length < 2 || spinning) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSpinning(true);
    setResult(null);

    const winner = Math.floor(Math.random() * options.length);
    const totalSpins = 20 + Math.floor(Math.random() * 10);
    let count = 0;

    spinIndex.current = 0;
    setDisplayText(options[0]);

    spinTimer.current = setInterval(() => {
      count++;
      const idx = count % options.length;
      spinIndex.current = idx;
      setDisplayText(options[idx]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      spinRotation.value = withTiming(count * (360 / options.length), {
        duration: 80,
        easing: Easing.linear,
      });

      if (count >= totalSpins) {
        const finalIdx = winner;
        const extraRotations = 5;
        const finalAngle = extraRotations * 360 + finalIdx * (360 / options.length);
        spinRotation.value = withTiming(finalAngle, {
          duration: 600,
          easing: Easing.out(Easing.cubic),
        });

        setTimeout(() => {
          if (spinTimer.current) clearInterval(spinTimer.current);
          setSpinning(false);
          setResult(options[finalIdx]);
          setDisplayText(options[finalIdx]);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }, 700);
      }
    }, 80);
  };

  useEffect(() => {
    return () => { if (spinTimer.current) clearInterval(spinTimer.current); };
  }, []);

  const wheelAnim = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinRotation.value}deg` }],
  }));

  const s = useMemo(() => ({
    container: { flex: 1, backgroundColor: colors.bg },
    headerSection: {
      backgroundColor: colors.headerBg, paddingTop: 16, paddingBottom: 16, paddingHorizontal: 20,
      borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
      ...Platform.select({ ios: { shadowColor: colors.headerBg, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.35, shadowRadius: 28 }, android: { elevation: 12 } }),
    },
    headerRow: { flexDirection: 'row' as any, alignItems: 'center', gap: 8 },
    headerTitle: { fontSize: 26, fontWeight: '800', color: colors.white, letterSpacing: -0.5 },
    headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 1, fontWeight: '500' },
    headerCircle: { position: 'absolute' as any, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
    inputRow: { flexDirection: 'row' as any, paddingHorizontal: 16, gap: 8, paddingTop: 12 },
    input: {
      flex: 1, borderWidth: 1, borderColor: colors.primaryGlow, borderRadius: 14,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.text,
      backgroundColor: colors.inputBg,
    },
    addBtn: {
      width: 46, height: 46, borderRadius: 14, backgroundColor: colors.primary,
      alignItems: 'center', justifyContent: 'center',
    },
    optionsList: { paddingHorizontal: 16, paddingTop: 8, maxHeight: 160 },
    optionChip: {
      flexDirection: 'row' as any, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12,
      marginBottom: 4, backgroundColor: colors.surface, borderRadius: 12,
      borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    optionText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
    optionIndex: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primaryGlow, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    optionIndexText: { fontSize: 11, fontWeight: '700', color: colors.primary },
    wheelSection: { alignItems: 'center', paddingVertical: 16 },
    wheelOuter: {
      width: WHEEL_SIZE, height: WHEEL_SIZE, borderRadius: WHEEL_SIZE / 2,
      backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.primary,
      justifyContent: 'center', alignItems: 'center',
      overflow: 'hidden' as any,
      ...Platform.select({ ios: { shadowColor: colors.cardShadow, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 32 }, android: { elevation: 10 } }),
    },
    wheelInner: {
      width: WHEEL_SIZE - 6, height: WHEEL_SIZE - 6, borderRadius: (WHEEL_SIZE - 6) / 2,
      overflow: 'hidden' as any,
    },
    segment: {
      position: 'absolute' as any, width: 4, height: (WHEEL_SIZE - 6) / 2,
      borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
      top: 0, left: (WHEEL_SIZE - 6) / 2 - 2,
    },
    wheelCenter: {
      position: 'absolute' as any, width: 60, height: 60, borderRadius: 30,
      backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center',
      ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 8 }, android: { elevation: 6 } }),
    },
    pointer: {
      position: 'absolute' as any, top: -8, width: 0, height: 0,
      borderLeftWidth: 14, borderRightWidth: 14, borderTopWidth: 20,
      borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.primary,
    },
    displayBox: {
      backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.surfaceBorder,
      paddingVertical: 14, paddingHorizontal: 24, marginTop: 12, minHeight: 56,
      alignItems: 'center', justifyContent: 'center',
    },
    displayText: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' as any },
    resultText: { fontSize: 24, fontWeight: '800', color: colors.primary },
    spinBtn: {
      marginTop: 12, backgroundColor: colors.primary, paddingVertical: 16, borderRadius: 16,
      alignItems: 'center', paddingHorizontal: 48,
      ...Platform.select({ ios: { shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 20 }, android: { elevation: 8 } }),
    },
    spinBtnText: { color: colors.white, fontSize: 18, fontWeight: '800', letterSpacing: 1 },
    disabled: { opacity: 0.4 },
    actions: { flexDirection: 'row' as any, gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
    actionBtn: {
      flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
      backgroundColor: colors.primaryGlow,
    },
    actionBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
    presetSection: { paddingHorizontal: 16, paddingBottom: 20 },
    presetChip: {
      flexDirection: 'row' as any, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12,
      marginBottom: 4, backgroundColor: colors.surface, borderRadius: 12,
      borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    presetLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.text },
  }) as Record<string, any>, [colors]);

  const renderSegment = (label: string, i: number, total: number) => {
    const angle = (i / total) * 360;
    return (
      <View
        key={i}
        style={[
          s.segment,
          {
            backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
            transform: [{ rotate: `${angle}deg` }],
            transformOrigin: 'bottom center',
          },
        ]}
      />
    );
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={s.container} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />

        <View style={s.headerSection}>
          <View style={[s.headerCircle, { top: -30, right: -20, width: 120, height: 120 }]} />
          <View style={[s.headerCircle, { bottom: -30, left: -20, width: 140, height: 140 }]} />
          <View style={s.headerRow}>
            <MaterialCommunityIcons name="youtube-subscription" size={22} color={colors.white} />
            <View>
              <Text style={s.headerTitle}>Slice</Text>
              <Text style={s.headerSub}>Let fate decide</Text>
            </View>
          </View>
        </View>

        <View style={s.inputRow}>
          <TextInput
            value={input} onChangeText={(t) => { setInput(t); setResult(null); }}
            placeholder="Add an option..." placeholderTextColor={colors.textSecondary}
            style={s.input} maxLength={40}
            onSubmitEditing={addOption}
          />
          <ScaleButton onPress={addOption} style={s.addBtn} haptic>
            <MaterialCommunityIcons name="plus" size={22} color={colors.white} />
          </ScaleButton>
        </View>

        <View style={s.optionsList}>
          <FlatList
            data={options} horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => i.toString()}
            renderItem={({ item, index }) => (
              <View style={[s.optionChip, { marginRight: 6 }]}>
                <View style={s.optionIndex}>
                  <Text style={s.optionIndexText}>{index + 1}</Text>
                </View>
                <Text style={s.optionText}>{item}</Text>
                <Pressable onPress={() => removeOption(index)} hitSlop={8}>
                  <MaterialCommunityIcons name="close-circle" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            )}
            ListEmptyComponent={
              <Text style={{ color: colors.textSecondary, fontSize: 13, paddingVertical: 12 }}>
                Add at least 2 options to spin
              </Text>
            }
          />
        </View>

        <View style={s.wheelSection}>
          <View style={s.wheelOuter}>
            <Animated.View style={[s.wheelInner, wheelAnim]}>
              {options.map((opt, i) => renderSegment(opt, i, options.length))}
              <View style={s.wheelCenter}>
                <MaterialCommunityIcons name="help" size={28} color={colors.primary} />
              </View>
            </Animated.View>
            <View style={s.pointer} />
          </View>

          <View style={s.displayBox}>
            {result ? (
              <Text style={[s.displayText, s.resultText]}>{result}</Text>
            ) : (
              <Text style={s.displayText}>{spinning ? displayText : options.length >= 2 ? 'Tap SPIN' : 'Add options'}</Text>
            )}
          </View>

          <ScaleButton
            onPress={spin}
            style={[s.spinBtn, (options.length < 2 || spinning) && s.disabled]}
            haptic
          >
            <Text style={s.spinBtnText}>{spinning ? '...' : 'SPIN'}</Text>
          </ScaleButton>
        </View>

        <View style={s.actions}>
          <ScaleButton onPress={savePreset} style={[s.actionBtn, options.length < 2 && s.disabled]} haptic>
            <MaterialCommunityIcons name="content-save-outline" size={16} color={colors.primary} />
            <Text style={s.actionBtnText}>Save List</Text>
          </ScaleButton>
          <ScaleButton onPress={() => { setOptions([]); setResult(null); }} style={[s.actionBtn, options.length === 0 && s.disabled]} haptic>
            <MaterialCommunityIcons name="delete-sweep-outline" size={16} color={colors.primary} />
            <Text style={s.actionBtnText}>Clear All</Text>
          </ScaleButton>
        </View>

        {presets.length > 0 && (
          <View style={s.presetSection}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.5, marginBottom: 6 }}>SAVED LISTS</Text>
            {presets.map((p, i) => (
              <View key={i} style={s.presetChip}>
                <Text style={s.presetLabel}>{p.join(', ').slice(0, 40)}...</Text>
                <Pressable onPress={() => loadPreset(p)} hitSlop={8} style={{ marginRight: 8 }}>
                  <MaterialCommunityIcons name="play-circle-outline" size={20} color={colors.primary} />
                </Pressable>
                <Pressable onPress={() => deletePreset(i)} hitSlop={8}>
                  <MaterialCommunityIcons name="delete-outline" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}
