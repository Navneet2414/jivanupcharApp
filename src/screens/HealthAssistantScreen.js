import { Feather } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { sendHealthAgentMessages, sendHealthAgentVoice } from '../services/healthAgentService';

const QUICK_PROMPTS = [
  'Mujhe bukhar aur sar dard hai',
  'Best doctor kisse dikhana chahiye?',
  'Kam fees me best doctor kaun rahega?',
  'Pet dard ke liye kya routine rakhu?',
];

function cleanTextForSpeech(text) {
  const raw = String(text || '');
  const hasDevanagari = /[\u0900-\u097F]/.test(raw);
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/₹\s*(\d+)/g, hasDevanagari ? '$1 रुपये' : '$1 rupees')
    .replace(/[*#_`~>★⚠️💚]/g, ' ')
    .replace(/[|·•]+/g, ', ')
    .replace(/-{2,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const voiceCache = {};

async function pickBestVoice(targetLang) {
  if (voiceCache[targetLang] !== undefined) {
    return voiceCache[targetLang];
  }
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!Array.isArray(voices) || voices.length === 0) {
      voiceCache[targetLang] = undefined;
      return undefined;
    }
    const prefix = targetLang.toLowerCase().slice(0, 2);
    const matching = voices.filter((v) =>
      String(v.language || '').toLowerCase().replace('_', '-').startsWith(prefix),
    );
    const exact = matching.filter((v) =>
      String(v.language || '').toLowerCase().replace('_', '-') === targetLang.toLowerCase(),
    );
    const pool = exact.length > 0 ? exact : matching;
    if (pool.length === 0) {
      voiceCache[targetLang] = undefined;
      return undefined;
    }
    const preferred = pool.find((v) =>
      /enhanced|natural|network|neural|google|lekha|rishi|swara|neerja/i.test(`${v.name || ''} ${v.identifier || ''} ${v.quality || ''}`),
    );
    const chosen = (preferred || pool[0]).identifier;
    voiceCache[targetLang] = chosen;
    return chosen;
  } catch {
    return undefined;
  }
}

export default function HealthAssistantScreen({ navigation }) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);

  useEffect(() => {
    return () => {
      Speech.stop();
      if (audioRecorder?.isRecording) {
        audioRecorder.stop().catch(() => {});
      }
    };
  }, [audioRecorder]);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  const speakText = async (text, msgId = null) => {
    const clean = cleanTextForSpeech(text);
    if (!clean) return;
    Speech.stop();
    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {}
    const hasDevanagari = /[\u0900-\u097F]/.test(clean);
    const targetLang = hasDevanagari ? 'hi-IN' : 'en-IN';
    const voiceId = await pickBestVoice(targetLang);
    setSpeakingId(msgId);
    Speech.speak(clean, {
      language: targetLang,
      voice: voiceId,
      pitch: 1.02,
      rate: 0.95,
      onDone: () => setSpeakingId(null),
      onStopped: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  const sendConversation = async (nextHistory) => {
    setSending(true);
    setErrorInfo(null);
    scrollToBottom();
    try {
      const payload = nextHistory.map(({ role, content }) => ({ role, content }));
      const { reply, urgent } = await sendHealthAgentMessages(payload);
      const botId = `assistant-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          role: 'assistant',
          content: reply,
          urgent,
        },
      ]);
      scrollToBottom();
      if (voiceEnabled) {
        speakText(reply, botId);
      }
    } catch (error) {
      setErrorInfo({
        message: error.message || 'Network error. Please try again.',
        pendingHistory: nextHistory,
      });
      scrollToBottom();
    } finally {
      setSending(false);
    }
  };

  const handleSend = (overrideText) => {
    const text = String(overrideText ?? input).trim();
    if (!text || sending || recording) return;
    if (overrideText === undefined) {
      setInput('');
    }
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    sendConversation(nextHistory);
  };

  const toggleVoiceRecording = async () => {
    if (sending) return;

    if (recording) {
      setRecording(false);
      setSending(true);
      setErrorInfo(null);
      try {
        await audioRecorder.stop();
        const uri = audioRecorder.uri;
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
        });

        if (!uri) throw new Error('No audio recorded.');
        const historyPayload = messages.map(({ role, content }) => ({ role, content }));
        const { transcript, reply, urgent } = await sendHealthAgentVoice(historyPayload, uri);
        const userId = `user-${Date.now()}`;
        const botId = `assistant-${Date.now() + 1}`;
        setMessages((prev) => [
          ...prev,
          { id: userId, role: 'user', content: transcript },
          { id: botId, role: 'assistant', content: reply, urgent },
        ]);
        scrollToBottom();
        if (voiceEnabled) {
          speakText(reply, botId);
        }
      } catch (err) {
        setErrorInfo({
          message: err.message || 'Could not process voice message.',
          pendingHistory: null,
        });
      } finally {
        setSending(false);
      }
      return;
    }

    try {
      Speech.stop();
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          isHi ? 'माइक्रोफ़ोन अनुमति चाहिए' : 'Microphone permission needed',
          isHi
            ? 'आवाज़ से सवाल पूछने के लिए सेटिंग्स में जाकर माइक्रोफ़ोन की अनुमति दें।'
            : 'Allow microphone access in Settings to use voice chat.',
          [
            { text: isHi ? 'रद्द करें' : 'Cancel', style: 'cancel' },
            {
              text: isHi ? 'सेटिंग्स खोलें' : 'Open Settings',
              onPress: () => Linking.openSettings().catch(() => {}),
            },
          ],
        );
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setRecording(true);
    } catch (err) {
      Alert.alert(isHi ? 'रिकॉर्डिंग शुरू नहीं हो सकी' : 'Could not start recording', err.message);
    }
  };

  const handleRetry = () => {
    if (!errorInfo?.pendingHistory || sending) return;
    sendConversation(errorInfo.pendingHistory);
  };

  const handleClearChat = () => {
    Speech.stop();
    setSpeakingId(null);
    setMessages([]);
    setErrorInfo(null);
    setInput('');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={8}
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Feather name="arrow-left" size={19} color={Colors.primaryDark} />
          </Pressable>
        ) : null}
        <View style={styles.headerAvatar}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>
            {isHi ? 'जीवन उपचार AI' : 'JivanUpchar AI'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isHi ? 'आपका 24×7 स्वास्थ्य और डॉक्टर मार्गदर्शक' : 'Your 24×7 Health & Doctor Guide'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
          onPress={() => {
            if (voiceEnabled) {
              Speech.stop();
              setSpeakingId(null);
            }
            setVoiceEnabled((v) => !v);
          }}
          style={({ pressed }) => [styles.voiceToggleBtn, voiceEnabled && styles.voiceToggleActive, pressed && styles.pressed]}
        >
          <Feather name={voiceEnabled ? 'volume-2' : 'volume-x'} size={17} color={voiceEnabled ? Colors.primary : Colors.textSecondary} />
        </Pressable>
        {messages.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear chat"
            onPress={handleClearChat}
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
          >
            <Feather name="trash-2" size={15} color={Colors.error} />
            <Text style={styles.clearBtnText}>{isHi ? 'साफ़' : 'Clear'}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.disclaimerBar}>
        <Feather name="info" size={13} color={Colors.primary} />
        <Text style={styles.disclaimerText}>
          {isHi
            ? 'यह जानकारी केवल सामान्य मार्गदर्शन के लिए है, मेडिकल निदान (diagnosis) नहीं।'
            : 'Responses are for general health information only and are not a medical diagnosis.'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.welcomeCard}>
                <View style={styles.botBadge}>
                  <Image
                    source={require('../../assets/logo.png')}
                    style={styles.welcomeLogo}
                    resizeMode="contain"
                  />
                </View>
                <Text style={styles.welcomeTitle}>
                  {isHi ? 'जीवन उपचार में आपका स्वागत है!' : 'Welcome to Jivan Upchar!'}
                </Text>
                <Text style={styles.welcomeDesc}>
                  {isHi
                    ? 'मैं जीवन उपचार AI हूँ। लक्षण, घरेलू देखभाल, या फीस और रेटिंग के आधार पर सही डॉक्टर के बारे में लिखकर या बोलकर पूछें।'
                    : "I'm JivanUpchar AI. Ask about symptoms, daily care, or the best Jivan Upchar doctors by fees and rating."}
                </Text>
              </View>
              <Text style={styles.chipsHeading}>
                {isHi ? 'त्वरित सवाल चुनें:' : 'Try asking:'}
              </Text>
              <View style={styles.chipsWrap}>
                {QUICK_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    accessibilityRole="button"
                    onPress={() => handleSend(prompt)}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                  >
                    <Text style={styles.chipText}>{prompt}</Text>
                    <Feather name="arrow-up-right" size={14} color={Colors.primary} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSpeaking = speakingId === msg.id;
              return (
                <View
                  key={msg.id}
                  style={[styles.bubbleRow, isUser ? styles.userRow : styles.botRow]}
                >
                  <View style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}>
                    {msg.urgent && !isUser ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => navigation.navigate('EmergencyCare')}
                        style={styles.urgentBanner}
                      >
                        <Feather name="alert-triangle" size={15} color={Colors.error} />
                        <Text style={styles.urgentText}>
                          {isHi
                            ? 'आपातकालीन संकेत: तुरंत 108 / नज़दीकी अस्पताल से संपर्क करें'
                            : 'Urgent care advised · Tap for Emergency Care (108)'}
                        </Text>
                      </Pressable>
                    ) : null}
                    <Text style={[styles.bubbleText, isUser ? styles.userText : styles.botText]}>
                      {msg.content}
                    </Text>
                    {!isUser ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => (isSpeaking ? (Speech.stop(), setSpeakingId(null)) : speakText(msg.content, msg.id))}
                        style={styles.speakRow}
                      >
                        <Feather name={isSpeaking ? 'stop-circle' : 'volume-2'} size={13} color={Colors.primary} />
                        <Text style={styles.speakText}>
                          {isSpeaking ? (isHi ? 'रोकें' : 'Stop') : (isHi ? 'सुनें' : 'Listen')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}

          {sending ? (
            <View style={[styles.bubbleRow, styles.botRow]}>
              <View style={[styles.bubble, styles.botBubble, styles.typingBubble]}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text style={styles.typingText}>
                  {isHi ? 'स्वास्थ्य सहायक लिख रहा है…' : 'Health Assistant is typing…'}
                </Text>
              </View>
            </View>
          ) : null}

          {errorInfo ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>{errorInfo.message}</Text>
              {errorInfo.pendingHistory ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={handleRetry}
                  style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
                >
                  <Feather name="refresh-cw" size={14} color="#ffffff" />
                  <Text style={styles.retryBtnText}>{isHi ? 'पुनः प्रयास करें' : 'Retry'}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        {recording ? (
          <View style={styles.recordingBar}>
            <Feather name="mic" size={15} color={Colors.error} />
            <Text style={styles.recordingText}>
              {isHi ? 'सुन रहे हैं… भेजने के लिए माइक फिर दबाएं' : 'Listening… Tap the mic again to send'}
            </Text>
          </View>
        ) : null}

        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, Spacing.sm) }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={recording ? 'Stop and send voice message' : 'Record voice message'}
            disabled={sending}
            onPress={toggleVoiceRecording}
            style={({ pressed }) => [
              styles.micBtn,
              recording && styles.micBtnActive,
              sending && styles.sendBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Feather name={recording ? 'square' : 'mic'} size={18} color={recording ? '#ffffff' : Colors.primary} />
          </Pressable>
          <TextInput
            accessibilityLabel="Ask a health question"
            multiline
            onChangeText={setInput}
            placeholder={isHi ? 'सवाल लिखें या माइक दबाएं…' : 'Type or tap mic to speak…'}
            placeholderTextColor={Colors.textLight}
            style={styles.textInput}
            value={input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            disabled={!input.trim() || sending || recording}
            onPress={() => handleSend()}
            style={({ pressed }) => [
              styles.sendBtn,
              (!input.trim() || sending || recording) && styles.sendBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Feather name="send" size={18} color="#ffffff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  backBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  headerAvatar: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: Colors.border,
    borderRadius: 12,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    overflow: 'hidden',
    width: 38,
  },
  headerLogo: {
    height: 30,
    width: 30,
  },
  headerTextWrap: {
    flex: 1,
    paddingHorizontal: 4,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  voiceToggleBtn: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 10,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  voiceToggleActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  clearBtn: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderColor: Colors.errorBorder,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  clearBtnText: {
    color: Colors.error,
    fontSize: 11,
    fontWeight: '700',
  },
  disclaimerBar: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 7,
  },
  disclaimerText: {
    color: Colors.primaryDark,
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  chatContent: {
    flexGrow: 1,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  welcomeCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    width: '100%',
  },
  botBadge: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: Colors.border,
    borderRadius: 32,
    borderWidth: 1,
    height: 64,
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    overflow: 'hidden',
    width: 64,
  },
  welcomeLogo: {
    height: 52,
    width: 52,
  },
  welcomeTitle: {
    color: Colors.primaryDark,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  welcomeDesc: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  chipsHeading: {
    alignSelf: 'flex-start',
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xl,
  },
  chipsWrap: {
    gap: Spacing.sm,
    width: '100%',
  },
  chip: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  chipText: {
    color: Colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingRight: Spacing.sm,
  },
  bubbleRow: {
    marginBottom: Spacing.sm,
    width: '100%',
  },
  userRow: {
    alignItems: 'flex-end',
  },
  botRow: {
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: 16,
    maxWidth: '86%',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 4,
    borderColor: Colors.border,
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userText: {
    color: '#ffffff',
  },
  botText: {
    color: Colors.text,
  },
  speakRow: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
    paddingTop: 6,
  },
  speakText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  urgentBanner: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderColor: Colors.errorBorder,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginBottom: Spacing.sm,
    padding: Spacing.sm,
  },
  urgentText: {
    color: Colors.error,
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  typingBubble: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  errorCard: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderColor: Colors.errorBorder,
    borderRadius: 14,
    borderWidth: 1,
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    padding: Spacing.md,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    textAlign: 'center',
  },
  retryBtn: {
    alignItems: 'center',
    backgroundColor: Colors.error,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  recordingBar: {
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    borderTopColor: Colors.errorBorder,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 7,
  },
  recordingText: {
    color: Colors.error,
    fontSize: 12,
    fontWeight: '700',
  },
  inputBar: {
    alignItems: 'flex-end',
    backgroundColor: Colors.surface,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  micBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  micBtnActive: {
    backgroundColor: Colors.error,
    borderColor: Colors.error,
  },
  textInput: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1,
    color: Colors.text,
    flex: 1,
    fontSize: 14,
    maxHeight: 110,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  sendBtn: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
});
