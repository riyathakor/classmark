import { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useClasses } from '../../src/context/ClassContext';
import { useStudents } from '../../src/context/StudentContext';
import { usePayments } from '../../src/context/PaymentContext';
import StatBar from '../../src/components/StatBar';
import StatCard from '../../src/components/StatCard';
import SectionTitle from '../../src/components/SectionTitle';
import { colors } from '../../src/theme/colors';
import { cardStyle, CHIP, LABEL, screenTitleStyle, screenSubtitleStyle } from '../../src/theme/ui';
import { currentMonthKey, formatMonth, shiftMonth, formatMoney } from '../../src/utils/fees';
import { getMonthSummary, getTotalIncome, getStudentIncomeRows } from '../../src/utils/finance';
import FinanceAuthGate from '../../src/components/FinanceAuthGate';

const MASK = '₹ XX,XXX';

const contributionLabel = (c) => c.contributionName?.trim() || 'Contribution';

// Round eye button used to show/hide amounts.
function EyeButton({ hidden, onPress }) {
    return (
        <Pressable
            onPress={onPress}
            hitSlop={8}
            style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: CHIP,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Ionicons
                name={hidden ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={colors.text}
            />
        </Pressable>
    );
}

// A money tile whose figure is revealed with its own eye icon.
function MoneyTile({ label, amount, valueColor }) {
    const [hidden, setHidden] = useState(true);

    return (
        <View style={[cardStyle, { flex: 1, height: 80, paddingHorizontal: 16, paddingTop: 12 }]}>
            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{ fontSize: 24, lineHeight: 32, fontWeight: '700', color: valueColor }}
            >
                {hidden ? MASK : formatMoney(amount)}
            </Text>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 1,
                }}
            >
                <Text style={{ fontSize: 13, color: LABEL }}>{label}</Text>
                <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
                    <Ionicons
                        name={hidden ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color={colors.muted}
                    />
                </Pressable>
            </View>
        </View>
    );
}

function BreakdownRow({ label, value, valueColor = colors.text, bold = false }) {
    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 6,
            }}
        >
            <Text
                style={{
                    fontSize: 14,
                    fontWeight: bold ? '700' : '400',
                    color: bold ? colors.text : LABEL,
                }}
            >
                {label}
            </Text>
            <Text
                style={{ fontSize: bold ? 17 : 14, fontWeight: bold ? '700' : '600', color: valueColor }}
            >
                {value}
            </Text>
        </View>
    );
}

// This month: what students paid, the contributions taken off, and what you keep.
function BreakdownCard({ gross, deducted, net }) {
    const [hidden, setHidden] = useState(true);
    const money = (n) => (hidden ? MASK : formatMoney(n));

    return (
        <View style={[cardStyle, { padding: 16, marginTop: 14 }]}>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                }}
            >
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
                    This month's breakdown
                </Text>
                <EyeButton hidden={hidden} onPress={() => setHidden((h) => !h)} />
            </View>
            <BreakdownRow label="Fees collected" value={money(gross)} />
            <BreakdownRow
                label="Contributions"
                value={hidden ? MASK : `− ${formatMoney(deducted)}`}
                valueColor={colors.danger}
            />
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
            <BreakdownRow label="Net income" value={money(net)} valueColor={colors.success} bold />
        </View>
    );
}

// Round arrow button for the month selector.
function ArrowButton({ icon, onPress, disabled = false }) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            hitSlop={8}
            style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: disabled ? 'rgba(107, 122, 144, 0.10)' : CHIP,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Ionicons name={icon} size={20} color={disabled ? colors.border : colors.text} />
        </Pressable>
    );
}

