import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { RightSideMenu } from "@/components/layout/RightSideMenu";
import { SplashIntro } from "@/components/layout/SplashIntro";
import { AIChatWidget } from "@/components/chat/AIChatWidget";
import { useAuth } from "@/context/AuthContext";

export function Layout() {
  const { user } = useAuth();
  const [chatOpen, setChatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTripContext, setActiveTripContext] = useState(null);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SplashIntro />
      <Navbar
        onOpenChat={() => setChatOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      {/* Desktop displays persistent Left-Side Menu docked flush with workspace when signed in */}
      <div className="flex flex-1">
        {user && (
          <aside className="no-print hidden w-64 shrink-0 border-r border-border/70 bg-card/85 backdrop-blur-xl lg:block">
            <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto no-scrollbar">
              <RightSideMenu embedded onOpenChat={() => setChatOpen(true)} />
            </div>
          </aside>
        )}

        <main className="min-w-0 flex-1 overflow-x-hidden">
          <Outlet context={{ openChat: () => setChatOpen(true), setActiveTripContext }} />
        </main>
      </div>

      {/* Mobile slide-over menu triggered by 3-line icon on small screens */}
      <RightSideMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenChat={() => setChatOpen(true)}
      />

      <AIChatWidget
        open={chatOpen}
        onOpenChange={setChatOpen}
        tripContext={activeTripContext}
      />
    </div>
  );
}
