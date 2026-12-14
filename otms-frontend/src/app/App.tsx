import { Suspense } from "react";
import { RouterProvider } from "react-router-dom";

import LoadingSpinner from "../components/common/LoadingSpinner";
import AppProviders from "./providers";
import { router } from "./router";

export default function App() {
  return (
    <AppProviders>
      <Suspense fallback={<LoadingSpinner />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  );
}
