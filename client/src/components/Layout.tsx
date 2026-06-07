import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
  leagueName?: string;
  auctionStatus?: string;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  leagueName, 
  auctionStatus 
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen bg-[#F8FAFC] text-slate-900 overflow-hidden relative">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/40 via-white to-amber-50/20 pointer-events-none" />

      {/* Sidebar with toggle triggers */}
      <Sidebar 
        auctionStatus={auctionStatus} 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />

      {/* Backdrop overlay for mobile/tablet */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-15 lg:hidden"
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
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 print:p-0 print:overflow-visible">
          <div className="max-w-[1440px] mx-auto animate-fade-in-up print:max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
