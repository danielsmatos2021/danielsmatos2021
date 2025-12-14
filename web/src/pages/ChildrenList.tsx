import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Camera,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { childService } from '../services/child.service';
import { Child } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ChildrenList() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [filterShift, setFilterShift] = useState('');
  const [filterActive, setFilterActive] = useState('true');
  const [showFilters, setShowFilters] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['children', page, search, filterShift, filterActive],
    queryFn: () =>
      childService.list({
        page,
        limit: 10,
        search: search || undefined,
        shift: filterShift || undefined,
        active: filterActive,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: childService.delete,
    onSuccess: () => {
      toast.success('Criança desativada com sucesso');
      queryClient.invalidateQueries({ queryKey: ['children'] });
      setDeleteId(null);
    },
    onError: () => {
      toast.error('Erro ao desativar criança');
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const getGenderLabel = (gender: string) => {
    const labels: Record<string, string> = { M: 'Masculino', F: 'Feminino', O: 'Outro' };
    return labels[gender] || gender;
  };

  const getShiftLabel = (shift?: string) => {
    const labels: Record<string, string> = {
      morning: 'Manhã',
      afternoon: 'Tarde',
      full: 'Integral',
    };
    return shift ? labels[shift] || shift : '-';
  };

  const calculateAge = (birthDate: string) => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Crianças</h1>
          <p className="text-gray-600">
            {data?.pagination.total || 0} crianças cadastradas
          </p>
        </div>
        <Link to="/children/new" className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          Nova Criança
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome..."
              className="input pl-10"
            />
          </div>
          <button type="submit" className="btn-primary">
            Buscar
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary ${showFilters ? 'bg-gray-300' : ''}`}
          >
            <Filter className="w-5 h-5" />
          </button>
        </form>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
            <div>
              <label className="label">Turno</label>
              <select
                value={filterShift}
                onChange={(e) => {
                  setFilterShift(e.target.value);
                  setPage(1);
                }}
                className="input"
              >
                <option value="">Todos</option>
                <option value="morning">Manhã</option>
                <option value="afternoon">Tarde</option>
                <option value="full">Integral</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select
                value={filterActive}
                onChange={(e) => {
                  setFilterActive(e.target.value);
                  setPage(1);
                }}
                className="input"
              >
                <option value="true">Ativas</option>
                <option value="false">Inativas</option>
                <option value="all">Todas</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" />
        </div>
      ) : data?.children && data.children.length > 0 ? (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                    Criança
                  </th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                    Idade
                  </th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                    Turma
                  </th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                    Turno
                  </th>
                  <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="text-center px-6 py-4 text-sm font-semibold text-gray-600">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.children.map((child: Child) => (
                  <tr key={child._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                          {child.photos?.find((p) => p.isMain)?.url ? (
                            <img
                              src={child.photos.find((p) => p.isMain)?.url}
                              alt={child.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Camera className="w-5 h-5 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{child.name}</p>
                          <p className="text-sm text-gray-500">{getGenderLabel(child.gender)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {calculateAge(child.birthDate)} anos
                    </td>
                    <td className="px-6 py-4 text-gray-600">{child.class || '-'}</td>
                    <td className="px-6 py-4 text-gray-600">{getShiftLabel(child.shift)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={
                          child.active ? 'badge-success' : 'badge-danger'
                        }
                      >
                        {child.active ? 'Ativa' : 'Inativa'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          to={`/children/${child._id}`}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                          title="Ver detalhes"
                        >
                          <Eye className="w-5 h-5" />
                        </Link>
                        <Link
                          to={`/children/${child._id}/edit`}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
                          title="Editar"
                        >
                          <Edit className="w-5 h-5" />
                        </Link>
                        <button
                          onClick={() => setDeleteId(child._id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Desativar"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.pagination.pages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                Página {data.pagination.page} de {data.pagination.pages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="btn-secondary p-2"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page === data.pagination.pages}
                  className="btn-secondary p-2"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Nenhuma criança encontrada</p>
          <Link to="/children/new" className="btn-primary mt-4 inline-flex">
            <Plus className="w-5 h-5 mr-2" />
            Cadastrar Criança
          </Link>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Desativar Criança"
        message="Tem certeza que deseja desativar esta criança? Os dados serão preservados."
        confirmLabel="Desativar"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
