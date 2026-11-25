import { getItem, setItem } from './asyncStorageHelpers';
import { STORAGE_KEYS } from './storageKeys';

function generateId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getClasses() {
    return getItem(STORAGE_KEYS.CLASSES, []);
}

export async function addClass(name, contributionName = '', contributionPercent = null) {
    const classes = await getClasses();
    const newClass = {
        id: generateId(),
        name: name.trim(),
        contributionName,
        contributionPercent,
        isActive: true,
        createdAt: new Date().toISOString(),
    };
    await setItem(STORAGE_KEYS.CLASSES, [...classes, newClass]);
    return newClass;
}

export async function updateClass(id, name, contributionName = '', contributionPercent = null) {
    const classes = await getClasses();
    const updated = classes.map((c) =>
        c.id === id ? { ...c, name: name.trim(), contributionName, contributionPercent } : c
    );
    await setItem(STORAGE_KEYS.CLASSES, updated);
    return updated;
}

export async function toggleClassActive(id) {
    const classes = await getClasses();

    const updated = classes.map((c) =>
        c.id === id
            ? { ...c, isActive: !c.isActive }
            : c
    );

    await setItem(STORAGE_KEYS.CLASSES, updated);

    return updated;
}

// Delete class
export async function deleteClass(id) {
    const classes = await getClasses();

    const updated = classes.filter((c) => c.id !== id);

    await setItem(STORAGE_KEYS.CLASSES, updated);

    return updated;
}