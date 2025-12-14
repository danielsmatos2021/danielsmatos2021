import { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Edit,
  Camera,
  Trash2,
  User,
  Phone,
  MapPin,
  Calendar,
  Heart,
  AlertCircle,
  Upload,
  X,
  CheckCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { childService } from '../services/child.service';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ChildDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [deletePhotoIndex, setDeletePhotoIndex] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadAsMain, setUploadAsMain] = useState(false);

  const { data: child, isLoading } = useQuery({
    queryKey: ['child', id],
    queryFn: () => childService.getById(id!),
  });

  const uploadMutation = useMutation({
    mutationFn: ({ file, isMain }: { file: File; isMain: boolean }) =>
      childService.uploadPhoto(id!, file, isMain),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['child', id] });
      setShowUploadModal(false);
      if (data.faceDetected) {
        toast.success('Foto enviada e face detectada com sucesso!');
      } else {
        toast.success('Foto enviada (nenhuma face detectada)');
      }
    },
    onError: () => {
      toast.error('Erro ao enviar foto');
    },
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (photoIndex: number) => childService.deletePhoto(id!, photoIndex),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['child', id] });
      setDeletePhotoIndex(null);
      toast.success('Foto removida com sucesso');
    },
    onError: () => {
      toast.error('Erro ao remover foto');
    },
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploading(true);
      await uploadMutation.mutateAsync({ file, isMain: uploadAsMain });
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!child) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Criança não encontrada</p>
        <Link to="/children" className="btn-primary mt-4 inline-flex">
          Voltar para lista
        </Link>
      </div>
    );
  }

  const mainPhoto = child.photos?.find((p) => p.isMain);
  const age = Math.floor(
    (new Date().getTime() - new Date(child.birthDate).getTime()) /
      (365.25 * 24 * 60 * 60 * 1000)
  );

  const getShiftLabel = (shift?: string) => {
    const labels: Record<string, string> = {
      morning: 'Manhã',
      afternoon: 'Tarde',
      full: 'Integral',
    };
    return shift ? labels[shift] || shift : '-';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{child.name}</h1>
            <p className="text-gray-600">
              {child.active ? (
                <span className="text-green-600">Ativo</span>
              ) : (
                <span className="text-red-600">Inativo</span>
              )}
            </p>
          </div>
        </div>
        <Link to={`/children/${id}/edit`} className="btn-primary">
          <Edit className="w-5 h-5 mr-2" />
          Editar
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Photos */}
        <div className="space-y-6">
          {/* Main Photo */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Foto Principal
            </h3>
            <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
              {mainPhoto ? (
                <img
                  src={mainPhoto.url}
                  alt={child.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                  <Camera className="w-16 h-16 mb-2" />
                  <p>Sem foto</p>
                </div>
              )}
            </div>
            <button
              onClick={() => setShowUploadModal(true)}
              className="btn-secondary w-full mt-4"
            >
              <Upload className="w-5 h-5 mr-2" />
              Adicionar Foto
            </button>
          </div>

          {/* All Photos */}
          {child.photos && child.photos.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Todas as Fotos ({child.photos.length})
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {child.photos.map((photo, index) => (
                  <div
                    key={index}
                    className="relative aspect-square rounded-lg overflow-hidden group"
                  >
                    <img
                      src={photo.url}
                      alt={`Foto ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {photo.isMain && (
                      <div className="absolute top-1 left-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded">
                        Principal
                      </div>
                    )}
                    {photo.faceDescriptor && (
                      <div className="absolute top-1 right-1 bg-blue-500 text-white p-1 rounded">
                        <CheckCircle className="w-3 h-3" />
                      </div>
                    )}
                    <button
                      onClick={() => setDeletePhotoIndex(index)}
                      className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                    >
                      <Trash2 className="w-6 h-6 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Informações Básicas
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-500">Idade</p>
                <p className="font-medium">{age} anos</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Data de Nascimento</p>
                <p className="font-medium">
                  {format(new Date(child.birthDate), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Gênero</p>
                <p className="font-medium">
                  {child.gender === 'M' ? 'Masculino' : child.gender === 'F' ? 'Feminino' : 'Outro'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Turma</p>
                <p className="font-medium">{child.class || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Turno</p>
                <p className="font-medium">{getShiftLabel(child.shift)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Tipo Sanguíneo</p>
                <p className="font-medium">{child.bloodType || '-'}</p>
              </div>
              {child.cpf && (
                <div>
                  <p className="text-sm text-gray-500">CPF</p>
                  <p className="font-medium">{child.cpf}</p>
                </div>
              )}
              {child.rg && (
                <div>
                  <p className="text-sm text-gray-500">RG</p>
                  <p className="font-medium">{child.rg}</p>
                </div>
              )}
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Phone className="w-5 h-5" />
              Contato de Emergência
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Nome</p>
                <p className="font-medium">{child.emergencyContact}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Telefone</p>
                <p className="font-medium">{child.emergencyPhone}</p>
              </div>
            </div>
          </div>

          {/* Guardians */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Responsáveis
            </h3>
            <div className="space-y-4">
              {child.guardians.map((guardian, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg ${
                    guardian.isMainGuardian ? 'bg-primary-50 border border-primary-200' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium">{guardian.name}</span>
                    {guardian.isMainGuardian && (
                      <span className="badge-info text-xs">Principal</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                    <div>
                      <span className="text-gray-500">Parentesco:</span>{' '}
                      {guardian.relationship}
                    </div>
                    <div>
                      <span className="text-gray-500">Telefone:</span>{' '}
                      {guardian.phone}
                    </div>
                    {guardian.email && (
                      <div>
                        <span className="text-gray-500">Email:</span>{' '}
                        {guardian.email}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Address */}
          {child.address && child.address.street && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Endereço
              </h3>
              <p className="text-gray-600">
                {child.address.street}, {child.address.number}
                {child.address.complement && ` - ${child.address.complement}`}
                <br />
                {child.address.neighborhood}, {child.address.city} - {child.address.state}
                <br />
                CEP: {child.address.zipCode}
              </p>
            </div>
          )}

          {/* Medical Info */}
          {(child.allergies?.length > 0 ||
            child.medicalConditions?.length > 0 ||
            child.medications?.length > 0) && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Heart className="w-5 h-5" />
                Informações Médicas
              </h3>
              <div className="space-y-4">
                {child.allergies && child.allergies.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Alergias</p>
                    <div className="flex flex-wrap gap-2">
                      {child.allergies.map((allergy, index) => (
                        <span key={index} className="badge-danger">
                          {allergy}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {child.medicalConditions && child.medicalConditions.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Condições Médicas</p>
                    <div className="flex flex-wrap gap-2">
                      {child.medicalConditions.map((condition, index) => (
                        <span key={index} className="badge-warning">
                          {condition}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {child.medications && child.medications.length > 0 && (
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Medicamentos</p>
                    <div className="flex flex-wrap gap-2">
                      {child.medications.map((medication, index) => (
                        <span key={index} className="badge-info">
                          {medication}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Observations */}
          {child.observations && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Observações
              </h3>
              <p className="text-gray-600 whitespace-pre-wrap">{child.observations}</p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Adicionar Foto"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="uploadAsMain"
              checked={uploadAsMain}
              onChange={(e) => setUploadAsMain(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded"
            />
            <label htmlFor="uploadAsMain" className="text-sm text-gray-600">
              Definir como foto principal
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-primary w-full"
          >
            {uploading ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Enviando...
              </>
            ) : (
              <>
                <Upload className="w-5 h-5 mr-2" />
                Selecionar Foto
              </>
            )}
          </button>

          <p className="text-sm text-gray-500 text-center">
            Formatos aceitos: JPEG, PNG, WebP (máx. 10MB)
          </p>
        </div>
      </Modal>

      {/* Delete Photo Confirmation */}
      <ConfirmDialog
        isOpen={deletePhotoIndex !== null}
        onClose={() => setDeletePhotoIndex(null)}
        onConfirm={() =>
          deletePhotoIndex !== null && deletePhotoMutation.mutate(deletePhotoIndex)
        }
        title="Remover Foto"
        message="Tem certeza que deseja remover esta foto?"
        confirmLabel="Remover"
        isLoading={deletePhotoMutation.isPending}
      />
    </div>
  );
}
