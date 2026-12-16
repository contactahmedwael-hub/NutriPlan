import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type FoodEntry = {
  id: string;
  name: string;
  image: string;
  loggedAt: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
};

export type WeightCheckIn = { date: string; weightKg: number };
export type ConsentState = { photo: boolean; voice: boolean };

export type UserNutritionProfile = {
  age: number;
  sex: "female" | "male" | "unspecified" | "";
  heightCm: number;
  weightKg: number;
  activity: "sedentary" | "light" | "moderate" | "high";
  goal: "lose" | "maintain" | "gain_muscle" | "gain_weight" | "performance" | "gain";
  resistanceTrainingDaysPerWeek?: number;
  trainingExperience?: "new" | "consistent" | "experienced";
  bodyFatPercent?: number;
  calorieTargetAdjustment?: number;
};

type NutritionState = { foodLog: FoodEntry[]; favorites: string[]; userProfile: UserNutritionProfile | null; weightCheckIns: WeightCheckIn[]; consent: ConsentState; hydrationMl: number; hydrationDate: string; hasHydrated: boolean };
const initialState: NutritionState = { foodLog: [], favorites: [], userProfile: null, weightCheckIns: [], consent: { photo: false, voice: false }, hydrationMl: 0, hydrationDate: "", hasHydrated: false };

const nutritionSlice = createSlice({
  name: "nutrition",
  initialState,
  reducers: {
    hydrateState(_state, action: PayloadAction<Partial<NutritionState>>) {
      return { foodLog: action.payload.foodLog || [], favorites: action.payload.favorites || [], userProfile: action.payload.userProfile || null, weightCheckIns: action.payload.weightCheckIns || [], consent: action.payload.consent || { photo: false, voice: false }, hydrationMl: action.payload.hydrationMl || 0, hydrationDate: action.payload.hydrationDate || "", hasHydrated: true };
    },
    addFoodEntry(state, action: PayloadAction<FoodEntry>) {
      state.foodLog.unshift(action.payload);
    },
    removeFoodEntry(state, action: PayloadAction<string>) {
      state.foodLog = state.foodLog.filter((entry) => entry.id !== action.payload);
    },
    clearFoodLog(state) {
      state.foodLog = [];
    },
    setUserProfile(state, action: PayloadAction<UserNutritionProfile>) {
      state.userProfile = action.payload;
    },
    addWeightCheckIn(state, action: PayloadAction<WeightCheckIn>) {
      const existing = state.weightCheckIns.findIndex((entry) => entry.date === action.payload.date);
      if (existing >= 0) state.weightCheckIns[existing] = action.payload;
      else state.weightCheckIns.push(action.payload);
      state.weightCheckIns.sort((a, b) => a.date.localeCompare(b.date));
    },
    toggleFavorite(state, action: PayloadAction<string>) {
      const index = state.favorites.indexOf(action.payload);
      if (index >= 0) state.favorites.splice(index, 1);
      else state.favorites.push(action.payload);
    },
    setConsent(state, action: PayloadAction<ConsentState>) {
      state.consent = action.payload;
    },
    setHydration(state, action: PayloadAction<{ date: string; ml: number }>) {
      state.hydrationDate = action.payload.date;
      state.hydrationMl = Math.max(0, action.payload.ml);
    },
    resetAllData() {
      return { ...initialState, hasHydrated: true };
    },
  },
});

export const { hydrateState, addFoodEntry, removeFoodEntry, clearFoodLog, setUserProfile, addWeightCheckIn, toggleFavorite, setConsent, setHydration, resetAllData } = nutritionSlice.actions;
export const makeStore = () => configureStore({ reducer: { nutrition: nutritionSlice.reducer } });
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
