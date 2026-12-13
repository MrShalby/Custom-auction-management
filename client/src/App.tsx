import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import LeagueSelector from './components/LeagueSelector';
import { LoadingState } from './components/LoadingState';
import Dashboard from './pages/Dashboard';
import Auction from './pages/Auction';
import Teams from './pages/Teams';
import Players from './pages/Players';
import Setup from './pages/Setup';
import Results from './pages/Results';
import OperatorLogin from './pages/OperatorLogin';
import LiveAuction from './pages/LiveAuction';
import { api } from './lib/api';
import { socket } from './lib/socket';
import { AuctionState } from './types';

function OperatorWorkspace({ leagueId, onLogout }: { leagueId: string; onLogout: () => Promise<void> }) {
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);

  useEffect(() => {
    socket.on('auction:state', setAuctionState);
    socket.connect();
    return () => {
      socket.off('auction:state', setAuctionState);
      socket.disconnect();
    };
  }, []);

  return (
    <Layout leagueName={auctionState?.league_name} auctionStatus={auctionState?.auction_status}
      livePath={`/live/${leagueId}`} onLogout={onLogout}>
      <Outlet />
    </Layout>
  );
}

function OperatorGate() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [sessionError, setSessionError] = useState('');
  const leagueId = localStorage.getItem('auction_league_id');

  useEffect(() => {
    let active = true;
    api.getOperatorSession().then(session => {
      if (active) setAuthenticated(session.authenticated);
    }).catch(error => {
      if (active) {
        setSessionError(error.message);
        setAuthenticated(false);
      }
    });
    const expire = () => setAuthenticated(false);
    window.addEventListener('operator-session-expired', expire);
    return () => {
      active = false;
      window.removeEventListener('operator-session-expired', expire);
    };
  }, []);

  if (authenticated === null) return <LoadingState fullPage message="Checking operator session…" />;

  if (!authenticated) {
    return (
      <OperatorLogin initialError={sessionError} onLogin={() => {
        setSessionError('');
        setAuthenticated(true);
      }} />
    );
  }

  const logout = async () => {
    await api.logoutOperator();
    setAuthenticated(false);
  };

  if (!leagueId) {
    return <LeagueSelector onLogout={logout} onSelect={id => {
      localStorage.setItem('auction_league_id', id);
      window.location.reload();
    }} />;
  }

  return <OperatorWorkspace leagueId={leagueId} onLogout={logout} />;
}

export const App: React.FC = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<LeagueSelector />} />
      <Route path="/live/:leagueId/*" element={<LiveAuction />} />
      <Route element={<OperatorGate />}>
        <Route path="/operator" element={<Dashboard />} />
        <Route path="/auction" element={<Auction />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/players" element={<Players />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/results" element={<Results />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
);

export default App;
