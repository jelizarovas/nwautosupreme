import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { App } from "./App.jsx";
import { refreshCatalogue, subscribeCatalogue } from "./lib/catalogue.js";

const root = createRoot(document.getElementById("root"));
const render = () => root.render(<StrictMode><App /></StrictMode>);
subscribeCatalogue(render);
render();
void refreshCatalogue();
