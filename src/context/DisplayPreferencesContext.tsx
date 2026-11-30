import React, { createContext, useContext, useEffect, useState } from 'react';

interface DisplayPreferencesContextValue {
  showLogos: boolean;
  setShowLogos: React.Dispatch<React.SetStateAction<boolean>>;
  toggleShowLogos: () => void;
}

const DisplayPreferencesContext = createContext<DisplayPreferencesContextValue>({
  showLogos: true,
  setShowLogos: () => {},
  toggleShowLogos: () => {},
});

const SHOW_LOGOS_KEY = 'unl_show_logos';

export const DisplayPreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [showLogos, setShowLogos] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(SHOW_LOGOS_KEY);
        if (stored === 'false') return false;
      } catch {
        // ignore storage errors
      }
    }
    return true;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_LOGOS_KEY, String(showLogos));
    } catch {
      // ignore storage errors
    }
  }, [showLogos]);

  const toggleShowLogos = () => setShowLogos((prev) => !prev);

  return (
    <DisplayPreferencesContext.Provider value={{ showLogos, setShowLogos, toggleShowLogos }}>
      {children}
    </DisplayPreferencesContext.Provider>
  );
};

export function useDisplayPreferences(): DisplayPreferencesContextValue {
  return useContext(DisplayPreferencesContext);
}
