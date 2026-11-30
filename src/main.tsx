
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./app/App.tsx";
import i18n from "./i18n";
import { preloadPageFor } from "./app/pages/routes";
import "./styles/index.css";

const container = document.getElementById("root")!;

// Les pages pré-rendues arrivent avec leur HTML : on charge d'abord la langue de l'URL et
// le fichier de la page, pour que le premier rendu React corresponde exactement à ce HTML,
// sans suspendre, puis on l'hydrate.
const urlLang = window.location.pathname.split("/")[1];
const language = ["fr", "en", "de"].includes(urlLang) ? i18n.changeLanguage(urlLang) : Promise.resolve();
const ready = Promise.allSettled([language, preloadPageFor(window.location.pathname)]);

if (container.hasChildNodes()) {
  ready.then(() => hydrateRoot(container, <App />));
} else {
  ready.then(() => createRoot(container).render(<App />));
}
