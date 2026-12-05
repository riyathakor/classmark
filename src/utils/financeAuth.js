
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_LENGTH = 6;
const MAX_ATTEMPTS = 5;
const LOCK_DURATION = 5 * 60 * 1000;

const getAccountKey = async (email) => {
    const account = email.trim().toLowerCase();

    const hash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        account
    );

    return `classmark.finance.${hash.slice(0, 24)}`;
};

const getKeys = async (email) => {
    const base = await getAccountKey(email);

    return {
        pin: `${base}.pin`,
        attempts: `${base}.attempts`,
    };
};

const hashPin = async (pin, salt) => {
    return Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${salt}:${pin}`
    );
};

export async function hasFinancePin(email) {
    const keys = await getKeys(email);
    const value = await SecureStore.getItemAsync(keys.pin);

    return !!value;
}

export async function createFinancePin(email, pin) {
    if (!/^\d{6}$/.test(pin)) {
        throw new Error('PIN must contain exactly 6 digits.');
    }

    const keys = await getKeys(email);
    const salt = Crypto.randomUUID();
    const hash = await hashPin(pin, salt);

    await SecureStore.setItemAsync(
        keys.pin,
        JSON.stringify({ salt, hash })
    );

    await SecureStore.deleteItemAsync(keys.attempts);
}

export async function verifyFinancePin(email, pin) {
    const keys = await getKeys(email);

    const attemptsData = await SecureStore.getItemAsync(
        keys.attempts
    );

    const attempts = attemptsData
        ? JSON.parse(attemptsData)
        : { count: 0, lockedUntil: 0 };

    if (Date.now() < attempts.lockedUntil) {
        const remaining = Math.ceil(
            (attempts.lockedUntil - Date.now()) / 1000
        );

        return {
            success: false,
            locked: true,
            remaining,
            message: `Try again in ${remaining} seconds.`,
        };
    }

    const stored = await SecureStore.getItemAsync(keys.pin);

    if (!stored) {
        return {
            success: false,
            message: 'Finance PIN has not been configured.',
        };
    }

    const { salt, hash } = JSON.parse(stored);
    const enteredHash = await hashPin(pin, salt);

    if (enteredHash === hash) {
        await SecureStore.deleteItemAsync(keys.attempts);

        return { success: true };
    }

    const count = attempts.count + 1;
    const locked = count >= MAX_ATTEMPTS;

    await SecureStore.setItemAsync(
        keys.attempts,
        JSON.stringify({
            count: locked ? 0 : count,
            lockedUntil: locked
                ? Date.now() + LOCK_DURATION
                : 0,
        })
    );

    return {
        success: false,
        locked,
        message: locked
            ? 'Too many incorrect attempts. Try again after 5 minutes.'
            : `${MAX_ATTEMPTS - count} attempts remaining.`,
    };
}

export async function checkFingerprintAvailability() {
    try {
        const hardware =
            await LocalAuthentication.hasHardwareAsync();

        if (!hardware) return false;

        const enrolled =
            await LocalAuthentication.isEnrolledAsync();

        if (!enrolled) return false;

        const types =
            await LocalAuthentication.supportedAuthenticationTypesAsync();

        return types.includes(
            LocalAuthentication.AuthenticationType.FINGERPRINT
        );
    } catch {
        return false;
    }
}

export async function authenticateFingerprint() {
    try {
        const result =
            await LocalAuthentication.authenticateAsync({
                promptMessage: 'Verify to access ClassMark Finance',
                cancelLabel: 'Cancel',
                disableDeviceFallback: true,
                biometricsSecurityLevel: 'strong',
            });

        return result.success;
    } catch {
        return false;
    }
}
