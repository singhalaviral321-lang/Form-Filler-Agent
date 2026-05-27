import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Onboarding from "./pages/Onboarding";
import Profile from "./pages/Profile";
import Resume from "./pages/Resume";
import Applications from "./pages/Applications";
import Settings from "./pages/Settings";
import Sidebar from "./components/Sidebar";
import { useState, useEffect } from "react";
import axios from "axios";

const API = "http://localhost:8000";

export default function App() {
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      try {
        const res = await axios.get(`${API}/profile`);
        if (res.data && res.data.id) {
          setHasProfile(true);
        }
      } catch (e) {
        setHasProfile(false);
      } finally {
        setLoading(false);
      }
    }
    check();
  }, []);

  if (loading) return null;

  return (
    <BrowserRouter>
      <div style={{ display: "flex" }}>
        {hasProfile && <Sidebar />}
        <div style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Navigate to="/onboarding" replace />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/resume" element={<Resume />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
