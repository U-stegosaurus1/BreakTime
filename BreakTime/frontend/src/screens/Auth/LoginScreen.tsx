import React, { useState } from 'react';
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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { isDarkMode } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  const { login, googleLogin } = useAuthStore();

  const bg = isDarkMode ? '#0F0D17' : '#F4F3FF';
  const cardBg = isDarkMode ? '#1A1726' : '#FFFFFF';
  const cardBorder = isDarkMode ? '#2D2842' : '#E8E4F8';
  const inputBg = isDarkMode ? '#13101D' : '#F8F7FD';
  const inputBorder = isDarkMode ? '#2D2842' : '#E4E0F5';
  const textPrimary = isDarkMode ? '#F3F0FF' : '#1A1A2E';
  const textSecondary = isDarkMode ? '#9E96BE' : '#736B91';
  const labelColor = isDarkMode ? '#D4CEEE' : '#3F385C';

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

  async function handleGoogleLogin() {
    setIsLoading(true);
    try {
      await googleLogin();
    } catch (e: any) {
      Alert.alert('Google Sign-In Failed', getFriendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={bg} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Header */}
          <View style={styles.headerArea}>
            <BreakTimeLogo size={54} />
            <Text style={[styles.title, { color: textPrimary }]}>Welcome Back</Text>
            <Text style={[styles.subtitle, { color: textSecondary }]}>
              Sign in to continue your active break streak
            </Text>
          </View>

          {/* Segmented Switcher */}
          <View style={[styles.tabBar, { backgroundColor: isDarkMode ? '#1A1726' : '#E9E6F8', borderColor: cardBorder }]}>
            <View style={[styles.tabActive, { backgroundColor: isDarkMode ? '#6C3AE0' : '#FFFFFF' }]}>
              <Text style={[styles.tabActiveText, { color: isDarkMode ? '#FFFFFF' : '#6C3AE0' }]}>Sign In</Text>
            </View>
            <TouchableOpacity
              style={styles.tabInactive}
              onPress={() => navigation.replace('Register')}
              activeOpacity={0.75}
            >
              <Text style={[styles.tabInactiveText, { color: textSecondary }]}>Create Account</Text>
            </TouchableOpacity>
          </View>

          {/* Solid Form Card */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: labelColor }]}>Email Address</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: inputBg,
                    borderColor: focusedField === 'email' ? '#6C3AE0' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === 'email' ? '#6C3AE0' : textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: textPrimary }]}
                  placeholder="you@campus.edu"
                  placeholderTextColor={isDarkMode ? '#5B5478' : '#A9A2C4'}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: labelColor }]}>Password</Text>
                <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} activeOpacity={0.7}>
                  <Text style={styles.forgotInlineText}>Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: inputBg,
                    borderColor: focusedField === 'password' ? '#6C3AE0' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focusedField === 'password' ? '#6C3AE0' : textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: textPrimary }]}
                  placeholder="Enter your password"
                  placeholderTextColor={isDarkMode ? '#5B5478' : '#A9A2C4'}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPassword(s => !s)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary Sign In CTA */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.85}
              style={styles.primaryBtnWrap}
            >
              <LinearGradient
                colors={['#6C3AE0', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Sign In</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: cardBorder }]} />
            <Text style={[styles.dividerText, { color: textSecondary }]}>or continue with</Text>
            <View style={[styles.dividerLine, { backgroundColor: cardBorder }]} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={[styles.socialBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={handleGoogleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-google" size={18} color="#EA4335" />
              <Text style={[styles.socialLabel, { color: textPrimary }]}>Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={() => Alert.alert('Apple Sign-In', 'Apple Sign-In is available on iOS devices.')}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-apple" size={19} color={textPrimary} />
              <Text style={[styles.socialLabel, { color: textPrimary }]}>Apple</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: textSecondary }]}>New to BreakTime? </Text>
            <TouchableOpacity onPress={() => navigation.replace('Register')} activeOpacity={0.7}>
              <Text style={styles.footerLink}>Create account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  kav: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 32,
    justifyContent: 'center',
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 25,
    marginTop: 10,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    marginTop: 3,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    marginBottom: 18,
  },
  tabActive: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabInactive: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabActiveText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13.5,
  },
  tabInactiveText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 13.5,
  },
  card: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1.5,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    marginBottom: 6,
  },
  forgotInlineText: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    color: '#6C3AE0',
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    paddingVertical: 0,
  },
  primaryBtnWrap: {
    marginTop: 6,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtn: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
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
