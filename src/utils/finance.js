import { getStudentFee, deductionOf, netOf } from './fees';

// Net income from one payment, using the percentage saved with that payment.
export function getPaymentNet(payment) {
    return netOf(payment.amount, payment.contributionPercent || 0);
}

export function getTotalIncome(payments) {
    return payments.reduce((sum, p) => sum + getPaymentNet(p), 0);
}

// Per-class and overall numbers for one month ('YYYY-MM'). All money figures are NET
// (after the class contribution) except `gross`, which is what students paid.
export function getMonthSummary(classes, students, payments, month) {
    const monthPayments = payments.filter((p) => p.month === month);

    const rows = classes.map((c) => {
        const classPercent = c.contributionPercent || 0;
        const classStudents = students.filter((s) => s.classId === c.id);
        const classPayments = monthPayments.filter((p) => p.classId === c.id);
        const paidIds = new Set(classPayments.map((p) => p.studentId));

        let gross = 0;
        let deducted = 0;
        classPayments.forEach((p) => {
            gross += p.amount;
            deducted += deductionOf(p.amount, p.contributionPercent || 0);
        });
        const collected = gross - deducted;

        let pending = 0;
        let pendingGross = 0;
        let paidCount = 0;
        classStudents.forEach((s) => {
            if (paidIds.has(s.id)) {
                paidCount++;
            } else if (c.isActive) {
                const fee = getStudentFee(s);
                pendingGross += fee;
                pending += netOf(fee, classPercent);
            }
        });

        const due = collected + pending;
        const grossDue = gross + pendingGross;
        const percent = grossDue > 0 ? Math.round((gross / grossDue) * 100) : null;

        return {
            classItem: c,
            gross,
            deducted,
            collected,
            pending,
            due,
            percent,
            paidCount,
            studentCount: classStudents.length,
        };
    });

    // Show active classes, plus inactive ones only if they collected money that month.
    const visibleRows = rows.filter((r) => r.classItem.isActive || r.gross > 0);
    const activeRows = rows.filter((r) => r.classItem.isActive);
    const sum = (list, key) => list.reduce((total, r) => total + r[key], 0);

    return {
        rows: visibleRows,
        gross: sum(rows, 'gross'),
        deducted: sum(rows, 'deducted'),
        collected: sum(rows, 'collected'),
        pending: sum(rows, 'pending'),
        paidCount: sum(activeRows, 'paidCount'),
        studentCount: sum(activeRows, 'studentCount'),
    };
}

// One row per student of a class for the chosen month.
// Paid students use the percentage saved with their payment; unpaid students
// use the class's current percentage.
export function getStudentIncomeRows(classItem, students, payments, month) {
    const classPercent = classItem.contributionPercent || 0;

    return students.map((student) => {
        const payment = payments.find((p) => p.studentId === student.id && p.month === month);
        if (payment) {
            const percent = payment.contributionPercent || 0;
            return {
                student,
                paid: true,
                gross: payment.amount,
                deducted: deductionOf(payment.amount, percent),
                net: netOf(payment.amount, percent),
                percent,
            };
        }
        const fee = getStudentFee(student);
        return {
            student,
            paid: false,
            gross: fee,
            deducted: deductionOf(fee, classPercent),
            net: netOf(fee, classPercent),
            percent: classPercent,
        };
    });
}