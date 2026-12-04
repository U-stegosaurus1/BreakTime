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
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Register'> };

export default function RegisterScreen({ navigation }: Props) {
  const { isDarkMode } = useTheme();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const { register, isLoading, googleLogin } = useAuthStore();

  const bg = isDarkMode ? '#0F0D17' : '#F4F3FF';
  const cardBg = isDarkMode ? '#1A1726' : '#FFFFFF';
  const cardBorder = isDarkMode ? '#2D2842' : '#E8E4F8';
  const inputBg = isDarkMode ? '#13101D' : '#F8F7FD';
  const inputBorder = isDarkMode ? '#2D2842' : '#E4E0F5';
  const textPrimary = isDarkMode ? '#F3F0FF' : '#1A1A2E';
  const textSecondary = isDarkMode ? '#9E96BE' : '#736B91';
  const labelColor = isDarkMode ? '#D4CEEE' : '#3F385C';

  const update = (key: string, val: string) => setForm(f => ({ ...f, [key]: val }));

  const passwordCriteria = useMemo(() => {
    const hasMinLength = form.password.length >= 6;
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

  const handleGoogleRegister = async () => {
    try {
      await googleLogin();
    } catch (e: any) {
      Alert.alert('Google Sign-In Failed', e?.message || 'Unable to continue with Google.');
    }
  };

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
            <BreakTimeLogo size={50} />
            <Text style={[styles.title, { color: textPrimary }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: textSecondary }]}>
              Start building healthier daily break habits
            </Text>
          </View>

          {/* Segmented Switcher */}
          <View style={[styles.tabBar, { backgroundColor: isDarkMode ? '#1A1726' : '#E9E6F8', borderColor: cardBorder }]}>
            <TouchableOpacity
              style={styles.tabInactive}
              onPress={() => navigation.replace('Login')}
              activeOpacity={0.75}
            >
              <Text style={[styles.tabInactiveText, { color: textSecondary }]}>Sign In</Text>
            </TouchableOpacity>
            <View style={[styles.tabActive, { backgroundColor: isDarkMode ? '#6C3AE0' : '#FFFFFF' }]}>
              <Text style={[styles.tabActiveText, { color: isDarkMode ? '#FFFFFF' : '#6C3AE0' }]}>Create Account</Text>
            </View>
          </View>

          {/* Solid Form Card */}
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: labelColor }]}>Full Name</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: inputBg,
                    borderColor: focusedField === 'fullName' ? '#6C3AE0' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focusedField === 'fullName' ? '#6C3AE0' : textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: textPrimary }]}
                  placeholder="Alex Boateng"
                  placeholderTextColor={isDarkMode ? '#5B5478' : '#A9A2C4'}
                  value={form.fullName}
                  onChangeText={v => update('fullName', v)}
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                />
              </View>
            </View>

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
                  value={form.email}
                  onChangeText={v => update('email', v)}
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
              <Text style={[styles.inputLabel, { color: labelColor }]}>Password</Text>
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
                  placeholder="At least 6 characters"
                  placeholderTextColor={isDarkMode ? '#5B5478' : '#A9A2C4'}
                  value={form.password}
                  onChangeText={v => update('password', v)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowPass(s => !s)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons
                    name={showPass ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: labelColor }]}>Confirm Password</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: inputBg,
                    borderColor: focusedField === 'confirm' ? '#6C3AE0' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={focusedField === 'confirm' ? '#6C3AE0' : textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: textPrimary }]}
                  placeholder="Re-enter password"
                  placeholderTextColor={isDarkMode ? '#5B5478' : '#A9A2C4'}
                  value={form.confirm}
                  onChangeText={v => update('confirm', v)}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Live Password Criteria Pills */}
            <View style={styles.criteriaRow}>
              <View
                style={[
                  styles.criteriaPill,
                  {
                    backgroundColor: passwordCriteria.hasMinLength
                      ? isDarkMode ? 'rgba(0, 200, 151, 0.14)' : '#ECFDF7'
                      : inputBg,
                    borderColor: passwordCriteria.hasMinLength ? '#00C897' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name={passwordCriteria.hasMinLength ? 'checkmark-circle' : 'ellipse-outline'}
                  size={14}
                  color={passwordCriteria.hasMinLength ? '#00C897' : textSecondary}
                />
                <Text
                  style={[
                    styles.criteriaText,
                    { color: passwordCriteria.hasMinLength ? '#00A87E' : textSecondary },
                  ]}
                >
                  6+ characters
                </Text>
              </View>

              <View
                style={[
                  styles.criteriaPill,
                  {
                    backgroundColor: passwordCriteria.hasMatch
                      ? isDarkMode ? 'rgba(0, 200, 151, 0.14)' : '#ECFDF7'
                      : inputBg,
                    borderColor: passwordCriteria.hasMatch ? '#00C897' : inputBorder,
                  },
                ]}
              >
                <Ionicons
                  name={passwordCriteria.hasMatch ? 'checkmark-circle' : 'ellipse-outline'}
                  size={14}
                  color={passwordCriteria.hasMatch ? '#00C897' : textSecondary}
                />
                <Text
                  style={[
                    styles.criteriaText,
                    { color: passwordCriteria.hasMatch ? '#00A87E' : textSecondary },
                  ]}
                >
                  Passwords match
                </Text>
              </View>
            </View>

            <Text style={[styles.termsText, { color: textSecondary }]}>
              By creating an account you agree to our{' '}
              <Text style={styles.termsHighlight}>Terms of Service</Text> &amp;{' '}
              <Text style={styles.termsHighlight}>Privacy Policy</Text>.
            </Text>

            {/* Primary Create Account CTA */}
            <TouchableOpacity
              onPress={handleRegister}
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
                  <Text style={styles.primaryBtnText}>Create Account</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: cardBorder }]} />
            <Text style={[styles.dividerText, { color: textSecondary }]}>or sign up with</Text>
            <View style={[styles.dividerLine, { backgroundColor: cardBorder }]} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialRow}>
            <TouchableOpacity
              style={[styles.socialBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
              onPress={handleGoogleRegister}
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
            <Text style={[styles.footerText, { color: textSecondary }]}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.replace('Login')} activeOpacity={0.7}>
              <Text style={styles.footerLink}>Sign in</Text>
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
    paddingTop: 18,
    paddingBottom: 32,
    justifyContent: 'center',
  },
  headerArea: {
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Poppins-Bold',
    fontSize: 24,
    marginTop: 8,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    marginTop: 2,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    marginBottom: 16,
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
    padding: 18,
    borderWidth: 1.5,
    shadowColor: '#1A1A2E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  fieldGroup: {
    marginBottom: 13,
  },
  inputLabel: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 12.5,
    marginBottom: 5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Poppins-Regular',
    fontSize: 14,
    paddingVertical: 0,
  },
  criteriaRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  criteriaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  criteriaText: {
    fontFamily: 'Poppins-Medium',
    fontSize: 11.5,
  },
  termsText: {
    fontFamily: 'Poppins-Regular',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 14,
  },
  termsHighlight: {
    fontFamily: 'Poppins-SemiBold',
    color: '#6C3AE0',
  },
  primaryBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#6C3AE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtn: {
    height: 50,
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
    marginVertical: 18,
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
    marginTop: 18,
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
