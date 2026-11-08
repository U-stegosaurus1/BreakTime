import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { colors, isDarkMode } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  const { login, googleLogin, demoLogin } = useAuthStore();

  const getFriendlyErrorMessage = (e: any): string => {
    const code = e?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please verify your details or use "Forgot?" to reset your password.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact support.';
      case 'auth/too-many-requests':
        return 'Too many failed login attempts. Access is temporarily locked. Please wait a moment or reset your password.';
      case 'auth/network-request-failed':
        return 'Network connection error. Please verify your internet connection and try again.';
      default:
        return e?.message?.replace(/^Firebase:\s*/, '') || 'Unable to sign in. Please verify your details and try again.';
    }
  };

  async function handleLogin() {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    try {
      await login(cleanEmail, password);
    } catch (e: any) {
      Alert.alert('Sign In Failed', getFriendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: isDarkMode ? '#0F0D17' : '#F6F5FC' }]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={isDarkMode ? '#0F0D17' : '#F6F5FC'}
      />

      {/* Decorative ambient background glows */}
      <View style={styles.ambientTopGlow} pointerEvents="none">
        <LinearGradient
          colors={
            isDarkMode
              ? ['rgba(108, 58, 224, 0.28)', 'rgba(108, 58, 224, 0.05)', 'transparent']
              : ['rgba(108, 58, 224, 0.16)', 'rgba(139, 92, 246, 0.06)', 'transparent']
          }
          style={StyleSheet.absoluteFill}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── BRAND LOGO & WELCOME HEADER ── */}
          <View style={styles.headerArea}>
            <View style={[styles.logoBadgeContainer, { backgroundColor: isDarkMode ? '#1E1B2E' : '#FFFFFF' }]}>
              <BreakTimeLogo size={32} />
            </View>

            <Text style={[styles.title, { color: isDarkMode ? '#F0EDFF' : '#6C3AE0' }]}>
              Welcome Back!
            </Text>
            <Text style={[styles.subtitle, { color: isDarkMode ? '#9890B8' : '#9890B8' }]}>
              Login to continue your journey
            </Text>
          </View>

          {/* ── SEGMENTED AUTH SWITCHER ── */}
          <View style={[styles.tabSwitcher, { backgroundColor: isDarkMode ? '#1E1B2E' : '#EAE6F7' }]}>
            <TouchableOpacity style={styles.tabActive} activeOpacity={0.9}>
              <Text style={styles.tabActiveText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.tabInactive}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={[styles.tabInactiveText, { color: isDarkMode ? '#A59FC2' : '#736B91' }]}>
                Create Account
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── CARD FORM ── */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: isDarkMode ? '#171424' : '#FFFFFF',
                borderColor: isDarkMode ? '#2D2746' : '#ECE8F8',
              },
            ]}
          >
            {/* Email Field */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.inputLabel, { color: isDarkMode ? '#D4CEEE' : '#494268' }]}>
                Email Address
              </Text>
              <View
                style={[
                  styles.inputRow,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#F9F8FE',
                    borderColor:
                      focusedField === 'email'
                        ? '#6C3AE0'
                        : isDarkMode
                        ? '#2F294C'
                        : '#E4DFFA',
                  },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={focusedField === 'email' ? '#6C3AE0' : '#9890B8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: isDarkMode ? '#F0EDFF' : '#1A1A2E' }]}
                  placeholder="name@example.com"
                  placeholderTextColor={isDarkMode ? '#6C658E' : '#B8B2D1'}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="next"
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
                {email.length > 0 && (
                  <TouchableOpacity onPress={() => setEmail('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={18} color="#9890B8" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.fieldWrapper}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: isDarkMode ? '#D4CEEE' : '#494268' }]}>
                  Password
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('ForgotPassword')}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.forgotInlineText}>Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.inputRow,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#F9F8FE',
                    borderColor:
                      focusedField === 'password'
                        ? '#6C3AE0'
                        : isDarkMode
                        ? '#2F294C'
                        : '#E4DFFA',
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={focusedField === 'password' ? '#6C3AE0' : '#9890B8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: isDarkMode ? '#F0EDFF' : '#1A1A2E' }]}
                  placeholder="Enter your password"
                  placeholderTextColor={isDarkMode ? '#6C658E' : '#B8B2D1'}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#9890B8"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary Sign In Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleLogin}
              disabled={isLoading}
              style={[styles.signInBtnContainer, isLoading && styles.btnDisabled]}
            >
              <LinearGradient
                colors={['#6C3AE0', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.signInBtnGradient}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.btnRow}>
                    <Text style={styles.signInBtnText}>Sign In</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Instant Demo Login Button */}
            <TouchableOpacity
              style={[
                styles.demoBtn,
                {
                  backgroundColor: isDarkMode ? 'rgba(108, 58, 224, 0.18)' : '#F2EEFC',
                  borderColor: isDarkMode ? 'rgba(108, 58, 224, 0.35)' : '#E3DAFA',
                },
              ]}
              activeOpacity={0.8}
              onPress={() => demoLogin()}
            >
              <View style={styles.demoIconPill}>
                <Ionicons name="flash" size={14} color="#6C3AE0" />
              </View>
              <Text style={styles.demoBtnText}>Instant Demo Login (1-Tap)</Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: isDarkMode ? '#2D2746' : '#EDE8F8' }]} />
              <Text style={[styles.dividerText, { color: isDarkMode ? '#8E86AB' : '#9B94B8' }]}>
                or continue with
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: isDarkMode ? '#2D2746' : '#EDE8F8' }]} />
            </View>

            {/* Social Logins */}
            <View style={styles.socialRow}>
              {/* Google */}
              <TouchableOpacity
                style={[
                  styles.socialBtn,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#FFFFFF',
                    borderColor: isDarkMode ? '#332D52' : '#E8E3F8',
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => googleLogin()}
              >
                <MaterialCommunityIcons name="google" size={22} color="#EA4335" />
                <Text style={[styles.socialLabel, { color: isDarkMode ? '#E3DEF8' : '#2D264B' }]}>
                  Google
                </Text>
              </TouchableOpacity>

              {/* Apple */}
              <TouchableOpacity
                style={[
                  styles.socialBtn,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#FFFFFF',
                    borderColor: isDarkMode ? '#332D52' : '#E8E3F8',
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => Alert.alert('Apple Sign-In', 'Requires native iOS build.')}
              >
                <MaterialCommunityIcons
                  name="apple"
                  size={22}
                  color={isDarkMode ? '#FFFFFF' : '#000000'}
                />
                <Text style={[styles.socialLabel, { color: isDarkMode ? '#E3DEF8' : '#2D264B' }]}>
                  Apple
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── FOOTER SWITCH TO SIGN UP ── */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: isDarkMode ? '#9890B8' : '#736B91' }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} activeOpacity={0.7}>
              <Text style={styles.footerLink}>Create account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  kav: {
    flex: 1,
  },
  ambientTopGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'ios' ? 16 : 24,
    paddingBottom: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Header
  headerArea: {
    alignItems: 'center',
    marginBottom: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  logoBadgeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 27,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },

  // Segmented Pill
  tabSwitcher: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  tabActive: {
    flex: 1,
    backgroundColor: '#6C3AE0',
    borderRadius: 11,
    paddingVertical: 9,
    alignItems: 'center',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  tabActiveText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  tabInactive: {
    flex: 1,
    borderRadius: 11,
    paddingVertical: 9,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  tabInactiveText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13.5,
  },

  // Form Card
  card: {
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 5,
    marginBottom: 20,
  },
  fieldWrapper: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    marginBottom: 7,
  },
  forgotInlineText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    color: '#6C3AE0',
    marginBottom: 7,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Poppins-Medium',
    fontSize: 14.5,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as any } : {}),
  },
  eyeBtn: {
    padding: 4,
  },

  // Primary Sign In Button
  signInBtnContainer: {
    borderRadius: 14,
    marginTop: 6,
    marginBottom: 12,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  signInBtnGradient: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15.5,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  // Instant Demo
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    height: 48,
    marginBottom: 20,
  },
  demoIconPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  demoBtnText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
    color: '#6C3AE0',
  },

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    paddingHorizontal: 12,
  },

  // Social Row
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    height: 48,
    gap: 8,
  },
  socialLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13.5,
  },
  footerLink: {
    fontFamily: 'Poppins-Bold',
    fontSize: 13.5,
    color: '#6C3AE0',
  },
});
