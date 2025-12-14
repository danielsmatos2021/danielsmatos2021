import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  User,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { childService } from '../services/child.service';
import { ChildFormData, Guardian } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

const defaultGuardian: Guardian = {
  name: '',
  relationship: '',
  phone: '',
  email: '',
  cpf: '',
  isMainGuardian: false,
};

export default function ChildForm() {
  const { id } = useParams();
  const isEditing = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: child, isLoading: loadingChild } = useQuery({
    queryKey: ['child', id],
    queryFn: () => childService.getById(id!),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ChildFormData>({
    defaultValues: {
      guardians: [{ ...defaultGuardian, isMainGuardian: true }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'guardians',
  });

  useEffect(() => {
    if (child) {
      reset({
        name: child.name,
        birthDate: child.birthDate.split('T')[0],
        gender: child.gender,
        cpf: child.cpf || '',
        rg: child.rg || '',
        bloodType: child.bloodType || '',
        allergies: child.allergies || [],
        medicalConditions: child.medicalConditions || [],
        medications: child.medications || [],
        emergencyContact: child.emergencyContact,
        emergencyPhone: child.emergencyPhone,
        address: child.address,
        guardians: child.guardians,
        class: child.class || '',
        shift: child.shift,
        observations: child.observations || '',
      });
    }
  }, [child, reset]);

  const createMutation = useMutation({
    mutationFn: childService.create,
    onSuccess: (data) => {
      toast.success('Criança cadastrada com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['children'] });
      navigate(`/children/${data._id}`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Erro ao cadastrar criança';
      toast.error(message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: ChildFormData) => childService.update(id!, data),
    onSuccess: () => {
      toast.success('Dados atualizados com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['children'] });
      queryClient.invalidateQueries({ queryKey: ['child', id] });
      navigate(`/children/${id}`);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Erro ao atualizar dados';
      toast.error(message);
    },
  });

  const onSubmit = (data: ChildFormData) => {
    // Ensure at least one main guardian
    if (!data.guardians.some((g) => g.isMainGuardian)) {
      data.guardians[0].isMainGuardian = true;
    }

    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  if (isEditing && loadingChild) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {isEditing ? 'Editar Criança' : 'Nova Criança'}
          </h1>
          <p className="text-gray-600">
            {isEditing ? 'Atualize os dados da criança' : 'Preencha os dados da criança'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Information */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <User className="w-5 h-5" />
            Dados Básicos
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <label className="label">Nome Completo *</label>
              <input
                type="text"
                {...register('name', { required: 'Nome é obrigatório' })}
                className={`input ${errors.name ? 'input-error' : ''}`}
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="label">Data de Nascimento *</label>
              <input
                type="date"
                {...register('birthDate', { required: 'Data é obrigatória' })}
                className={`input ${errors.birthDate ? 'input-error' : ''}`}
              />
              {errors.birthDate && (
                <p className="text-red-500 text-sm mt-1">{errors.birthDate.message}</p>
              )}
            </div>

            <div>
              <label className="label">Gênero *</label>
              <select
                {...register('gender', { required: 'Gênero é obrigatório' })}
                className={`input ${errors.gender ? 'input-error' : ''}`}
              >
                <option value="">Selecione</option>
                <option value="M">Masculino</option>
                <option value="F">Feminino</option>
                <option value="O">Outro</option>
              </select>
              {errors.gender && (
                <p className="text-red-500 text-sm mt-1">{errors.gender.message}</p>
              )}
            </div>

            <div>
              <label className="label">CPF</label>
              <input type="text" {...register('cpf')} className="input" />
            </div>

            <div>
              <label className="label">RG</label>
              <input type="text" {...register('rg')} className="input" />
            </div>

            <div>
              <label className="label">Tipo Sanguíneo</label>
              <select {...register('bloodType')} className="input">
                <option value="">Selecione</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="label">Turma</label>
              <input type="text" {...register('class')} className="input" />
            </div>

            <div>
              <label className="label">Turno</label>
              <select {...register('shift')} className="input">
                <option value="">Selecione</option>
                <option value="morning">Manhã</option>
                <option value="afternoon">Tarde</option>
                <option value="full">Integral</option>
              </select>
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Contato de Emergência
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Nome do Contato *</label>
              <input
                type="text"
                {...register('emergencyContact', {
                  required: 'Contato de emergência é obrigatório',
                })}
                className={`input ${errors.emergencyContact ? 'input-error' : ''}`}
              />
              {errors.emergencyContact && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.emergencyContact.message}
                </p>
              )}
            </div>

            <div>
              <label className="label">Telefone de Emergência *</label>
              <input
                type="tel"
                {...register('emergencyPhone', {
                  required: 'Telefone de emergência é obrigatório',
                })}
                className={`input ${errors.emergencyPhone ? 'input-error' : ''}`}
              />
              {errors.emergencyPhone && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.emergencyPhone.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Guardians */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <User className="w-5 h-5" />
              Responsáveis
            </h3>
            <button
              type="button"
              onClick={() => append(defaultGuardian)}
              className="btn-secondary text-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Adicionar
            </button>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="p-4 bg-gray-50 rounded-lg space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-700">
                    Responsável {index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Nome *</label>
                    <input
                      type="text"
                      {...register(`guardians.${index}.name`, {
                        required: 'Nome é obrigatório',
                      })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Parentesco *</label>
                    <input
                      type="text"
                      {...register(`guardians.${index}.relationship`, {
                        required: 'Parentesco é obrigatório',
                      })}
                      placeholder="Ex: Mãe, Pai, Avó"
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Telefone *</label>
                    <input
                      type="tel"
                      {...register(`guardians.${index}.phone`, {
                        required: 'Telefone é obrigatório',
                      })}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      {...register(`guardians.${index}.email`)}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="label">CPF</label>
                    <input
                      type="text"
                      {...register(`guardians.${index}.cpf`)}
                      className="input"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      {...register(`guardians.${index}.isMainGuardian`)}
                      id={`mainGuardian-${index}`}
                      className="w-4 h-4 text-primary-600 rounded"
                    />
                    <label
                      htmlFor={`mainGuardian-${index}`}
                      className="text-sm text-gray-600"
                    >
                      Responsável principal
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Address */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Endereço
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="label">Rua</label>
              <input
                type="text"
                {...register('address.street')}
                className="input"
              />
            </div>

            <div>
              <label className="label">Número</label>
              <input
                type="text"
                {...register('address.number')}
                className="input"
              />
            </div>

            <div>
              <label className="label">Complemento</label>
              <input
                type="text"
                {...register('address.complement')}
                className="input"
              />
            </div>

            <div>
              <label className="label">Bairro</label>
              <input
                type="text"
                {...register('address.neighborhood')}
                className="input"
              />
            </div>

            <div>
              <label className="label">Cidade</label>
              <input
                type="text"
                {...register('address.city')}
                className="input"
              />
            </div>

            <div>
              <label className="label">Estado</label>
              <input
                type="text"
                {...register('address.state')}
                className="input"
              />
            </div>

            <div>
              <label className="label">CEP</label>
              <input
                type="text"
                {...register('address.zipCode')}
                className="input"
              />
            </div>
          </div>
        </div>

        {/* Observations */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Observações
          </h3>
          <textarea
            {...register('observations')}
            rows={4}
            className="input"
            placeholder="Observações adicionais sobre a criança..."
          />
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            Cancelar
          </button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Save className="w-5 h-5 mr-2" />
            {isSubmitting ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}
