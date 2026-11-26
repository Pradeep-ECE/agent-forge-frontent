import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { UploadGuardProvider } from "./context/UploadGuardContext";
import AuthPage from "./pages/AuthPage";
import Layout from "./components/Layout";
import OverviewPage from "./pages/OverviewPage";
import AgentsPage from "./pages/AgentsPage";
import ToolsPage from "./pages/ToolsPage";
import DocumentsPage from "./pages/DocumentsPage";
import PlaygroundPage from "./pages/PlaygroundPage";

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <UploadGuardProvider>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="agents" element={<AgentsPage />} />
              <Route path="tools" element={<ToolsPage />} />
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="playground" element={<PlaygroundPage />} />
            </Route>
          </Routes>
        </UploadGuardProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}