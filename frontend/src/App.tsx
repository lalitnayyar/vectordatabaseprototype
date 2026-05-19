import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { CrmPage } from "./pages/CrmPage";
import { ChatPage } from "./pages/ChatPage";
import { LogsPage } from "./pages/LogsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CrmPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/logs" element={<LogsPage />} />
      </Route>
    </Routes>
  );
}
