import { getItem, setItem } from './asyncStorageHelpers';
import { STORAGE_KEYS } from './storageKeys';
import { getMonthlySessions } from '../utils/sessions';
import { currentMonthKey } from '../utils/fees';

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getAllStudents() {
  return getItem(STORAGE_KEYS.STUDENTS, []);
}

export async function getStudentsByClass(classId) {
  const all = await getAllStudents();
  return all
    .filter((s) => s.classId === classId)
    .sort((a, b) => a.rollNumber - b.rollNumber);
}

async function getNextRollNumber(classId) {
  const classStudents = await getStudentsByClass(classId);
  if (classStudents.length === 0) return 1;
  return Math.max(...classStudents.map((s) => s.rollNumber)) + 1;
}

export async function addStudent(classId, name, monthlyFee, sessionsPerMonth) {
  const all = await getAllStudents();
  const rollNumber = await getNextRollNumber(classId);
  const newStudent = {
    id: generateId(),
    classId,
    name: name.trim(),
    rollNumber,
    monthlyFee,
    // The plan lists "from this month onward, N sessions per month".
    sessionPlan: [{ from: '0000-00', sessions: sessionsPerMonth }],
    createdAt: new Date().toISOString(),
  };
  await setItem(STORAGE_KEYS.STUDENTS, [...all, newStudent]);
  return newStudent;
}

// applyFrom is 'YYYY-MM'. Earlier months keep the sessions they had.
export async function updateStudent(
  id,
  name,
  monthlyFee,
  sessionsPerMonth,
  applyFrom = currentMonthKey()
) {
  const all = await getAllStudents();
  const updated = all.map((s) => {
    if (s.id !== id) return s;

    // Older students only have a single totalSessions number.
    const plan =
      s.sessionPlan && s.sessionPlan.length
        ? s.sessionPlan
        : s.totalSessions != null
          ? [{ from: '0000-00', sessions: s.totalSessions }]
          : [];

    // Keep everything before the chosen month, add the new number from there on.
    const before = plan.filter((p) => p.from < applyFrom);
    const alreadyThatNumber = getMonthlySessions({ sessionPlan: before }, applyFrom) === sessionsPerMonth;
    const nextPlan = alreadyThatNumber
      ? before
      : [...before, { from: applyFrom, sessions: sessionsPerMonth }];

    const { totalSessions, ...rest } = s; // drop the old single-number field
    return { ...rest, name: name.trim(), monthlyFee, sessionPlan: nextPlan };
  });
  await setItem(STORAGE_KEYS.STUDENTS, updated);
  return updated;
}

export async function removeStudent(id) {
  const all = await getAllStudents();
  const updated = all.filter((s) => s.id !== id);
  await setItem(STORAGE_KEYS.STUDENTS, updated);
  return updated;
}