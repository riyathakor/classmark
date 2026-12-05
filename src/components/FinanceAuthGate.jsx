
import { useCallback, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/colors';

import {
    hasFinancePin,
    createFinancePin,
    verifyFinancePin,
    checkFingerprintAvailability,
    authenticateFingerprint,
} from '../utils/financeAuth';

export default function FinanceAuthGate({ children }) {
    const { teacher } = useAuth();
    const email = teacher?.email;

    const [loading, setLoading] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [mode, setMode] = useState('pin');
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [fingerprintAvailable, setFingerprintAvailable] =
        useState(false);

    // Runs every time the Finance screen receives focus.
    useFocusEffect(
        useCallback(() => {
            let active = true;

            async function initialize() {
                try {
                    setLoading(true);
                    setAuthenticated(false);
                    setPin('');
                    setConfirmPin('');
                    setError('');
                    setFingerprintAvailable(false);

                    if (!email) {
                        setMode('pin');
                        setError('Unable to identify your account.');
                        return;
                    }

                    // Check whether the Finance PIN has already been created.
                    const exists = await hasFinancePin(email);

                    if (!active) return;

                    // First-time PIN setup.
                    if (!exists) {
                        setMode('setup');
                        return;
                    }

                    // Always try fingerprint first.
                    const available =
                        await checkFingerprintAvailability();

                    if (!active) return;

                    setFingerprintAvailable(available);

                    if (available) {
                        const success =
                            await authenticateFingerprint();

                        if (!active) return;

                        if (success) {
                            setAuthenticated(true);
                            return;
                        }
                    }

                    // Fingerprint unavailable, failed, or cancelled.
                    setMode('pin');

                } catch (e) {
                    console.error(
                        'Finance authentication error:',
                        e
                    );

                    if (active) {
                        setMode('pin');
                        setError(
                            'Unable to verify identity. Please use your PIN.'
                        );
                    }
                } finally {
                    if (active) {
                        setLoading(false);
                    }
                }
            }

            initialize();

            return () => {
                active = false;
            };
        }, [email])
    );

    // Create Finance PIN.
    async function handleCreatePin() {
        if (!email) {
            setError('Unable to identify your account.');
            return;
        }

        if (!/^\d{6}$/.test(pin)) {
            setError('Enter a valid 6-digit PIN.');
            return;
        }

        if (pin !== confirmPin) {
            setError('PINs do not match.');
            setConfirmPin('');
            return;
        }

        setBusy(true);
        setError('');

        try {
            await createFinancePin(email, pin);
            setAuthenticated(true);
            setPin('');
            setConfirmPin('');
        } catch (e) {
            console.error('Create Finance PIN error:', e);
            setError('Unable to save your PIN. Please try again.');
        } finally {
            setBusy(false);
        }
    }

    // Verify Finance PIN.
    async function handleVerifyPin() {
        if (!email) {
            setError('Unable to identify your account.');
            return;
        }

        if (!/^\d{6}$/.test(pin)) {
            setError('Enter your 6-digit PIN.');
            return;
        }

        setBusy(true);
        setError('');

        try {
            const result = await verifyFinancePin(email, pin);

            if (result.success) {
                setAuthenticated(true);
                setPin('');
            } else {
                setError(result.message);
                setPin('');
            }
        } catch (e) {
            console.error('Verify Finance PIN error:', e);
            setError('Unable to verify PIN. Please try again.');
        } finally {
            setBusy(false);
        }
    }

    // Retry fingerprint manually from PIN screen.
    async function retryFingerprint() {
        setBusy(true);
        setError('');

        try {
            const success = await authenticateFingerprint();

            if (success) {
                setAuthenticated(true);
            } else {
                setError(
                    'Fingerprint not verified. You can use your PIN.'
                );
            }
        } catch (e) {
            console.error('Fingerprint retry error:', e);
            setError(
                'Fingerprint authentication failed. Please use your PIN.'
            );
        } finally {
            setBusy(false);
        }
    }

    function goBack() {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)/home');
        }
    }

    // Show Finance content after successful authentication.
    if (authenticated) {
        return children;
    }

    return (
        <KeyboardAvoidingView
            style={{
                flex: 1,
                backgroundColor: colors.surface,
            }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: 'center',
                    padding: 28,
                }}
                keyboardShouldPersistTaps="handled"
            >
                <View style={{ alignItems: 'center' }}>
                    <Pressable
                        onPress={goBack}
                        style={{
                            position: 'absolute',
                            top: -65,
                            left: 0,
                            padding: 8,
                        }}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={24}
                            color={colors.text}
                        />
                    </Pressable>

                    <View
                        style={{
                            width: 82,
                            height: 82,
                            borderRadius: 41,
                            backgroundColor: '#FFF0CC',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 22,
                        }}
                    >
                        <Ionicons
                            name={
                                mode === 'setup'
                                    ? 'lock-closed'
                                    : 'finger-print'
                            }
                            size={42}
                            color={colors.primary}
                        />
                    </View>

                    <Text
                        style={{
                            fontSize: 25,
                            fontWeight: '700',
                            color: colors.text,
                        }}
                    >
                        {mode === 'setup'
                            ? 'Create Finance PIN'
                            : 'Finance is Protected'}
                    </Text>

                    <Text
                        style={{
                            fontSize: 14,
                            color: colors.muted,
                            textAlign: 'center',
                            marginTop: 9,
                            marginBottom: 28,
                        }}
                    >
                        {mode === 'setup'
                            ? 'Create a 6-digit PIN for Finance access.'
                            : 'Verify your identity to access financial information.'}
                    </Text>
                </View>

                {loading ? (
                    <ActivityIndicator
                        color={colors.primary}
                        size="large"
                    />
                ) : (
                    <>
                        {mode === 'setup' && (
                            <>
                                <Text style={styles.label}>
                                    Create 6-digit PIN
                                </Text>

                                <TextInput
                                    value={pin}
                                    onChangeText={(v) =>
                                        setPin(
                                            v.replace(/\D/g, '').slice(0, 6)
                                        )
                                    }
                                    keyboardType="number-pad"
                                    secureTextEntry
                                    maxLength={6}
                                    placeholder="Enter PIN"
                                    style={styles.input}
                                />

                                <Text style={styles.label}>
                                    Confirm PIN
                                </Text>

                                <TextInput
                                    value={confirmPin}
                                    onChangeText={(v) =>
                                        setConfirmPin(
                                            v.replace(/\D/g, '').slice(0, 6)
                                        )
                                    }
                                    keyboardType="number-pad"
                                    secureTextEntry
                                    maxLength={6}
                                    placeholder="Confirm PIN"
                                    style={styles.input}
                                />
                            </>
                        )}

                        {mode === 'pin' && (
                            <>
                                <Text style={styles.label}>
                                    Finance PIN
                                </Text>

                                <TextInput
                                    value={pin}
                                    onChangeText={(v) =>
                                        setPin(
                                            v.replace(/\D/g, '').slice(0, 6)
                                        )
                                    }
                                    keyboardType="number-pad"
                                    secureTextEntry
                                    maxLength={6}
                                    placeholder="Enter your PIN"
                                    style={styles.input}
                                />
                            </>
                        )}

                        {!!error && (
                            <Text
                                style={{
                                    color: colors.danger,
                                    fontSize: 13,
                                    textAlign: 'center',
                                    marginTop: 10,
                                }}
                            >
                                {error}
                            </Text>
                        )}

                        <Pressable
                            disabled={busy}
                            onPress={
                                mode === 'setup'
                                    ? handleCreatePin
                                    : handleVerifyPin
                            }
                            style={[
                                styles.button,
                                busy && { opacity: 0.7 },
                            ]}
                        >
                            {busy ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <Text style={styles.buttonText}>
                                    {mode === 'setup'
                                        ? 'Create PIN'
                                        : 'Unlock Finance'}
                                </Text>
                            )}
                        </Pressable>

                        {mode === 'pin' && fingerprintAvailable && (
                            <Pressable
                                disabled={busy}
                                onPress={retryFingerprint}
                                style={styles.secondaryButton}
                            >
                                <Ionicons
                                    name="finger-print"
                                    size={21}
                                    color={colors.primary}
                                />

                                <Text
                                    style={{
                                        color: colors.primary,
                                        fontWeight: '700',
                                        marginLeft: 8,
                                    }}
                                >
                                    Try Fingerprint
                                </Text>
                            </Pressable>
                        )}
                    </>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = {
    label: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginTop: 12,
    },

    input: {
        height: 52,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        backgroundColor: colors.card,
        paddingHorizontal: 16,
        fontSize: 18,
        letterSpacing: 5,
        color: colors.text,
    },

    button: {
        height: 52,
        borderRadius: 15,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 24,
    },

    buttonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },

    secondaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        marginTop: 12,
    },
};
