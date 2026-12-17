import { Route, Routes } from "react-router";

import { Layout } from "./components/layout.tsx";
import { Home } from "./pages/home.tsx";
import { NotFound } from "./pages/not-found.tsx";
import { Play } from "./pages/play.tsx";
import { Results } from "./pages/results.tsx";

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="play" element={<Play />} />
      <Route path="results" element={<Results />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
);
