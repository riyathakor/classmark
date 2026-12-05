// Sessions are a monthly allotment (e.g. 14 per month) that renews every
// calendar month. A session is "used" on every date where the student was
// marked Present OR Absent. Students marked "No session" are left out of that
// date's record, so they never count.

export function monthOf(dateKey) {
    return dateKey.slice(0, 7); // 'YYYY-MM'
}

// How many sessions the student gets in a given month ('YYYY-MM'); null = no limit.
// Each plan entry applies from its month onward, so changing the number later
// never touches earlier months. Older students only have a single totalSessions
// number, which is read as "per month, from the start".
export function getMonthlySessions(student, month) {
    const plan =
        student.sessionPlan && student.sessionPlan.length
            ? student.sessionPlan
            : student.totalSessions != null
                ? [{ from: '0000-00', sessions: student.totalSessions }]
                : [];

    let result = null;
    [...plan]
        .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
        .forEach((p) => {
            if (p.from <= month) result = p.sessions;
        });
    return result;
}

// Sessions used in one month. The date being edited can be left out.
export function getSessionsUsed(studentId, allRecords, month, excludeDate = null) {
    let used = 0;
    allRecords.forEach((r) => {
        if (monthOf(r.date) !== month) return;
        if (excludeDate && r.date === excludeDate) return;
        if (r.records.some((entry) => entry.studentId === studentId)) used++;
    });
    return used;
}

// Session picture for one student on one date (uses that date's month).
export function getSessionInfo(student, allRecords, dateKey) {
    const month = monthOf(dateKey);
    const used = getSessionsUsed(student.id, allRecords, month, dateKey);
    const total = getMonthlySessions(student, month);
    const remaining = total == null ? Infinity : total - used;
    return { used, total, remaining, locked: remaining <= 0 };
}

// Present / absent / used counts for one student within one month.
export function getStudentSessionStats(studentId, allRecords, month) {
    let present = 0;
    let absent = 0;
    allRecords.forEach((r) => {
        if (monthOf(r.date) !== month) return;
        const entry = r.records.find((e) => e.studentId === studentId);
        if (!entry) return;
        if (entry.status === 'present') present++;
        else if (entry.status === 'absent') absent++;
    });
    return { present, absent, used: present + absent };
}