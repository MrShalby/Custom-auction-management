import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
  leagueName?: string;
  auctionStatus?: string;
  livePath: string;
  onLogout: () => Promise<void>;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  leagueName,
  auctionStatus,
  livePath,
  onLogout
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-[#f4f6fb] text-slate-900">
      {/* Subtle background gradient */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_80%_0%,rgba(59,130,246,0.08),transparent_70%),radial-gradient(40%_30%_at_100%_100%,rgba(245,183,0,0.06),transparent_70%)]" />

      {/* Sidebar with toggle triggers */}
      <Sidebar
        auctionStatus={auctionStatus}
        livePath={livePath}
        onLogout={onLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Backdrop overlay for mobile/tablet */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-[#070b18]/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden h-full relative z-10">
        {/* Header */}
        <Header
          leagueName={leagueName}
          auctionStatus={auctionStatus}
          onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        {/* Scrollable page body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 print:p-0 print:overflow-visible">
          <div className="max-w-[1440px] mx-auto print:max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
