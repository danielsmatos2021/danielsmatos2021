import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { childService } from '../services/child.service';
import { RootStackParamList, Guardian } from '../types';

type RouteParams = RouteProp<RootStackParamList, 'ChildForm'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const defaultGuardian: Guardian = {
  name: '',
  relationship: '',
  phone: '',
  email: '',
  cpf: '',
  isMainGuardian: true,
};

export default function ChildFormScreen() {
  const route = useRoute<RouteParams>();
  const navigation = useNavigation<NavigationProp>();
  const queryClient = useQueryClient();
  const id = route.params?.id;
  const isEditing = !!id;

  const [formData, setFormData] = useState({
    name: '',
    birthDate: '',
    gender: '' as 'M' | 'F' | 'O' | '',
    cpf: '',
    emergencyContact: '',
    emergencyPhone: '',
    class: '',
    shift: '' as 'morning' | 'afternoon' | 'full' | '',
    observations: '',
  });

  const [guardians, setGuardians] = useState<Guardian[]>([{ ...defaultGuardian }]);

  const { data: child, isLoading: loadingChild } = useQuery({
    queryKey: ['child', id],
    queryFn: () => childService.getById(id!),
    enabled: isEditing,
  });

  useEffect(() => {
    if (child) {
      setFormData({
        name: child.name,
        birthDate: child.birthDate.split('T')[0],
        gender: child.gender,
        cpf: child.cpf || '',
        emergencyContact: child.emergencyContact,
        emergencyPhone: child.emergencyPhone,
        class: child.class || '',
        shift: child.shift || '',
        observations: child.observations || '',
      });
      setGuardians(child.guardians);
    }
  }, [child]);

  const createMutation = useMutation({
    mutationFn: childService.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      Alert.alert('Sucesso', 'Criança cadastrada com sucesso!', [
        { text: 'OK', onPress: () => navigation.navigate('ChildDetail', { id: data._id }) },
      ]);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Erro ao cadastrar criança';
      Alert.alert('Erro', message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: any) => childService.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      queryClient.invalidateQueries({ queryKey: ['child', id] });
      Alert.alert('Sucesso', 'Dados atualizados com sucesso!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Erro ao atualizar dados';
      Alert.alert('Erro', message);
    },
  });

  const handleSubmit = () => {
    if (!formData.name || !formData.birthDate || !formData.gender) {
      Alert.alert('Erro', 'Por favor, preencha os campos obrigatórios');
      return;
    }

    if (!formData.emergencyContact || !formData.emergencyPhone) {
      Alert.alert('Erro', 'Por favor, preencha o contato de emergência');
      return;
    }

    if (!guardians[0].name || !guardians[0].phone || !guardians[0].relationship) {
      Alert.alert('Erro', 'Por favor, preencha os dados do responsável');
      return;
    }

    const data = {
      ...formData,
      guardians,
    };

    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const updateGuardian = (index: number, field: keyof Guardian, value: string | boolean) => {
    const updated = [...guardians];
    (updated[index] as any)[field] = value;
    setGuardians(updated);
  };

  const addGuardian = () => {
    setGuardians([...guardians, { ...defaultGuardian, isMainGuardian: false }]);
  };

  const removeGuardian = (index: number) => {
    if (guardians.length > 1) {
      setGuardians(guardians.filter((_, i) => i !== index));
    }
  };

  if (isEditing && loadingChild) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <ScrollView style={styles.container}>
      {/* Basic Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dados Básicos</Text>
        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome Completo *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Nome da criança"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Data de Nascimento *</Text>
            <TextInput
              style={styles.input}
              value={formData.birthDate}
              onChangeText={(text) => setFormData({ ...formData, birthDate: text })}
              placeholder="YYYY-MM-DD"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Gênero *</Text>
            <View style={styles.genderRow}>
              {[
                { value: 'M', label: 'Masculino' },
                { value: 'F', label: 'Feminino' },
                { value: 'O', label: 'Outro' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.genderButton,
                    formData.gender === option.value && styles.genderButtonActive,
                  ]}
                  onPress={() => setFormData({ ...formData, gender: option.value as any })}
                >
                  <Text
                    style={[
                      styles.genderText,
                      formData.gender === option.value && styles.genderTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Turma</Text>
              <TextInput
                style={styles.input}
                value={formData.class}
                onChangeText={(text) => setFormData({ ...formData, class: text })}
                placeholder="Ex: Turma A"
              />
            </View>
            <View style={{ width: 16 }} />
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Turno</Text>
              <View style={styles.shiftRow}>
                {[
                  { value: 'morning', label: 'M' },
                  { value: 'afternoon', label: 'T' },
                  { value: 'full', label: 'I' },
                ].map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.shiftButton,
                      formData.shift === option.value && styles.shiftButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, shift: option.value as any })}
                  >
                    <Text
                      style={[
                        styles.shiftText,
                        formData.shift === option.value && styles.shiftTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Emergency Contact */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contato de Emergência</Text>
        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome *</Text>
            <TextInput
              style={styles.input}
              value={formData.emergencyContact}
              onChangeText={(text) => setFormData({ ...formData, emergencyContact: text })}
              placeholder="Nome do contato"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Telefone *</Text>
            <TextInput
              style={styles.input}
              value={formData.emergencyPhone}
              onChangeText={(text) => setFormData({ ...formData, emergencyPhone: text })}
              placeholder="(00) 00000-0000"
              keyboardType="phone-pad"
            />
          </View>
        </View>
      </View>

      {/* Guardians */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Responsáveis</Text>
          <TouchableOpacity onPress={addGuardian}>
            <Ionicons name="add-circle" size={24} color="#2563eb" />
          </TouchableOpacity>
        </View>

        {guardians.map((guardian, index) => (
          <View key={index} style={styles.card}>
            <View style={styles.guardianHeader}>
              <Text style={styles.guardianTitle}>Responsável {index + 1}</Text>
              {guardians.length > 1 && (
                <TouchableOpacity onPress={() => removeGuardian(index)}>
                  <Ionicons name="trash" size={20} color="#ef4444" />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome *</Text>
              <TextInput
                style={styles.input}
                value={guardian.name}
                onChangeText={(text) => updateGuardian(index, 'name', text)}
                placeholder="Nome do responsável"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Parentesco *</Text>
              <TextInput
                style={styles.input}
                value={guardian.relationship}
                onChangeText={(text) => updateGuardian(index, 'relationship', text)}
                placeholder="Ex: Mãe, Pai, Avó"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Telefone *</Text>
              <TextInput
                style={styles.input}
                value={guardian.phone}
                onChangeText={(text) => updateGuardian(index, 'phone', text)}
                placeholder="(00) 00000-0000"
                keyboardType="phone-pad"
              />
            </View>
          </View>
        ))}
      </View>

      {/* Observations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Observações</Text>
        <View style={styles.card}>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={formData.observations}
            onChangeText={(text) => setFormData({ ...formData, observations: text })}
            placeholder="Observações adicionais..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="save" size={20} color="#fff" />
            <Text style={styles.submitButtonText}>
              {isEditing ? 'Salvar Alterações' : 'Cadastrar Criança'}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    padding: 16,
    paddingBottom: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  textarea: {
    height: 100,
  },
  row: {
    flexDirection: 'row',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  genderButtonActive: {
    backgroundColor: '#2563eb',
  },
  genderText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  genderTextActive: {
    color: '#fff',
  },
  shiftRow: {
    flexDirection: 'row',
    gap: 8,
  },
  shiftButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  shiftButtonActive: {
    backgroundColor: '#2563eb',
  },
  shiftText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  shiftTextActive: {
    color: '#fff',
  },
  guardianHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  guardianTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#93c5fd',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 32,
  },
});
