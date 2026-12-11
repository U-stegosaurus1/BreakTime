import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';

const COLORS = {
  primary: '#713CE5',
  secondary: '#8B5CF6',
  accent: '#A78BFA',
  background: '#100E19',
  card: '#1B1828',
  input: '#151320',
  textPrimary: '#FFFFFF',
  textSecondary: '#AAA4BD',
  border: '#302A42',
};

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<any>();
  useTheme();
  const [email, setEmail] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { forgotPassword } = useAuthStore();

  const handleReset = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Alert.alert('Missing Email', 'Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(cleanEmail);
      setSent(true);
    } catch (e: any) {
      let msg = 'Unable to send reset instructions. Please check your network and try again.';
      if (e.code === 'auth/user-not-found') {
        msg = 'No account found with this email address. Please check your spelling or sign up.';
      } else if (e.code === 'auth/invalid-email') {
        msg = 'Please enter a valid email address.';
      } else if (e.code === 'auth/too-many-requests') {
        msg = 'Too many requests. Please wait a few moments before trying again.';
      } else if (e.message) {
        msg = e.message;
      }
      Alert.alert('Reset Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back to Sign In navigation */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={18} color={COLORS.textPrimary} />
            <Text style={styles.backText}>Back to Sign In</Text>
          </TouchableOpacity>

          {/* Compact BreakTime emblem */}
          <View style={styles.emblemRow}>
            <LinearGradient
              colors={[COLORS.primary, COLORS.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.emblemBox}
            >
              <Ionicons name="hourglass-outline" size={22} color={COLORS.textPrimary} />
            </LinearGradient>
            <Text style={styles.brandName}>BreakTime</Text>
          </View>

          {!sent ? (
            /* ── Request form ── */
            <View style={styles.card}>
              <Text style={styles.title}>Forgot Password?</Text>
              <Text style={styles.subtitle}>
                Don't worry. Enter your email address and we'll help you reset your password.
              </Text>

              <Text style={styles.inputLabel}>Email Address</Text>
              <View
                style={[
                  styles.inputRow,
                  emailFocused && styles.inputRowFocused,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={emailFocused ? COLORS.accent : COLORS.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textSecondary}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleReset}
                />
              </View>

              <TouchableOpacity
                onPress={handleReset}
                disabled={loading}
                activeOpacity={0.85}
                style={[styles.gradientBtnWrap, loading && styles.disabledBtn]}
              >
                <LinearGradient
                  colors={[COLORS.primary, COLORS.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionBtn}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.textPrimary} />
                  ) : (
                    <Text style={styles.actionBtnText}>Send Reset Link</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            /* ── Success state ── */
            <View style={[styles.card, styles.successCard]}>
              <LinearGradient
                colors={[COLORS.primary, COLORS.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.successIconBadge}
              >
                <Ionicons name="mail-open-outline" size={30} color={COLORS.textPrimary} />
              </LinearGradient>

              <Text style={[styles.title, styles.successTitle]}>Instructions Sent!</Text>
              <Text style={styles.successSub}>
                We've sent password reset instructions to{' '}
                <Text style={styles.boldEmail}>{email.trim()}</Text>.{'\n'}
                Please check your inbox.
              </Text>

              <TouchableOpacity
                onPress={() => navigation.navigate('Login')}
                activeOpacity={0.85}
                style={styles.gradientBtnWrap}
              >
                <LinearGradient
                  colors={[COLORS.primary, COLORS.secondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.actionBtn}
                >
                  <Text style={styles.actionBtnText}>Back to Sign In</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.resendBtn} onPress={() => setSent(false)}>
                <Text style={styles.resendText}>Try another email address</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 20 : 12,
    paddingBottom: 32,
  },

  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 28,
  },
  backText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: COLORS.textPrimary,
    marginLeft: 4,
  },

  emblemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  emblemBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  brandName: {
    fontFamily: 'Poppins-Bold',
    fontSize: 20,
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
  },

  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 24,
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: 24,
  },

  inputLabel: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.input,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 54,
    marginBottom: 22,
  },
  inputRowFocused: {
    borderColor: COLORS.primary,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Poppins-Medium',
    fontSize: 15,
    color: COLORS.textPrimary,
  },

  gradientBtnWrap: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },
  disabledBtn: {
    opacity: 0.7,
  },
  actionBtn: {
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 16,
    color: COLORS.textPrimary,
  },

  successCard: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  successIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successTitle: {
    textAlign: 'center',
  },
  successSub: {
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 28,
  },
  boldEmail: {
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
  },

  resendBtn: {
    marginTop: 16,
    padding: 8,
  },
  resendText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    color: COLORS.accent,
  },
});
