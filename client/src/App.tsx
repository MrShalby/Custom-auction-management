import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Auction from './pages/Auction';
import Teams from './pages/Teams';
import Players from './pages/Players';
import Setup from './pages/Setup';
import Results from './pages/Results';
import { api } from './lib/api';
import { socket } from './lib/socket';
import { AuctionState } from './types';

export const App: React.FC = () => {
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);

  useEffect(() => {
    // Initial state load
    api.getAuctionState()
      .then(setAuctionState)
      .catch((err) => console.error('Failed to load initial auction state:', err));

    // Synchronize state changes in real time
    socket.on('auction:state', (newState: AuctionState) => {
      setAuctionState(newState);
    });

    return () => {
      socket.off('auction:state');
    };
  }, []);

  return (
    <Router>
      <Layout 
        leagueName={auctionState?.league_name} 
        auctionStatus={auctionState?.auction_status}
      >
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/auction" element={<Auction />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/players" element={<Players />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/results" element={<Results />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
