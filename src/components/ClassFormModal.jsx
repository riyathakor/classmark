import { useEffect, useState } from 'react';
import { Modal, View, Text, KeyboardAvoidingView, Platform } from 'react-native';
import Input from './Input';
import Button from './Button';

export default function ClassFormModal({ visible, onClose, onSubmit, classItem = null }) {
    const [name, setName] = useState('');
    const [contributionName, setContributionName] = useState('');
    const [percent, setPercent] = useState('');
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (visible) {
            setName(classItem?.name || '');
            setContributionName(classItem?.contributionName || '');
            setPercent(classItem?.contributionPercent != null ? String(classItem.contributionPercent) : '');
            setErrors({});
        }
    }, [visible, classItem]);

    function handleSubmit() {
        const next = {};
        if (!name.trim()) next.name = 'Class name is required';

        // Contribution fields are optional; empty percentage = no deduction.
        let contributionPercent = null;
        if (percent.trim() !== '') {
            const value = Number(percent);
            if (Number.isNaN(value) || value < 0 || value > 100) {
                next.percent = 'Enter a percentage between 0 and 100';
            } else {
                contributionPercent = value;
            }
        }

        if (Object.keys(next).length > 0) {
            setErrors(next);
            return;
        }
        onSubmit(name.trim(), contributionName.trim(), contributionPercent);
    }

    const isEditMode = !!classItem;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                className="flex-1 items-center justify-center bg-black/40 px-6"
            >
                <View className="w-full rounded-2xl bg-white p-5">
                    <Text className="mb-4 text-lg font-bold text-text">
                        {isEditMode ? 'Edit Class' : 'Add Class'}
                    </Text>

                    <Input
                        label="Class name"
                        value={name}
                        onChangeText={setName}
                        placeholder="e.g. Morning Batch A"
                        error={errors.name}
                    />

                    <Input
                        label="Contribution name (optional)"
                        value={contributionName}
                        onChangeText={setContributionName}
                        placeholder="e.g. Venue, Academy"
                    />

                    <Input
                        label="Contribution % (optional)"
                        value={percent}
                        onChangeText={setPercent}
                        placeholder="e.g. 20"
                        keyboardType="numeric"
                        error={errors.percent}
                    />

                    <View className="mt-2 flex-row gap-3">
                        <View className="flex-1">
                            <Button label="Cancel" onPress={onClose} variant="secondary" />
                        </View>
                        <View className="flex-1">
                            <Button label={isEditMode ? 'Save' : 'Add'} onPress={handleSubmit} />
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}