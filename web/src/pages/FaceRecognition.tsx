import { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Webcam from 'react-webcam';
import {
  Camera,
  Upload,
  RefreshCw,
  CheckCircle,
  XCircle,
  User,
  Phone,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { faceRecognitionService } from '../services/faceRecognition.service';
import { FaceRecognitionResult } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FaceRecognition() {
  const [mode, setMode] = useState<'camera' | 'upload'>('camera');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<FaceRecognitionResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const videoConstraints = {
    width: 640,
    height: 480,
    facingMode: 'user',
  };

  const processImage = async (blob: Blob) => {
    setIsProcessing(true);
    setResult(null);

    try {
      const response = await faceRecognitionService.recognizeFromBlob(blob);
      setResult(response);

      if (response.recognized) {
        toast.success(`Criança identificada: ${response.child?.name}`);
      } else {
        toast('Nenhuma criança identificada', { icon: '🔍' });
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Erro ao processar imagem';
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const captureFromCamera = useCallback(async () => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        setCapturedImage(imageSrc);

        // Convert base64 to blob
        const response = await fetch(imageSrc);
        const blob = await response.blob();

        await processImage(blob);
      }
    }
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Preview image
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);

      await processImage(file);

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const reset = () => {
    setResult(null);
    setCapturedImage(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Reconhecimento Facial</h1>
        <p className="text-gray-600">Identifique crianças através de fotos</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera / Upload Section */}
        <div className="card">
          {/* Mode Toggle */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                setMode('camera');
                reset();
              }}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                mode === 'camera'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Camera className="w-5 h-5 inline-block mr-2" />
              Câmera
            </button>
            <button
              onClick={() => {
                setMode('upload');
                reset();
              }}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                mode === 'upload'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Upload className="w-5 h-5 inline-block mr-2" />
              Upload
            </button>
          </div>

          {/* Camera Mode */}
          {mode === 'camera' && (
            <div className="space-y-4">
              <div className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden">
                {capturedImage ? (
                  <img
                    src={capturedImage}
                    alt="Captured"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat="image/jpeg"
                    videoConstraints={videoConstraints}
                    className="w-full h-full object-cover"
                  />
                )}
                {isProcessing && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <LoadingSpinner size="lg" />
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {capturedImage ? (
                  <>
                    <button onClick={reset} className="btn-secondary flex-1">
                      <RefreshCw className="w-5 h-5 mr-2" />
                      Nova Captura
                    </button>
                  </>
                ) : (
                  <button
                    onClick={captureFromCamera}
                    disabled={isProcessing}
                    className="btn-primary flex-1"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Capturar e Identificar
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Upload Mode */}
          {mode === 'upload' && (
            <div className="space-y-4">
              <div
                className={`aspect-video bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors overflow-hidden ${
                  capturedImage ? 'border-solid border-gray-200' : ''
                }`}
                onClick={() => fileInputRef.current?.click()}
              >
                {capturedImage ? (
                  <img
                    src={capturedImage}
                    alt="Uploaded"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <Upload className="w-12 h-12 text-gray-400 mb-2" />
                    <p className="text-gray-600">Clique para selecionar uma foto</p>
                    <p className="text-sm text-gray-400">JPEG, PNG ou WebP</p>
                  </>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />

              {capturedImage && (
                <button onClick={reset} className="btn-secondary w-full">
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Nova Foto
                </button>
              )}

              {isProcessing && (
                <div className="flex items-center justify-center py-4">
                  <LoadingSpinner size="md" />
                  <span className="ml-2 text-gray-600">Processando...</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Result Section */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Resultado</h3>

          {!result && !isProcessing && (
            <div className="text-center py-12">
              <Camera className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">
                Capture ou envie uma foto para identificar
              </p>
            </div>
          )}

          {isProcessing && (
            <div className="text-center py-12">
              <LoadingSpinner size="lg" className="mb-4" />
              <p className="text-gray-600">Analisando face...</p>
            </div>
          )}

          {result && !isProcessing && (
            <div className="space-y-4">
              {result.recognized && result.child ? (
                <>
                  {/* Success */}
                  <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-200">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                    <div>
                      <p className="font-semibold text-green-800">
                        Criança Identificada!
                      </p>
                      <p className="text-sm text-green-600">
                        Confiança: {result.confidence}%
                      </p>
                    </div>
                  </div>

                  {/* Child Info */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
                        {result.child.matchedPhoto ? (
                          <img
                            src={result.child.matchedPhoto}
                            alt={result.child.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-gray-800">
                          {result.child.name}
                        </h4>
                        <p className="text-gray-600">
                          Turma: {result.child.class || 'Não definida'}
                        </p>
                        <p className="text-gray-600">
                          Turno:{' '}
                          {result.child.shift === 'morning'
                            ? 'Manhã'
                            : result.child.shift === 'afternoon'
                            ? 'Tarde'
                            : result.child.shift === 'full'
                            ? 'Integral'
                            : '-'}
                        </p>
                      </div>
                    </div>

                    {/* Emergency Contact */}
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Phone className="w-4 h-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-700">
                          Contato de Emergência
                        </span>
                      </div>
                      <p className="text-gray-800">
                        {result.child.emergencyContact}
                      </p>
                      <p className="text-primary-600 font-medium">
                        {result.child.emergencyPhone}
                      </p>
                    </div>

                    {/* Guardians */}
                    {result.child.guardians && result.child.guardians.length > 0 && (
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">
                            Responsáveis
                          </span>
                        </div>
                        <div className="space-y-2">
                          {result.child.guardians.map((guardian, index) => (
                            <div key={index} className="flex justify-between">
                              <span className="text-gray-800">
                                {guardian.name} ({guardian.relationship})
                              </span>
                              <span className="text-primary-600">
                                {guardian.phone}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <Link
                      to={`/children/${result.child._id}`}
                      className="btn-primary w-full"
                    >
                      Ver Perfil Completo
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  {/* Not Found */}
                  <div className="flex items-center gap-3 p-4 bg-yellow-50 rounded-xl border border-yellow-200">
                    <AlertCircle className="w-8 h-8 text-yellow-600" />
                    <div>
                      <p className="font-semibold text-yellow-800">
                        Nenhuma Correspondência
                      </p>
                      <p className="text-sm text-yellow-600">
                        A face não foi reconhecida no sistema
                      </p>
                    </div>
                  </div>

                  <div className="text-center py-4">
                    <p className="text-gray-600 mb-4">
                      A criança pode não estar cadastrada ou a foto precisa de
                      melhor qualidade.
                    </p>
                    <Link to="/children/new" className="btn-primary inline-flex">
                      Cadastrar Nova Criança
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tips */}
      <div className="card bg-blue-50 border-blue-200">
        <h3 className="font-semibold text-blue-800 mb-2">Dicas para melhor reconhecimento:</h3>
        <ul className="list-disc list-inside text-blue-700 space-y-1 text-sm">
          <li>Use boa iluminação, evite sombras no rosto</li>
          <li>Posicione a face de frente para a câmera</li>
          <li>Mantenha uma distância adequada (50-100cm)</li>
          <li>Evite óculos escuros ou obstruções no rosto</li>
          <li>A foto cadastrada deve ser recente e clara</li>
        </ul>
      </div>
    </div>
  );
}
