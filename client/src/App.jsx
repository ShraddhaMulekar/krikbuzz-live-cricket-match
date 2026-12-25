import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { MatchLayout } from "./layouts/MatchLayout";
import { LeaderboardPage } from "./pages/Leaderboard";
import { LivePage } from "./pages/Live";
import { LoginPage } from "./pages/Login";
import { MatchesPage } from "./pages/Matches";
import { PredictPage } from "./pages/Predict";
import { SignupPage } from "./pages/Signup";
import { ChatPage } from "./pages/Chat";

function ComingSoon({ title }) {
  return (
    <p className="mt-4 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-sm text-stone-400">
      {title} — coming in the next feature step.
    </p>
  );
}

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
            >
              <Route index element={<LivePage />} />
              <Route path="predict" element={<PredictPage />} />
              <Route path="leaderboard" element={<LeaderboardPage />} />
              <Route path="chat" element={<ChatPage/>} />
              <Route path="ask" element={<ComingSoon title="Ask the Match" />} />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;