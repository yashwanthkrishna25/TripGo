import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Building2,
  Compass,
  CreditCard,
  FolderHeart,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  User,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

export function Navbar({ onOpenChat, onOpenMobileMenu }) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [avatarError, setAvatarError] = useState(false);

  const isAdmin = user?.role === "admin";
  const currentTab = new URLSearchParams(location.search).get("tab") || "overview";
  const myTripsTab = new URLSearchParams(location.search).get("tab") || "trips";

  const pillClass = (active) =>
    `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs xl:text-sm font-semibold transition-all duration-200 ${
      active
        ? "bg-gradient-to-r from-[#F25C6E] to-[#E14B5E] text-white shadow-md shadow-primary/25"
        : "text-muted-foreground hover:bg-secondary/15 hover:text-secondary dark:hover:bg-primary/15 dark:hover:text-primary"
    }`;

  const navLinkClass = ({ isActive }) => pillClass(isActive);

  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-border/60 bg-background/90 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
        {/* TripGo. Brand */}
        <Link to={isAdmin ? "/admin" : "/"} className="flex items-center gap-2.5 group">
          <img
            src="/logo.svg"
            alt="TripGo Logo"
            className="h-10 w-10 rounded-xl shadow-sm transition-transform group-hover:scale-105"
          />
          <div>
            <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
              TripGo<span className="text-primary">.</span>
            </span>
            <p className="hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground sm:block">
              Travel Companion
            </p>
          </div>
        </Link>

        {/* Role-Separated Top Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {isAdmin ? (
            <>
              <Link
                to="/admin?tab=overview"
                className={pillClass(location.pathname === "/admin" && currentTab === "overview")}
              >
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Link>
              <Link
                to="/admin?tab=bookings"
                className={pillClass(location.pathname === "/admin" && currentTab === "bookings")}
              >
                <CreditCard className="h-4 w-4" />
                Bookings
              </Link>
              <Link
                to="/admin?tab=hotels"
                className={pillClass(location.pathname === "/admin" && currentTab === "hotels")}
              >
                <Building2 className="h-4 w-4" />
                Hotels
              </Link>
              <Link
                to="/admin?tab=trips"
                className={pillClass(location.pathname === "/admin" && currentTab === "trips")}
              >
                <Compass className="h-4 w-4" />
                Customer Trips
              </Link>
              <Link
                to="/admin?tab=reviews"
                className={pillClass(location.pathname === "/admin" && currentTab === "reviews")}
              >
                <Star className="h-4 w-4" />
                Reviews
              </Link>
              <Link
                to="/admin?tab=users"
                className={pillClass(location.pathname === "/admin" && currentTab === "users")}
              >
                <Users className="h-4 w-4" />
                Users
              </Link>
              <Link
                to="/admin?tab=security"
                className={pillClass(location.pathname === "/admin" && currentTab === "security")}
              >
                <ShieldAlert className="h-4 w-4" />
                Security
              </Link>
            </>
          ) : (
            <>
              <NavLink to="/" end className={() => pillClass(location.pathname === "/" && location.hash !== "#explore")}>
                <Compass className="h-4 w-4" />
                Home
              </NavLink>
              <Link
                to="/#explore"
                className={pillClass(location.pathname === "/" && location.hash === "#explore")}
              >
                <Sparkles className="h-4 w-4" />
                Explore
              </Link>
              <NavLink to="/create-trip" className={navLinkClass}>
                <Plus className="h-4 w-4" />
                Plan Trip
              </NavLink>
              <Link
                to="/my-trips?tab=trips"
                className={pillClass(location.pathname === "/my-trips" && myTripsTab === "trips")}
              >
                <FolderHeart className="h-4 w-4" />
                My Trips
              </Link>
              <Link
                to="/my-trips?tab=bookings"
                className={pillClass(location.pathname === "/my-trips" && myTripsTab === "bookings")}
              >
                <CreditCard className="h-4 w-4" />
                Bookings
              </Link>
              <NavLink to="/ai-concierge" className={navLinkClass}>
                <Bot className="h-4 w-4" />
                TripGo Genius
              </NavLink>
              <NavLink to="/feedback" className={navLinkClass}>
                <Star className="h-4 w-4" />
                Reviews
              </NavLink>
              {user && (
                <NavLink to="/settings" className={navLinkClass}>
                  <Settings className="h-4 w-4" />
                  Settings
                </NavLink>
              )}
            </>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {!isAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenChat}
              className="hidden gap-1.5 rounded-full border-secondary/40 text-secondary hover:bg-secondary/10 sm:inline-flex"
            >
              <Bot className="h-4 w-4" />
              Quick AI
            </Button>
          )}

          {/* Light / Dark Theme Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Toggle Light/Dark theme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="rounded-full border border-border/60 bg-card hover:bg-muted"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>

          {user ? (
            <button
              type="button"
              onClick={() => navigate("/settings")}
              className="hidden items-center gap-2 rounded-full border bg-card p-1 pl-1.5 pr-3 transition hover:border-primary/50 lg:flex"
              title="Profile & Photo Settings"
            >
              {user.picture && !avatarError ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                  {user.name?.slice(0, 2).toUpperCase() || <User className="h-4 w-4" />}
                </div>
              )}
              <span className="max-w-[120px] truncate text-xs font-semibold">
                {user.name}
              </span>
            </button>
          ) : (
            <Button
              type="button"
              onClick={() => navigate("/auth")}
              className="uiverse-glow-btn rounded-full px-5 shadow-md shadow-primary/20"
            >
              Sign In
            </Button>
          )}

          {/* Mobile 3-line menu trigger */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
