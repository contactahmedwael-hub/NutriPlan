"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Provider, useDispatch, useSelector } from "react-redux";
import { ToastContainer } from "react-toastify";
import { hydrateState, makeStore, type AppDispatch, type AppStore, type RootState } from "../lib/store";

function PersistenceBridge() {
  const dispatch = useDispatch<AppDispatch>();
  const nutrition = useSelector((state: RootState) => state.nutrition);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const foodLog = JSON.parse(localStorage.getItem("nutriplan:foodlog") || "[]");
      const favorites = JSON.parse(localStorage.getItem("nutriplan:favorites") || "[]");
      const userProfile = JSON.parse(localStorage.getItem("nutriplan:profile") || "null");
      const weightCheckIns = JSON.parse(localStorage.getItem("nutriplan:weight-checkins") || "[]");
      const consent = JSON.parse(localStorage.getItem("nutriplan:consent") || "null");
      const hydration = JSON.parse(localStorage.getItem("nutriplan:hydration") || "{}");
      dispatch(hydrateState({ foodLog, favorites, userProfile, weightCheckIns, consent, hydrationMl: hydration.ml, hydrationDate: hydration.date }));
    } catch {
      dispatch(hydrateState({ foodLog: [], favorites: [], userProfile: null }));
    }
    setHydrated(true);
  }, [dispatch]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const empty = !nutrition.foodLog.length && !nutrition.favorites.length && !nutrition.userProfile && !nutrition.weightCheckIns.length && !nutrition.hydrationMl && !nutrition.consent.photo && !nutrition.consent.voice;
      if (empty) {
        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
          const key = localStorage.key(index);
          if (key?.startsWith("nutriplan:")) localStorage.removeItem(key);
        }
        return;
      }
      localStorage.setItem("nutriplan:foodlog", JSON.stringify(nutrition.foodLog));
      localStorage.setItem("nutriplan:favorites", JSON.stringify(nutrition.favorites));
      localStorage.setItem("nutriplan:weight-checkins", JSON.stringify(nutrition.weightCheckIns));
      localStorage.setItem("nutriplan:consent", JSON.stringify(nutrition.consent));
      localStorage.setItem("nutriplan:hydration", JSON.stringify({ ml: nutrition.hydrationMl, date: nutrition.hydrationDate }));
      if (nutrition.userProfile) localStorage.setItem("nutriplan:profile", JSON.stringify(nutrition.userProfile));
      else localStorage.removeItem("nutriplan:profile");
    } catch {
      // In-memory Redux state remains usable when browser storage is unavailable.
    }
  }, [hydrated, nutrition]);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (!storeRef.current) storeRef.current = makeStore();
  return (
    <Provider store={storeRef.current}>
      <PersistenceBridge />
      {children}
      <ToastContainer position="bottom-right" autoClose={2600} theme="colored" />
    </Provider>
  );
}
