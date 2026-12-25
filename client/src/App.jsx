import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { MatchLayout } from "./layouts/MatchLayout";
import { LivePage } from "./pages/Live";
import { LoginPage } from "./pages/Login";
import { MatchesPage } from "./pages/Matches";
import { SignupPage } from "./pages/Signup";
import { LeaderboardPage } from "./pages/Leaderboard";
import { PredictPage } from "./pages/Predict";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-svh bg-stone-950 text-stone-100">
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route
              path="/signup"
              element={
                <GuestRoute>
                  <SignupPage />
                </GuestRoute>
              }
            />
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/matches"
              element={
                <ProtectedRoute>
                  <MatchesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/matches/:matchId"
              element={
                <ProtectedRoute>
                  <MatchLayout />
                </ProtectedRoute>
              }
            />
            <Route index element={<LivePage />} />
            <Route
              path="predict"
              element={<PredictPage/>}
            />
            <Route
              path="leaderboard"
              element={<LeaderboardPage/>}
            />
            {/* <Route path="chat" element={<ComingSoon title="Fan Chat" />} />
            <Route path="ask" element={<ComingSoon title="Ask the Match" />} /> */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
