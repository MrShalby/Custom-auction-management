import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Team } from '../types';
import { TeamCard } from '../components/TeamCard';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { Trophy } from 'lucide-react';

export const Teams: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTeams = async () => {
    try {
      const data = await api.getTeams();
      setTeams(data);
    } catch (error) {
      console.error('Error fetching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();

    socket.on('teams:updated', () => {
      api.getTeams().then(setTeams);
    });

    socket.on('auction:state', () => {
      api.getTeams().then(setTeams);
    });

    return () => {
      socket.off('teams:updated');
      socket.off('auction:state');
    };
  }, []);

  if (loading) {
    return <LoadingState message="Fetching franchise roster profiles..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Franchise Squads Roster</h2>
        <p className="text-xs text-slate-400">Track drafted candidates, allocated budgets, and roster metrics for all franchises.</p>
      </div>

      {teams.length === 0 ? (
        <EmptyState
          title="No Teams Registered"
          message="No franchises are registered in the system yet. Please head to settings to add participating teams."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              showActions={false}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Teams;
