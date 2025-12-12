import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Import all your pages
import Home from "./pages/Home";
import AIAssistant from "./pages/AIAssistant";
import EmergencySOS from "./pages/EmergencySOS";
import LifeLink from "./pages/LifeLink";
import MedicalRecords from "./pages/MedicalRecords";
import MedicationRefill from "./pages/MedicationRefill";
import PeriodTracker from "./pages/PeriodTracker";
import Profile from "./pages/Profile";
import ViewRecord from "./pages/ViewRecord";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ai" element={<AIAssistant />} />
        <Route path="/sos" element={<EmergencySOS />} />
        <Route path="/lifelink" element={<LifeLink />} />
        <Route path="/records" element={<MedicalRecords />} />
        <Route path="/medication" element={<MedicationRefill />} />
        <Route path="/period" element={<PeriodTracker />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/view-record" element={<ViewRecord />} />
      </Routes>
    </Router>
  );
}

export default App;
