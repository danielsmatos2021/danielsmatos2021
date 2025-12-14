import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { faceRecognitionService } from '../services/faceRecognition.service';
import { FaceRecognitionResult, RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function FaceRecognitionScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<'camera' | 'result'>('camera');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<FaceRecognitionResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);

  const processImage = async (uri: string) => {
    setIsProcessing(true);
    setCapturedImage(uri);
    setMode('result');

    try {
      const response = await faceRecognitionService.recognize(uri);
      setResult(response);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro ao processar imagem';
      Alert.alert('Erro', message);
      reset();
    } finally {
      setIsProcessing(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      if (photo) {
        await processImage(photo.uri);
      }
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  };

  const reset = () => {
    setMode('camera');
    setResult(null);
    setCapturedImage(null);
  };

  const callPhone = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color="#d1d5db" />
          <Text style={styles.permissionTitle}>Permissão Necessária</Text>
          <Text style={styles.permissionText}>
            Precisamos de acesso à câmera para o reconhecimento facial
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Permitir Câmera</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {mode === 'camera' ? (
        <>
          {/* Camera View */}
          <View style={styles.cameraContainer}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="front"
            >
              <View style={styles.overlay}>
                <View style={styles.scanFrame} />
              </View>
            </CameraView>
          </View>

          {/* Camera Controls */}
          <View style={styles.controls}>
            <TouchableOpacity style={styles.secondaryButton} onPress={pickImage}>
              <Ionicons name="images" size={24} color="#2563eb" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>

            <View style={{ width: 56 }} />
          </View>

          <Text style={styles.hint}>
            Posicione o rosto dentro da área de escaneamento
          </Text>
        </>
      ) : (
        <>
          {/* Result View */}
          <View style={styles.resultContainer}>
            {/* Captured Image */}
            {capturedImage && (
              <View style={styles.imageContainer}>
                <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
                {isProcessing && (
                  <View style={styles.processingOverlay}>
                    <ActivityIndicator size="large" color="#fff" />
                    <Text style={styles.processingText}>Analisando...</Text>
                  </View>
                )}
              </View>
            )}

            {/* Result Card */}
            {!isProcessing && result && (
              <View style={styles.resultCard}>
                {result.recognized && result.child ? (
                  <>
                    {/* Success */}
                    <View style={styles.successHeader}>
                      <Ionicons name="checkmark-circle" size={32} color="#22c55e" />
                      <View style={styles.successInfo}>
                        <Text style={styles.successTitle}>Identificado!</Text>
                        <Text style={styles.successSubtitle}>
                          Confiança: {result.confidence}%
                        </Text>
                      </View>
                    </View>

                    <View style={styles.childInfo}>
                      <Text style={styles.childName}>{result.child.name}</Text>
                      <Text style={styles.childClass}>
                        {result.child.class || 'Sem turma'} •{' '}
                        {result.child.shift === 'morning'
                          ? 'Manhã'
                          : result.child.shift === 'afternoon'
                          ? 'Tarde'
                          : 'Integral'}
                      </Text>
                    </View>

                    {/* Emergency Contact */}
                    <View style={styles.emergencyCard}>
                      <Text style={styles.emergencyLabel}>Contato de Emergência</Text>
                      <Text style={styles.emergencyName}>
                        {result.child.emergencyContact}
                      </Text>
                      <TouchableOpacity
                        style={styles.callRow}
                        onPress={() => callPhone(result.child!.emergencyPhone)}
                      >
                        <Text style={styles.emergencyPhone}>
                          {result.child.emergencyPhone}
                        </Text>
                        <View style={styles.callIcon}>
                          <Ionicons name="call" size={16} color="#fff" />
                        </View>
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      style={styles.viewProfileButton}
                      onPress={() => {
                        reset();
                        navigation.navigate('ChildDetail', { id: result.child!._id });
                      }}
                    >
                      <Text style={styles.viewProfileText}>Ver Perfil Completo</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {/* Not Found */}
                    <View style={styles.notFoundHeader}>
                      <Ionicons name="alert-circle" size={32} color="#f59e0b" />
                      <Text style={styles.notFoundTitle}>Não Identificado</Text>
                    </View>
                    <Text style={styles.notFoundText}>
                      A face não foi reconhecida no sistema. A criança pode não estar
                      cadastrada.
                    </Text>
                    <TouchableOpacity
                      style={styles.registerButton}
                      onPress={() => {
                        reset();
                        navigation.navigate('ChildForm', {});
                      }}
                    >
                      <Text style={styles.registerButtonText}>Cadastrar Criança</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </View>

          {/* New Scan Button */}
          {!isProcessing && (
            <TouchableOpacity style={styles.newScanButton} onPress={reset}>
              <Ionicons name="refresh" size={20} color="#2563eb" />
              <Text style={styles.newScanText}>Nova Captura</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    padding: 32,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
  },
  permissionText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scanFrame: {
    width: 250,
    height: 300,
    borderWidth: 2,
    borderColor: '#2563eb',
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#000',
  },
  secondaryButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  captureButtonInner: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: '#2563eb',
  },
  hint: {
    color: '#fff',
    textAlign: 'center',
    paddingBottom: 24,
    fontSize: 14,
  },
  resultContainer: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  imageContainer: {
    height: 300,
    backgroundColor: '#000',
  },
  capturedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
  },
  resultCard: {
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  successInfo: {
    marginLeft: 12,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#22c55e',
  },
  successSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  childInfo: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  childName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  childClass: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  emergencyCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  emergencyLabel: {
    fontSize: 12,
    color: '#92400e',
    marginBottom: 4,
  },
  emergencyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  emergencyPhone: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  callIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewProfileButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 16,
    alignItems: 'center',
  },
  viewProfileText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  notFoundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginLeft: 12,
  },
  notFoundText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 22,
  },
  registerButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 16,
    alignItems: 'center',
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  newScanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    margin: 16,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  newScanText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
});
