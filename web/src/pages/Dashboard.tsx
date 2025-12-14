import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  Camera,
  CameraOff,
  TrendingUp,
  Plus,
  ScanFace,
} from 'lucide-react';
import { childService } from '../services/child.service';
import { faceRecognitionService } from '../services/faceRecognition.service';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { data: statistics, isLoading: statsLoading } = useQuery({
    queryKey: ['statistics'],
    queryFn: childService.getStatistics,
  });

  const { data: faceStatus, isLoading: faceStatusLoading } = useQuery({
    queryKey: ['faceRecognitionStatus'],
    queryFn: faceRecognitionService.getStatus,
  });

  if (statsLoading || faceStatusLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const stats = [
    {
      label: 'Total de Crianças',
      value: statistics?.totalChildren || 0,
      icon: Users,
      color: 'bg-blue-500',
    },
    {
      label: 'Crianças Ativas',
      value: statistics?.activeChildren || 0,
      icon: UserCheck,
      color: 'bg-green-500',
    },
    {
      label: 'Crianças Inativas',
      value: statistics?.inactiveChildren || 0,
      icon: UserX,
      color: 'bg-red-500',
    },
    {
      label: 'Com Foto',
      value: statistics?.childrenWithPhotos || 0,
      icon: Camera,
      color: 'bg-purple-500',
    },
    {
      label: 'Sem Foto',
      value: statistics?.childrenWithoutPhotos || 0,
      icon: CameraOff,
      color: 'bg-orange-500',
    },
    {
      label: 'Cobertura Facial',
      value: `${faceStatus?.coverage || 0}%`,
      icon: ScanFace,
      color: 'bg-cyan-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600">Visão geral do sistema</p>
        </div>
        <Link to="/children/new" className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          Nova Criança
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By Shift */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Por Turno</h3>
          <div className="space-y-3">
            {['morning', 'afternoon', 'full'].map((shift) => {
              const count = statistics?.byShift?.[shift] || 0;
              const total = statistics?.activeChildren || 1;
              const percentage = Math.round((count / total) * 100);
              const labels: Record<string, string> = {
                morning: 'Manhã',
                afternoon: 'Tarde',
                full: 'Integral',
              };
              const colors: Record<string, string> = {
                morning: 'bg-yellow-500',
                afternoon: 'bg-orange-500',
                full: 'bg-blue-500',
              };

              return (
                <div key={shift}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{labels[shift]}</span>
                    <span className="font-medium">{count} ({percentage}%)</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${colors[shift]} rounded-full transition-all duration-300`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* By Class */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Por Turma</h3>
          {statistics?.byClass && statistics.byClass.length > 0 ? (
            <div className="space-y-3">
              {statistics.byClass.slice(0, 5).map((item, index) => {
                const total = statistics?.activeChildren || 1;
                const percentage = Math.round((item.count / total) * 100);
                const colors = [
                  'bg-primary-500',
                  'bg-green-500',
                  'bg-purple-500',
                  'bg-pink-500',
                  'bg-indigo-500',
                ];

                return (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{item.class}</span>
                      <span className="font-medium">{item.count} ({percentage}%)</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${colors[index % colors.length]} rounded-full transition-all duration-300`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">
              Nenhuma turma cadastrada
            </p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Ações Rápidas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/children/new"
            className="flex items-center gap-3 p-4 bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors"
          >
            <Plus className="w-8 h-8 text-primary-600" />
            <div>
              <p className="font-medium text-primary-700">Nova Criança</p>
              <p className="text-sm text-primary-600">Cadastrar criança</p>
            </div>
          </Link>

          <Link
            to="/children"
            className="flex items-center gap-3 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition-colors"
          >
            <Users className="w-8 h-8 text-green-600" />
            <div>
              <p className="font-medium text-green-700">Ver Crianças</p>
              <p className="text-sm text-green-600">Listar todas</p>
            </div>
          </Link>

          <Link
            to="/face-recognition"
            className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl hover:bg-purple-100 transition-colors"
          >
            <ScanFace className="w-8 h-8 text-purple-600" />
            <div>
              <p className="font-medium text-purple-700">Reconhecimento</p>
              <p className="text-sm text-purple-600">Identificar criança</p>
            </div>
          </Link>

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
            <TrendingUp className="w-8 h-8 text-gray-600" />
            <div>
              <p className="font-medium text-gray-700">Status do Sistema</p>
              <p className="text-sm text-gray-600">
                {faceStatus?.serviceAvailable ? 'Operacional' : 'Limitado'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
