import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { childService } from '../services/child.service';
import { RootStackParamList } from '../types';

type RouteParams = RouteProp<RootStackParamList, 'ChildDetail'>;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ChildDetailScreen() {
  const route = useRoute<RouteParams>();
  const navigation = useNavigation<NavigationProp>();
  const { id } = route.params;

  const { data: child, isLoading } = useQuery({
    queryKey: ['child', id],
    queryFn: () => childService.getById(id),
  });

  const callPhone = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  if (isLoading || !child) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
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
    <ScrollView style={styles.container}>
      {/* Header with Photo */}
      <View style={styles.header}>
        <View style={styles.photoContainer}>
          {mainPhoto?.url ? (
            <Image source={{ uri: mainPhoto.url }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="person" size={48} color="#9ca3af" />
            </View>
          )}
        </View>
        <Text style={styles.name}>{child.name}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {child.active ? 'Ativo' : 'Inativo'}
          </Text>
        </View>
      </View>

      {/* Quick Info */}
      <View style={styles.quickInfo}>
        <View style={styles.quickInfoItem}>
          <Text style={styles.quickInfoValue}>{age}</Text>
          <Text style={styles.quickInfoLabel}>Anos</Text>
        </View>
        <View style={styles.quickInfoDivider} />
        <View style={styles.quickInfoItem}>
          <Text style={styles.quickInfoValue}>{child.class || '-'}</Text>
          <Text style={styles.quickInfoLabel}>Turma</Text>
        </View>
        <View style={styles.quickInfoDivider} />
        <View style={styles.quickInfoItem}>
          <Text style={styles.quickInfoValue}>{getShiftLabel(child.shift)}</Text>
          <Text style={styles.quickInfoLabel}>Turno</Text>
        </View>
      </View>

      {/* Emergency Contact */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contato de Emergência</Text>
        <View style={styles.contactCard}>
          <View style={styles.contactInfo}>
            <Text style={styles.contactName}>{child.emergencyContact}</Text>
            <Text style={styles.contactPhone}>{child.emergencyPhone}</Text>
          </View>
          <TouchableOpacity
            style={styles.callButton}
            onPress={() => callPhone(child.emergencyPhone)}
          >
            <Ionicons name="call" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Guardians */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Responsáveis</Text>
        {child.guardians.map((guardian, index) => (
          <View key={index} style={styles.guardianCard}>
            <View style={styles.guardianInfo}>
              <View style={styles.guardianHeader}>
                <Text style={styles.guardianName}>{guardian.name}</Text>
                {guardian.isMainGuardian && (
                  <View style={styles.mainBadge}>
                    <Text style={styles.mainBadgeText}>Principal</Text>
                  </View>
                )}
              </View>
              <Text style={styles.guardianRelation}>{guardian.relationship}</Text>
              <Text style={styles.guardianPhone}>{guardian.phone}</Text>
            </View>
            <TouchableOpacity
              style={styles.callButtonSmall}
              onPress={() => callPhone(guardian.phone)}
            >
              <Ionicons name="call" size={16} color="#2563eb" />
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Basic Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Informações</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data de Nascimento</Text>
            <Text style={styles.infoValue}>
              {format(new Date(child.birthDate), 'dd/MM/yyyy', { locale: ptBR })}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Gênero</Text>
            <Text style={styles.infoValue}>
              {child.gender === 'M'
                ? 'Masculino'
                : child.gender === 'F'
                ? 'Feminino'
                : 'Outro'}
            </Text>
          </View>
          {child.bloodType && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tipo Sanguíneo</Text>
              <Text style={styles.infoValue}>{child.bloodType}</Text>
            </View>
          )}
          {child.cpf && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>CPF</Text>
              <Text style={styles.infoValue}>{child.cpf}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Medical Info */}
      {(child.allergies?.length ||
        child.medicalConditions?.length ||
        child.medications?.length) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações Médicas</Text>
          <View style={styles.infoCard}>
            {child.allergies && child.allergies.length > 0 && (
              <View style={styles.medicalSection}>
                <Text style={styles.medicalLabel}>Alergias</Text>
                <View style={styles.tagContainer}>
                  {child.allergies.map((allergy, index) => (
                    <View key={index} style={styles.allergyTag}>
                      <Text style={styles.allergyText}>{allergy}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            {child.medicalConditions && child.medicalConditions.length > 0 && (
              <View style={styles.medicalSection}>
                <Text style={styles.medicalLabel}>Condições Médicas</Text>
                <View style={styles.tagContainer}>
                  {child.medicalConditions.map((condition, index) => (
                    <View key={index} style={styles.conditionTag}>
                      <Text style={styles.conditionText}>{condition}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Observations */}
      {child.observations && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Observações</Text>
          <View style={styles.infoCard}>
            <Text style={styles.observationText}>{child.observations}</Text>
          </View>
        </View>
      )}

      {/* Edit Button */}
      <TouchableOpacity
        style={styles.editButton}
        onPress={() => navigation.navigate('ChildForm', { id: child._id })}
      >
        <Ionicons name="create-outline" size={20} color="#fff" />
        <Text style={styles.editButtonText}>Editar Informações</Text>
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
  header: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  photoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  statusBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#22c55e',
    fontSize: 12,
    fontWeight: '600',
  },
  quickInfo: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginTop: 1,
    paddingVertical: 16,
  },
  quickInfoItem: {
    flex: 1,
    alignItems: 'center',
  },
  quickInfoValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  quickInfoLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  quickInfoDivider: {
    width: 1,
    backgroundColor: '#e5e7eb',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  contactPhone: {
    fontSize: 14,
    color: '#2563eb',
    marginTop: 4,
  },
  callButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  guardianCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  guardianInfo: {
    flex: 1,
  },
  guardianHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guardianName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  mainBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mainBadgeText: {
    color: '#2563eb',
    fontSize: 10,
    fontWeight: '600',
  },
  guardianRelation: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  guardianPhone: {
    fontSize: 14,
    color: '#2563eb',
    marginTop: 2,
  },
  callButtonSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  medicalSection: {
    marginBottom: 12,
  },
  medicalLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  allergyTag: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  allergyText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: '500',
  },
  conditionTag: {
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  conditionText: {
    color: '#d97706',
    fontSize: 12,
    fontWeight: '500',
  },
  observationText: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 22,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    marginHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 32,
  },
});
