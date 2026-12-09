import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar/Sidebar";
import Topbar from "./components/Topbar/Topbar";
import Overview from "./pages/Overview/Overview";
import Orders from "./pages/Orders/Orders";
import MenuItems from "./pages/MenuItems/MenuItems";
import Analytics from "./pages/Analytics/Analytics";
import "./App.css";

const VALID_PAGES = ["overview", "orders", "menu", "analytics"];

function getInitialPage() {
  if (typeof window === "undefined") return "overview";
  const hash = window.location.hash.replace(/^#/, "");
  return VALID_PAGES.includes(hash) ? hash : "overview";
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = (pageId) => {
    const target = VALID_PAGES.includes(pageId) ? pageId : "overview";
    setActivePage(target);
    if (window.location.hash !== `#${target}`) {
      window.history.pushState(null, "", `#${target}`);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  };

  useEffect(() => {
    const handleHashChange = () => {
      setActivePage(getInitialPage());
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case "orders":
        return <Orders />;
      case "menu":
        return <MenuItems />;
      case "analytics":
        return <Analytics />;
      case "overview":
      default:
        return <Overview onNavigate={navigate} />;
    }
  };

  return (
    <div className="admin-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="admin-main">
        <Topbar
          activePage={activePage}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNavigate={navigate}
        />

        <main className="admin-content">{renderPage()}</main>
      </div>
    </div>
  );
}
