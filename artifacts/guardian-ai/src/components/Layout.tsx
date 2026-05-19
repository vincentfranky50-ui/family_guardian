import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Shield, LayoutDashboard, Map, Bell, Users, Brain,
  Watch, Phone, Settings, Sun, Moon, ChevronRight,
  AlertTriangle
} from "lucide-react";
import { useGetDashboardSummary } from "@workspace/api-client-react";

const navItems = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/map", label: "Carte en temps réel", icon: Map },
  { href: "/alerts", label: "Centre d'alertes", icon: Bell },
  { href: "/children", label: "Profils enfants", icon: Users },
  { href: "/ai", label: "Analyse IA", icon: Brain },
  { href: "/devices", label: "Bracelets IoT", icon: Watch },
  { href: "/contacts", label: "Contacts urgence", icon: Phone },
  { href: "/settings", label: "Paramètres", icon: Settings },
];

function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("guardian-theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("guardian-theme", dark ? "dark" : "light");
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { dark, toggle } = useTheme();
  const { data: summary } = useGetDashboardSummary();
  const hasActiveAlerts = (summary?.activeAlerts ?? 0) > 0;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col bg-sidebar border-r border-sidebar-border">
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-sidebar-foreground font-bold text-sm tracking-wide">Guardian AI</div>
            <div className="text-xs text-muted-foreground">Protection Familiale</div>
          </div>
        </div>

        {/* Status bar */}
        <div className="px-4 py-3 border-b border-sidebar-border">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${hasActiveAlerts ? "bg-destructive/15 text-destructive border border-destructive/25" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"}`}>
            <div className={`w-2 h-2 rounded-full ${hasActiveAlerts ? "bg-destructive pulse-ring" : "bg-emerald-400"}`} />
            {hasActiveAlerts
              ? `${summary!.activeAlerts} alerte${summary!.activeAlerts > 1 ? "s" : ""} active${summary!.activeAlerts > 1 ? "s" : ""}`
              : "Famille en sécurité"
            }
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = location === href;
            const isAlerts = href === "/alerts";
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
                data-testid={`nav-${href.replace("/", "") || "dashboard"}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1">{label}</span>
                {isAlerts && hasActiveAlerts && (
                  <span className="w-5 h-5 rounded-full bg-destructive text-white text-xs flex items-center justify-center font-bold">
                    {Math.min(summary!.activeAlerts, 9)}
                  </span>
                )}
                {active && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* Theme toggle + version */}
        <div className="p-4 border-t border-sidebar-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">v2.1.4 — Secure</span>
          <button
            onClick={toggle}
            className="w-8 h-8 rounded-lg bg-sidebar-accent text-sidebar-foreground flex items-center justify-center hover:bg-sidebar-accent/80 transition-colors"
            data-testid="button-theme-toggle"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Active alert banner */}
        {hasActiveAlerts && (
          <div className="flex-shrink-0 bg-destructive/10 border-b border-destructive/25 px-6 py-2.5 flex items-center gap-3 danger-pulse" data-testid="banner-active-alerts">
            <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
            <span className="text-sm font-medium text-destructive">
              {summary!.activeAlerts} alerte{summary!.activeAlerts > 1 ? "s" : ""} active{summary!.activeAlerts > 1 ? "s" : ""} — vérifiez immédiatement la sécurité de vos enfants
            </span>
            <Link href="/alerts" className="ml-auto text-xs font-semibold text-destructive underline underline-offset-2 hover:no-underline whitespace-nowrap">
              Voir les alertes
            </Link>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
