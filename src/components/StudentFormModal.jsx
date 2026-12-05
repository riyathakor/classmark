import { useEffect, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import Input from './Input';
import Button from './Button';
import { colors } from '../theme/colors';
import { CHIP } from '../theme/ui';
import { getStudentFee, currentMonthKey, shiftMonth } from '../utils/fees';
import { getMonthlySessions } from '../utils/sessions';

export default function StudentFormModal({
  visible,
  onClose,
  onSubmit,
  student = null,
  sessionsUsed = 0, // sessions used this month (edit mode)
}) {
  const [name, setName] = useState('');
  const [fee, setFee] = useState('');
  const [sessions, setSessions] = useState('');
  const [applyFrom, setApplyFrom] = useState('this'); // 'this' | 'next'
  const [errors, setErrors] = useState({});

  const thisMonth = currentMonthKey();
  const currentSessions = student ? getMonthlySessions(student, thisMonth) : null;

  useEffect(() => {
    if (visible) {
      setName(student?.name || '');
      const existingFee = student ? getStudentFee(student) : 0;
      setFee(student && existingFee > 0 ? String(existingFee) : '');
      setSessions(currentSessions != null ? String(currentSessions) : '');
      setApplyFrom('this');
      setErrors({});
    }
  }, [visible, student]);

  const sessionsNumber = Number(sessions);
  const sessionsChanged =
    !!student &&
    sessions.trim() !== '' &&
    Number.isInteger(sessionsNumber) &&
    sessionsNumber !== currentSessions;

  function handleSubmit() {
    const next = {};
    if (!name.trim()) next.name = 'Student name is required';

    const feeNumber = Number(fee);
    if (fee.trim() === '' || Number.isNaN(feeNumber) || feeNumber < 0) {
      next.fee = 'Enter a valid monthly fee';
    }

    if (sessions.trim() === '' || !Number.isInteger(sessionsNumber) || sessionsNumber < 1) {
      next.sessions = 'Enter a whole number of sessions (1 or more)';
    } else if (student && applyFrom === 'this' && sessionsNumber < sessionsUsed) {
      next.sessions = `Can't be less than the ${sessionsUsed} sessions already used this month`;
    }

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const applyMonth = applyFrom === 'next' ? shiftMonth(thisMonth, 1) : thisMonth;
    onSubmit(name.trim(), feeNumber, sessionsNumber, applyMonth);
  }

  const isEditMode = !!student;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 items-center justify-center bg-black/40 px-6"
      >
        <ScrollView
          style={{ width: '100%', maxHeight: '92%' }}
          contentContainerStyle={{ flexGrow: 0 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full rounded-2xl bg-white p-5">
            <Text className="mb-4 text-lg font-bold text-text">
              {isEditMode ? 'Edit Student' : 'Add Student'}
            </Text>

            {isEditMode ? (
              <Text className="mb-3 text-sm text-muted">
                Roll No. {student.rollNumber} · {sessionsUsed} sessions used this month
              </Text>
            ) : null}

            <Input
              label="Student name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Aarav Shah"
              error={errors.name}
            />

            <Input
              label="Monthly fee"
              value={fee}
              onChangeText={setFee}
              placeholder="e.g. 1500"
              keyboardType="numeric"
              error={errors.fee}
            />

            <Input
              label="Sessions per month"
              value={sessions}
              onChangeText={setSessions}
              placeholder="e.g. 14"
              keyboardType="numeric"
              error={errors.sessions}
            />

            {sessionsChanged ? (
              <View style={{ marginBottom: 14 }}>
                <Text className="mb-1 text-sm font-medium text-text">Apply new sessions from</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[
                    ['this', 'This month'],
                    ['next', 'Next month'],
                  ].map(([key, label]) => {
                    const selected = applyFrom === key;
                    return (
                      <Pressable
                        key={key}
                        onPress={() => setApplyFrom(key)}
                        style={{
                          flex: 1,
                          height: 38,
                          borderRadius: 19,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: selected ? colors.primary : CHIP,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            color: selected ? '#FFFFFF' : colors.text,
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={{ fontSize: 12, color: colors.muted, marginTop: 6 }}>
                  Earlier months keep the sessions they had.
                </Text>
              </View>
            ) : null}

            <View className="mt-2 flex-row gap-3">
              <View className="flex-1">
                <Button label="Cancel" onPress={onClose} variant="secondary" />
              </View>
              <View className="flex-1">
                <Button label={isEditMode ? 'Save' : 'Add'} onPress={handleSubmit} />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}