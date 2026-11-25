import { createContext, useContext, useEffect, useReducer } from 'react';
import * as classStorage from '../storage/classStorage';

const ClassContext = createContext(null);

const initialState = {
  isLoading: true,
  classes: [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_CLASSES':
      return {
        ...state,
        isLoading: false,
        classes: action.classes,
      };

    default:
      return state;
  }
}

export function ClassProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  async function refresh() {
    const classes = await classStorage.getClasses();
    dispatch({ type: 'SET_CLASSES', classes });
  }

  useEffect(() => {
    refresh();
  }, []);

  async function addClass(name, contributionName, contributionPercent) {
    await classStorage.addClass(name, contributionName, contributionPercent);
    await refresh();
  }

  async function updateClass(id, name, contributionName, contributionPercent) {
    await classStorage.updateClass(id, name, contributionName, contributionPercent);
    await refresh();
  }

  async function toggleClassActive(id) {
    await classStorage.toggleClassActive(id);
    await refresh();
  }

  // Delete class
  async function deleteClass(id) {
    await classStorage.deleteClass(id);
    await refresh();
  }

  return (
    <ClassContext.Provider
      value={{
        ...state,
        addClass,
        updateClass,
        toggleClassActive,
        deleteClass,
        refresh,
      }}
    >
      {children}
    </ClassContext.Provider>
  );
}

export function useClasses() {
  const ctx = useContext(ClassContext);

  if (!ctx) {
    throw new Error('useClasses must be used within ClassProvider');
  }

  return ctx;
}