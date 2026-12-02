import { MotionConfig } from "motion/react";
import MainLayout from "./components/MainLayout";
import { AppProvider } from "./contexts/AppContext";

export default function App() {
  return (
    <AppProvider>
      <MotionConfig reducedMotion="user">
        <MainLayout />
      </MotionConfig>
    </AppProvider>
  );
}
