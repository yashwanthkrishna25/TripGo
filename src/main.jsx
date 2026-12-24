import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { Layout } from "@/components/layout/Layout";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import "./index.css";

const HomePage = lazy(() => import("@/pages/HomePage"));
const AuthPage = lazy(() => import("@/pages/AuthPage"));
const CreateTripPage = lazy(() => import("@/pages/CreateTripPage"));
const ViewTripPage = lazy(() => import("@/pages/ViewTripPage"));
const MyTripsPage = lazy(() => import("@/pages/MyTripsPage"));
const AdminDashboardPage = lazy(() => import("@/pages/AdminDashboardPage"));
const AIConciergePage = lazy(() => import("@/pages/AIConciergePage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const FeedbackPage = lazy(() => import("@/pages/FeedbackPage"));
const PrivacyPolicyPage = lazy(() =>
  import("@/pages/LegalPages").then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsConditionsPage = lazy(() =>
  import("@/pages/LegalPages").then((m) => ({ default: m.TermsConditionsPage }))
);
const PricingPolicyPage = lazy(() =>
  import("@/pages/LegalPages").then((m) => ({ default: m.PricingPolicyPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

const withSuspense = (el) => <Suspense fallback={<RouteFallback />}>{el}</Suspense>;

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: withSuspense(<HomePage />) },
      { path: "auth", element: withSuspense(<AuthPage />) },
      { path: "create-trip", element: withSuspense(<CreateTripPage />) },
      { path: "view-trip/:tripId", element: withSuspense(<ViewTripPage />) },
      { path: "my-trips", element: withSuspense(<MyTripsPage />) },
      { path: "ai-concierge", element: withSuspense(<AIConciergePage />) },
      { path: "feedback", element: withSuspense(<FeedbackPage />) },
      { path: "settings", element: withSuspense(<SettingsPage />) },
      { path: "admin", element: withSuspense(<AdminDashboardPage />) },
      { path: "privacy-policy", element: withSuspense(<PrivacyPolicyPage />) },
      { path: "terms", element: withSuspense(<TermsConditionsPage />) },
      { path: "pricing-policy", element: withSuspense(<PricingPolicyPage />) },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <AuthProvider>
          <Toaster position="top-right" richColors />
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
