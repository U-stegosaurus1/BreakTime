import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Register'> };

export default function RegisterScreen({ navigation }: Props) {
  const { colors, isDarkMode } = useTheme();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { register, isLoading, googleLogin } = useAuthStore();

  const update = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  // Dynamic password validation cues
  const passwordCriteria = useMemo(() => {
    const p = form.password;
    const hasMinLength = p.length >= 6;
    const hasMatch = form.confirm.length > 0 && form.password === form.confirm;
    return { hasMinLength, hasMatch };
  }, [form.password, form.confirm]);

  const handleRegister = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.password.trim()) {
      Alert.alert('Missing Information', 'Please fill in all required fields to continue.');
      return;
    }
    if (form.password.length < 6) {
      Alert.alert('Password too short', 'Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      Alert.alert('Passwords mismatch', 'Passwords do not match. Please verify and try again.');
      return;
    }

    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
      });
      navigation.replace('Main');
    } catch (e: any) {
      let msg = 'Registration failed. Please check your network and try again.';
      if (e.code === 'auth/email-already-in-use') {
        msg = 'This email is already registered. Please switch to Sign In.';
      } else if (e.code === 'auth/invalid-email') {
        msg = 'Please enter a valid email address format.';
      } else if (e.code === 'auth/weak-password') {
        msg = 'Password should be at least 6 characters.';
      } else if (e.code === 'auth/network-request-failed') {
        msg = 'Network connection error. Please check your internet connection.';
      } else if (e.message) {
        msg = e.message.replace(/^Firebase:\s*/, '');
      }
      Alert.alert('Registration Failed', msg);
    }
  };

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
          {/* ── BRAND LOGO & CREATE ACCOUNT HEADER ── */}
          <View style={styles.headerArea}>
            <View style={[styles.logoBadgeContainer, { backgroundColor: isDarkMode ? '#1E1B2E' : '#FFFFFF' }]}>
              <BreakTimeLogo size={32} />
            </View>

            <Text style={[styles.title, { color: isDarkMode ? '#F0EDFF' : '#6C3AE0' }]}>
              Create Account
            </Text>
            <Text style={[styles.subtitle, { color: isDarkMode ? '#9890B8' : '#9890B8' }]}>
              Start your wellness journey today
            </Text>
          </View>

          {/* ── SEGMENTED AUTH SWITCHER ── */}
          <View style={[styles.tabSwitcher, { backgroundColor: isDarkMode ? '#1E1B2E' : '#EAE6F7' }]}>
            <TouchableOpacity
              style={styles.tabInactive}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={[styles.tabInactiveText, { color: isDarkMode ? '#A59FC2' : '#736B91' }]}>
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.tabActive} activeOpacity={0.9}>
              <Text style={styles.tabActiveText}>Create Account</Text>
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
            {/* Full Name */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.inputLabel, { color: isDarkMode ? '#D4CEEE' : '#494268' }]}>
                Full Name
              </Text>
              <View
                style={[
                  styles.inputRow,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#F9F8FE',
                    borderColor:
                      focusedField === 'fullName'
                        ? '#6C3AE0'
                        : isDarkMode
                        ? '#2F294C'
                        : '#E4DFFA',
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={focusedField === 'fullName' ? '#6C3AE0' : '#9890B8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: isDarkMode ? '#F0EDFF' : '#1A1A2E' }]}
                  placeholder="e.g. Alex Johnson"
                  placeholderTextColor={isDarkMode ? '#6C658E' : '#B8B2D1'}
                  value={form.fullName}
                  onChangeText={(v) => update('fullName', v)}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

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
                  value={form.email}
                  onChangeText={(v) => update('email', v)}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="next"
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.inputLabel, { color: isDarkMode ? '#D4CEEE' : '#494268' }]}>
                Password
              </Text>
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
                  placeholder="At least 6 characters"
                  placeholderTextColor={isDarkMode ? '#6C658E' : '#B8B2D1'}
                  value={form.password}
                  onChangeText={(v) => update('password', v)}
                  secureTextEntry={!showPass}
                  returnKeyType="next"
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity
                  onPress={() => setShowPass((v) => !v)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPass ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#9890B8"
                  />
                </TouchableOpacity>
              </View>

              {/* Password length indicator */}
              {form.password.length > 0 && (
                <View style={styles.helperRow}>
                  <Ionicons
                    name={passwordCriteria.hasMinLength ? 'checkmark-circle' : 'ellipse-outline'}
                    size={14}
                    color={passwordCriteria.hasMinLength ? '#10B981' : '#9890B8'}
                  />
                  <Text
                    style={[
                      styles.helperText,
                      { color: passwordCriteria.hasMinLength ? '#10B981' : '#9890B8' },
                    ]}
                  >
                    At least 6 characters
                  </Text>
                </View>
              )}
            </View>

            {/* Confirm Password Field */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.inputLabel, { color: isDarkMode ? '#D4CEEE' : '#494268' }]}>
                Confirm Password
              </Text>
              <View
                style={[
                  styles.inputRow,
                  {
                    backgroundColor: isDarkMode ? '#211D33' : '#F9F8FE',
                    borderColor:
                      focusedField === 'confirm'
                        ? '#6C3AE0'
                        : isDarkMode
                        ? '#2F294C'
                        : '#E4DFFA',
                  },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color={focusedField === 'confirm' ? '#6C3AE0' : '#9890B8'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { color: isDarkMode ? '#F0EDFF' : '#1A1A2E' }]}
                  placeholder="Re-enter your password"
                  placeholderTextColor={isDarkMode ? '#6C658E' : '#B8B2D1'}
                  value={form.confirm}
                  onChangeText={(v) => update('confirm', v)}
                  secureTextEntry={!showPass}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField(null)}
                />
                {form.confirm.length > 0 && (
                  <Ionicons
                    name={passwordCriteria.hasMatch ? 'checkmark-circle' : 'close-circle'}
                    size={20}
                    color={passwordCriteria.hasMatch ? '#10B981' : '#EF4444'}
                  />
                )}
              </View>
            </View>

            {/* Terms subtext */}
            <Text style={[styles.termsText, { color: isDarkMode ? '#8E86AB' : '#938BAE' }]}>
              By signing up, you agree to BreakTime's{' '}
              <Text style={styles.termsHighlight}>Terms of Service</Text> &{' '}
              <Text style={styles.termsHighlight}>Privacy Policy</Text>.
            </Text>

            {/* Primary Sign Up Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleRegister}
              disabled={isLoading}
              style={[styles.signUpBtnContainer, isLoading && styles.btnDisabled]}
            >
              <LinearGradient
                colors={['#6C3AE0', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.signUpBtnGradient}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.btnRow}>
                    <Text style={styles.signUpBtnText}>Create Account</Text>
                    <Ionicons name="sparkles" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: isDarkMode ? '#2D2746' : '#EDE8F8' }]} />
              <Text style={[styles.dividerText, { color: isDarkMode ? '#8E86AB' : '#9B94B8' }]}>
                or register with
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: isDarkMode ? '#2D2746' : '#EDE8F8' }]} />
            </View>

            {/* Social Logins */}
            <View style={styles.socialRow}>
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

          {/* ── FOOTER SWITCH TO SIGN IN ── */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: isDarkMode ? '#9890B8' : '#736B91' }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} activeOpacity={0.7}>
              <Text style={styles.footerLink}>Sign in</Text>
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
    marginBottom: 15,
  },
  inputLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 13,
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
  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    marginLeft: 2,
  },
  helperText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11.5,
  },
  termsText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11.5,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  termsHighlight: {
    fontFamily: 'Poppins-SemiBold',
    color: '#6C3AE0',
  },

  // Primary Sign Up Button
  signUpBtnContainer: {
    borderRadius: 14,
    marginBottom: 18,
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  btnDisabled: {
    opacity: 0.7,
  },
  signUpBtnGradient: {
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
  signUpBtnText: {
    fontFamily: 'Poppins-Bold',
    fontSize: 15.5,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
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
