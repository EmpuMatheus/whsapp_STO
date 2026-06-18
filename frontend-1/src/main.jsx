import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

import VerificatorList from "./pages/VerificatorList";
import AddVerificator from "./pages/AddVerificator";
import EditVerificator from "./pages/EditVerificator";

import Items from "./pages/Items";
import Warehouses from "./pages/Warehouses";
import Counters from "./pages/Counters";

import WhsDigital from "./pages/WhsDigital";
import ItemOnHand from "./pages/ItemOnHand";

import MyStoTags from "./pages/MyStoTags";
import StoTagGenerate from "./pages/StoTagGenerate";
import StoTags from "./pages/StoTags";
import Located from "./pages/Located";
import ProtectedRoute from "./components/ProtectedRoute";

import "./index.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ================= LOGIN ================= */}
        <Route path="/login" element={<Login />} />

        {/* ================= DASHBOARD ================= */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* ================= MASTER DATA (admin only) ================= */}
        <Route
          path="/verificator"
          element={
            <ProtectedRoute adminOnly>
              <VerificatorList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verificator/add"
          element={
            <ProtectedRoute adminOnly>
              <AddVerificator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verificator/edit/:id"
          element={
            <ProtectedRoute adminOnly>
              <EditVerificator />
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

        {/* ================= TRANSACTION ================= */}
        <Route
          path="/whs"
          element={
            <ProtectedRoute>
              <WhsDigital />
            </ProtectedRoute>
          }
        />
        {/* ================= STO TAG ================= */}
        <Route
          path="/sto-tags"
          element={
            <ProtectedRoute adminOnly>
              <StoTagGenerate />
            </ProtectedRoute>
          }
        />

        {/* VERIFICATOR */}
        <Route
          path="/my-tags"
          element={
            <ProtectedRoute>
              <MyStoTags />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sto-tags"
          element={
            <ProtectedRoute>
              <StoTags />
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
