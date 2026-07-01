import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";

import UserManagement from "./pages/UserManagement";
import AddUser from "./pages/AddUser";
import EditUser from "./pages/EditUser";

import Items from "./pages/Items";
import Warehouses from "./pages/Warehouses";
import Counters from "./pages/Counters";

import WhsDigital from "./pages/WhsDigital";
import InputWhsDigital from "./pages/InputWhsDigital";
import ItemOnHand from "./pages/ItemOnHand";

import MyStoTags from "./pages/MyStoTags";
import StoTags from "./pages/StoTags";
import Located from "./pages/Located";
import GenerateTags from "./pages/GenerateTags";
import Settings from "./pages/Settings";
import ProtectedRoute from "./components/ProtectedRoute";

import "./index.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ================= LOGIN ================= */}
        <Route path="/login" element={<Login />} />

        {/* ================= ROOT → List Tags ================= */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Navigate to="/sto-tags" replace />
            </ProtectedRoute>
          }
        />

        {/* ================= MASTER DATA (admin only) ================= */}
        <Route
          path="/verificator"
          element={
            <ProtectedRoute adminOnly>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verificator/add"
          element={
            <ProtectedRoute adminOnly>
              <AddUser />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verificator/edit/:id"
          element={
            <ProtectedRoute adminOnly>
              <EditUser />
            </ProtectedRoute>
          }
        />
        <Route
          path="/user"
          element={
            <ProtectedRoute adminOnly>
              <UserManagement />
            </ProtectedRoute>
          }
        />
        <Route
          path="/user/add"
          element={
            <ProtectedRoute adminOnly>
              <AddUser />
            </ProtectedRoute>
          }
        />
        <Route
          path="/user/edit/:id"
          element={
            <ProtectedRoute adminOnly>
              <EditUser />
            </ProtectedRoute>
          }
        />

        <Route
          path="/items"
          element={
            <ProtectedRoute adminOnly>
              <Items />
            </ProtectedRoute>
          }
        />

        <Route
          path="/warehouses"
          element={
            <ProtectedRoute adminOnly>
              <Warehouses />
            </ProtectedRoute>
          }
        />

        <Route
          path="/counters"
          element={
            <ProtectedRoute adminOnly>
              <Counters />
            </ProtectedRoute>
          }
        />

        <Route
          path="/onhand"
          element={
            <ProtectedRoute adminOnly>
              <ItemOnHand />
            </ProtectedRoute>
          }
        />

        <Route
          path="/located"
          element={
            <ProtectedRoute adminOnly>
              <Located />
            </ProtectedRoute>
          }
        />

        {/* ================= WHS DIGITAL ================= */}
        <Route
          path="/whs"
          element={
            <ProtectedRoute>
              <WhsDigital />
            </ProtectedRoute>
          }
        />
        <Route
          path="/input-whs-digital"
          element={
            <ProtectedRoute>
              <InputWhsDigital />
            </ProtectedRoute>
          }
        />
        <Route
          path="/generate"
          element={
            <ProtectedRoute adminOnly>
              <GenerateTags />
            </ProtectedRoute>
          }
        />
        {/* ================= VERIFICATOR TAGS ================= */}
        <Route
          path="/my-tags"
          element={
            <ProtectedRoute>
              <MyStoTags />
            </ProtectedRoute>
          }
        />

        {/* ================= TAGS LIST (semua user) ================= */}
        <Route
          path="/sto-tags"
          element={
            <ProtectedRoute>
              <StoTags />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute superAdminOnly>
              <Settings />
            </ProtectedRoute>
          }
        />

        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
