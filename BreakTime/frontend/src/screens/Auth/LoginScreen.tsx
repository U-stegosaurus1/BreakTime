import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  ScrollView,
  ActivityIndicator,
  ImageBackground,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import { GoogleLogo, AppleLogo } from '../../components/icons/SocialBrandIcons';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { colors, isDarkMode } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

  const { login, googleLogin } = useAuthStore();

  const getFriendlyErrorMessage = (e: any): string => {
    const code = e?.code || '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please verify your details or use "Forgot password?" to reset your password.';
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
    if (isLoading) return;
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
    if (isLoading) return;
    setIsLoading(true);
    try {
      await googleLogin();
    } catch (e: any) {
      Alert.alert('Google Sign-In Failed', getFriendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAppleLogin() {
    if (isLoading) return;
    if (Platform.OS !== 'web' && Platform.OS !== 'ios') {
      Alert.alert('Apple Sign-In', 'Apple Sign-In is only available on iOS and Web.');
      return;
    }
    setIsLoading(true);
    try {
      const { getAuth, OAuthProvider, signInWithPopup } = await import('firebase/auth');
      if (Platform.OS === 'web') {
        const provider = new OAuthProvider('apple.com');
        provider.addScope('email');
        provider.addScope('name');
        await signInWithPopup(getAuth(), provider);
      } else {
        Alert.alert(
          'Apple Sign-In',
          'Apple Sign-In requires an Apple Developer account and expo-apple-authentication in a native iOS build.',
        );
      }
    } catch (e: any) {
      Alert.alert('Apple Sign-In Failed', getFriendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <ImageBackground
      source={require('../../../assets/auth-bg.jpg')}
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <View style={{ flex: 1, backgroundColor: 'rgba(16, 14, 25, 0.52)' }}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
          <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Single Header */}
          <View style={styles.welcomeSection}>
            <View style={{ marginBottom: 40 }}>
              <BreakTimeLogo size={36} />
            </View>
            <Text style={[styles.title, { color: '#FFFFFF' }]}>Welcome back</Text>
            <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.78)' }]}>
              Sign in to continue your healthy break routine
            </Text>
          </View>

          {/* Flat Form */}
          <View style={styles.form}>
            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: '#FFFFFF' }]}>Email</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.10)',
                    borderColor: focusedField === 'email' ? colors.primary : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === 'email' ? colors.primary : colors.textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: '#FFFFFF' }]}
                  placeholder="you@example.com"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLoading}
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { color: '#FFFFFF' }]}>Password</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('ForgotPassword')}
                  activeOpacity={0.7}
                  disabled={isLoading}
                >
                  <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
                </TouchableOpacity>
              </View>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.10)',
                    borderColor: focusedField === 'password' ? colors.primary : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focusedField === 'password' ? colors.primary : colors.textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: '#FFFFFF' }]}
                  placeholder="Enter your password"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(s => !s)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  disabled={isLoading}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary Sign In CTA */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.85}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                isLoading && styles.primaryBtnDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: 'rgba(255,255,255,0.78)' }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={[
                styles.socialBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleGoogleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <GoogleLogo size={18} />
              <Text style={[styles.socialLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                Google
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.socialBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleAppleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <AppleLogo size={18} color="#FFFFFF" />
              <Text style={[styles.socialLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                Apple
              </Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: 'rgba(255,255,255,0.78)' }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.replace('Register')}
              activeOpacity={0.7}
              disabled={isLoading}
            >
              <Text style={[styles.footerLink, { color: colors.primary }]}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  kav: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    padding: 24,
    paddingTop: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 28,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  welcomeSection: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  form: {
    gap: 16,
    backgroundColor: 'rgba(16, 14, 25, 0.48)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderRadius: 22,
    padding: 20,
    marginTop: 28,
  },
  fieldGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
  },
  inputWrap: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '600',
  },
});