function FinanceContent() {
    const { classes } = useClasses();
    const { students, getStudentsByClass } = useStudents();
    const { payments } = usePayments();

    const [month, setMonth] = useState(currentMonthKey());
    const [classAmountsHidden, setClassAmountsHidden] = useState(true);
    const [studentAmountsHidden, setStudentAmountsHidden] = useState(true);
    const [studentClassId, setStudentClassId] = useState(null);
    const isCurrentMonth = month === currentMonthKey();

    const summary = getMonthSummary(classes, students, payments, month);
    const totalIncome = getTotalIncome(payments);

    const classMoney = (amount) => (classAmountsHidden ? MASK : formatMoney(amount));
    const studentMoney = (amount) => (studentAmountsHidden ? MASK : formatMoney(amount));

    // Student-wise section
    const studentClasses = summary.rows.map((r) => r.classItem);
    const selectedClass =
        studentClasses.find((c) => c.id === studentClassId) || studentClasses[0] || null;
    const studentRows = selectedClass
        ? getStudentIncomeRows(selectedClass, getStudentsByClass(selectedClass.id), payments, month)
        : [];
    const selectedPercent = selectedClass?.contributionPercent || 0;

    return (
        <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.surface }}>
            <ScrollView
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 36, paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
            >
                <Text style={screenTitleStyle}>Finance</Text>
                <Text style={screenSubtitleStyle}>Income after class contributions</Text>

                {/* Month selector */}
                <View
                    style={[
                        cardStyle,
                        {
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: 12,
                            marginTop: 24,
                        },
                    ]}
                >
                    <ArrowButton icon="chevron-back" onPress={() => setMonth(shiftMonth(month, -1))} />
                    <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>
                        {formatMonth(month)}
                    </Text>
                    <ArrowButton
                        icon="chevron-forward"
                        onPress={() => setMonth(shiftMonth(month, 1))}
                        disabled={isCurrentMonth}
                    />
                </View>

                {/* Summary tiles (net) */}
                <View style={{ flexDirection: 'row', gap: 14, marginTop: 14 }}>
                    <MoneyTile label="Collected" amount={summary.collected} valueColor={colors.success} />
                    <MoneyTile label="Pending" amount={summary.pending} valueColor={colors.danger} />
                </View>
                <View style={{ flexDirection: 'row', gap: 14, marginTop: 14 }}>
                    <StatCard
                        value={`${summary.paidCount}/${summary.studentCount}`}
                        label="Students Paid"
                        icon="people"
                        iconColor={colors.text}
                        valueColor={colors.text}
                    />
                    <MoneyTile label="Total Income" amount={totalIncome} valueColor={colors.text} />
                </View>
                <Text style={{ fontSize: 12, color: colors.muted, marginTop: 8 }}>
                    Collected, Pending and Total Income are after class contributions.
                </Text>

                <BreakdownCard gross={summary.gross} deducted={summary.deducted} net={summary.collected} />

                {/* Class-wise breakdown */}
                <SectionTitle
                    right={
                        <EyeButton
                            hidden={classAmountsHidden}
                            onPress={() => setClassAmountsHidden((h) => !h)}
                        />
                    }
                >
                    Class-wise Income
                </SectionTitle>
                <Text style={{ fontSize: 13, color: colors.muted, marginTop: -6, marginBottom: 12 }}>
                    Tap a class to record payments
                </Text>

                {summary.rows.length === 0 ? (
                    <View style={[cardStyle, { padding: 24, alignItems: 'center' }]}>
                        <Text style={{ fontSize: 14, textAlign: 'center', color: colors.muted }}>
                            No classes yet. Add a class and its students from the Classes tab.
                        </Text>
                    </View>
                ) : (
                    <View style={[cardStyle, { padding: 18, paddingBottom: 6 }]}>
                        {summary.rows.map((row) => {
                            const percent = row.classItem.contributionPercent || 0;
                            const line1 =
                                row.studentCount === 0 && row.gross === 0
                                    ? 'No students yet'
                                    : `${classMoney(row.collected)} of ${classMoney(row.due)} · ${row.paidCount}/${row.studentCount} paid`;
                            const subtitle =
                                percent > 0 && row.studentCount > 0
                                    ? `${line1}\nAfter ${contributionLabel(row.classItem)} (${percent}%)`
                                    : line1;

                            return (
                                <Pressable
                                    key={row.classItem.id}
                                    onPress={() => router.push(`/fees/${row.classItem.id}?month=${month}`)}
                                >
                                    <StatBar label={row.classItem.name} percent={row.percent} subtitle={subtitle} />
                                </Pressable>
                            );
                        })}
                    </View>
                )}

                {/* Student-wise income */}
                <SectionTitle
                    right={
                        <EyeButton
                            hidden={studentAmountsHidden}
                            onPress={() => setStudentAmountsHidden((h) => !h)}
                        />
                    }
                >
                    Student-wise Income
                </SectionTitle>

                {studentClasses.length === 0 ? (
                    <View style={[cardStyle, { padding: 24, alignItems: 'center' }]}>
                        <Text style={{ fontSize: 14, textAlign: 'center', color: colors.muted }}>
                            Add a class and its students to see their income here.
                        </Text>
                    </View>
                ) : (
                    <>
                        <ScrollView
                            horizontal
                            nestedScrollEnabled
                            showsHorizontalScrollIndicator={false}
                            style={{ marginBottom: 10 }}
                            contentContainerStyle={{ paddingRight: 14, alignItems: 'center' }}
                        >
                            {studentClasses.map((c) => {
                                const selected = c.id === selectedClass?.id;
                                return (
                                    <Pressable
                                        key={c.id}
                                        onPress={() => setStudentClassId(c.id)}
                                        style={{
                                            height: 38,
                                            paddingHorizontal: 18,
                                            borderRadius: 19,
                                            justifyContent: 'center',
                                            marginRight: 10,
                                            borderWidth: 1,
                                            borderColor: selected ? colors.primary : colors.border,
                                            backgroundColor: selected ? colors.primary : colors.card,
                                        }}
                                    >
                                        <Text
                                            numberOfLines={1}
                                            style={{
                                                fontSize: 14,
                                                fontWeight: '700',
                                                color: selected ? '#FFFFFF' : colors.text,
                                            }}
                                        >
                                            {c.name}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>

                        <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 12 }}>
                            {selectedPercent > 0
                                ? `Amounts are after ${contributionLabel(selectedClass)} (${selectedPercent}%). Tap a student to record a payment.`
                                : 'No contribution is deducted for this class. Tap a student to record a payment.'}
                        </Text>

                        {studentRows.length === 0 ? (
                            <View style={[cardStyle, { padding: 24, alignItems: 'center' }]}>
                                <Text style={{ fontSize: 14, textAlign: 'center', color: colors.muted }}>
                                    This class has no students yet.
                                </Text>
                            </View>
                        ) : (
                            studentRows.map(({ student, paid, gross, deducted, net }) => (
                                <Pressable
                                    key={student.id}
                                    onPress={() => router.push(`/fees/${selectedClass.id}?month=${month}`)}
                                    style={[
                                        cardStyle,
                                        {
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: 14,
                                            marginBottom: 12,
                                        },
                                    ]}
                                >
                                    <View
                                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 8 }}
                                    >
                                        <View
                                            style={{
                                                width: 38,
                                                height: 38,
                                                borderRadius: 19,
                                                backgroundColor: CHIP,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                marginRight: 12,
                                            }}
                                        >
                                            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }}>
                                                {student.rollNumber}
                                            </Text>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text
                                                numberOfLines={1}
                                                style={{ fontSize: 16, fontWeight: '700', color: colors.text }}
                                            >
                                                {student.name}
                                            </Text>
                                            <Text
                                                style={{
                                                    fontSize: 12,
                                                    marginTop: 2,
                                                    color: paid ? colors.success : colors.danger,
                                                }}
                                            >
                                                {paid ? 'Paid' : 'Pending'}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text
                                            style={{
                                                fontSize: 16,
                                                fontWeight: '700',
                                                color: paid ? colors.success : colors.muted,
                                            }}
                                        >
                                            {studentMoney(net)}
                                        </Text>
                                        {deducted > 0 ? (
                                            <Text style={{ fontSize: 11, marginTop: 2, color: colors.muted }}>
                                                {studentMoney(gross)} − {studentMoney(deducted)}
                                            </Text>
                                        ) : null}
                                    </View>
                                </Pressable>
                            ))
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

export default function Finance() {
    return (
        <FinanceAuthGate>
            <FinanceContent />
        </FinanceAuthGate>
    );
}