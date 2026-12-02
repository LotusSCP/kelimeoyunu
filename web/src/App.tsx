import { Navigate, Route, Routes } from "react-router-dom";
import { BuzzPage } from "./buzz/BuzzPage";
import { DisplayPage } from "./display/DisplayPage";
import { HostPage } from "./host/HostPage";

export function App() {
  return (
    <Routes>
      <Route path="/display" element={<DisplayPage />} />
      <Route path="/host" element={<HostPage />} />
      <Route path="/buzz" element={<BuzzPage />} />
      <Route path="/" element={<Navigate to="/host" replace />} />
    </Routes>
  );
}
