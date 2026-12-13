import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  ImageBackground,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme/useTheme';
import { GoogleLogo, AppleLogo } from '../../components/icons/SocialBrandIcons';
import BreakTimeLogo from '../../components/branding/BreakTimeLogo';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Register'> };

export default function RegisterScreen({ navigation }: Props) {
  const { colors, isDarkMode } = useTheme();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, isLoading, googleLogin } = useAuthStore();

  const update = (key: string, val: string) => setForm(f => ({ ...f, [key]: val }));

  const passwordStrength = useMemo(() => {
    const pw = form.password;
    if (!pw) {
      return { score: 0, label: '', color: colors.border };
    }
    let score = 0;
    if (pw.length >= 6) score += 1;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: colors.error };
    if (score === 2) return { score: 2, label: 'Fair', color: colors.streakOrange };
    if (score === 3) return { score: 3, label: 'Good', color: colors.primary };
    return { score: 4, label: 'Strong', color: colors.accent };
  }, [form.password, colors]);

  const passwordCriteria = useMemo(() => {
    const hasMinLength = form.password.length >= 6;
    const hasMatch = form.confirm.length > 0 && form.password === form.confirm;
    const hasMismatch = form.confirm.length > 0 && form.password !== form.confirm;
    return { hasMinLength, hasMatch, hasMismatch };
  }, [form.password, form.confirm]);

  const busy = isLoading || isSubmitting;

  const handleRegister = async () => {
    if (busy) return;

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

    setIsSubmitting(true);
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
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    if (busy) return;
    try {
      await googleLogin();
    } catch (e: any) {
      Alert.alert('Google Sign-In Failed', e?.message || 'Unable to continue with Google.');
    }
  };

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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Compact Top-Left Brand Header */}
          <View style={styles.brandRow}>
            <BreakTimeLogo size={36} />
          </View>

          {/* Title & Subtitle */}
          <View style={styles.headerArea}>
            <Text style={[styles.title, { color: '#FFFFFF' }]}>Create account</Text>
            <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.78)' }]}>
              Start building healthier habits, one break at a time
            </Text>
          </View>

          {/* Un-nested Form */}
          <View style={styles.form}>
            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: 'rgba(255,255,255,0.78)' }]}>Full Name</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.10)',
                    borderColor: focusedField === 'fullName' ? colors.primary : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focusedField === 'fullName' ? colors.primary : colors.textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: '#FFFFFF' }]}
                  placeholder="Alex Boateng"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={form.fullName}
                  onChangeText={v => update('fullName', v)}
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: 'rgba(255,255,255,0.78)' }]}>Email</Text>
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
                  placeholder="you@campus.edu"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={form.email}
                  onChangeText={v => update('email', v)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: 'rgba(255,255,255,0.78)' }]}>Password</Text>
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
                  placeholder="At least 6 characters"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={form.password}
                  onChangeText={v => update('password', v)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  returnKeyType="next"
                />
                <TouchableOpacity
                  onPress={() => setShowPass(s => !s)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPass ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {/* Compact 4-bar Strength Indicator */}
              {form.password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3, 4].map(level => (
                      <View
                        key={level}
                        style={[
                          styles.strengthBar,
                          {
                            backgroundColor:
                              passwordStrength.score >= level
                                ? passwordStrength.color
                                : colors.border,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.strengthMeta}>
                    <Text style={[styles.strengthLabel, { color: passwordStrength.color }]}>
                      {passwordStrength.label}
                    </Text>
                    <View style={styles.feedbackInline}>
                      <Ionicons
                        name={passwordCriteria.hasMinLength ? 'checkmark-circle' : 'alert-circle-outline'}
                        size={13}
                        color={passwordCriteria.hasMinLength ? colors.accent : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.feedbackText,
                          {
                            color: passwordCriteria.hasMinLength
                              ? colors.accent
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        6+ characters
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.inputLabel, { color: 'rgba(255,255,255,0.78)' }]}>Confirm Password</Text>
              <View
                style={[
                  styles.inputWrap,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.10)',
                    borderColor: focusedField === 'confirm' ? colors.primary : 'rgba(255, 255, 255, 0.22)',
                  },
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={focusedField === 'confirm' ? colors.primary : colors.textSecondary}
                />
                <TextInput
                  style={[styles.input, { color: '#FFFFFF' }]}
                  placeholder="Re-enter password"
                  placeholderTextColor="rgba(255, 255, 255, 0.55)"
                  value={form.confirm}
                  onChangeText={v => update('confirm', v)}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showConfirmPass}
                  autoCapitalize="none"
                  returnKeyType="done"
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPass(s => !s)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showConfirmPass ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              {/* Match Indicator */}
              {form.confirm.length > 0 && (
                <View style={styles.matchFeedback}>
                  <Ionicons
                    name={passwordCriteria.hasMatch ? 'checkmark-circle' : 'close-circle'}
                    size={14}
                    color={passwordCriteria.hasMatch ? colors.accent : colors.error}
                  />
                  <Text
                    style={[
                      styles.feedbackText,
                      { color: passwordCriteria.hasMatch ? colors.accent : colors.error },
                    ]}
                  >
                    {passwordCriteria.hasMatch ? 'Passwords match' : 'Passwords do not match'}
                  </Text>
                </View>
              )}
            </View>

            {/* Terms & Privacy Policy Acknowledgement */}
            <Text style={[styles.termsText, { color: 'rgba(255,255,255,0.78)' }]}>
              By creating an account you agree to our{' '}
              <Text style={[styles.termsHighlight, { color: colors.primary }]}>Terms of Service</Text> &amp;{' '}
              <Text style={[styles.termsHighlight, { color: colors.primary }]}>Privacy Policy</Text>.
            </Text>

            {/* Primary Create Account CTA */}
            <TouchableOpacity
              onPress={handleRegister}
              disabled={busy}
              activeOpacity={0.85}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                busy && styles.primaryBtnDisabled,
              ]}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Create Account</Text>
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
              onPress={handleGoogleRegister}
              disabled={busy}
              activeOpacity={0.8}
            >
              <GoogleLogo size={18} />
              <Text style={[styles.socialLabel, { color: colors.text }]}>Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.socialBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() => Alert.alert('Apple Sign-In', 'Apple Sign-In is available on iOS devices.')}
              disabled={busy}
              activeOpacity={0.8}
            >
              <AppleLogo size={18} color="#FFFFFF" />
              <Text style={[styles.socialLabel, { color: colors.text }]}>Apple</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: 'rgba(255,255,255,0.78)' }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.replace('Login')}
              activeOpacity={0.7}
              disabled={busy}
            >
              <Text style={[styles.footerLink, { color: colors.primary }]}>Sign In</Text>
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
    marginBottom: 24,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  headerArea: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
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
    marginTop: 24,
  },
  fieldGroup: {
    gap: 6,
  },
  inputLabel: {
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
  strengthContainer: {
    marginTop: 6,
    gap: 6,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  feedbackInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  matchFeedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '500',
  },
  termsText: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  termsHighlight: {
    fontWeight: '600',
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.7,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 22,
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
    height: 52,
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
    marginTop: 24,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});
