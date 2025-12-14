# ChildCare - Sistema de Gestão de Crianças

Sistema completo para gestão de cadastro de crianças com reconhecimento facial, incluindo aplicativo móvel e painel de gestão web.

## Funcionalidades

### Cadastro de Crianças
- Dados pessoais completos (nome, data de nascimento, documentos)
- Informações médicas (alergias, condições, medicamentos)
- Múltiplos responsáveis com dados de contato
- Endereço completo
- Turma e turno de frequência
- Upload de múltiplas fotos

### Reconhecimento Facial
- Detecção automática de faces nas fotos
- Extração de características faciais (face descriptors)
- Identificação de crianças através de câmera ou upload de foto
- Exibição de dados de contato de emergência ao identificar

### Gestão
- Dashboard com estatísticas
- Listagem com filtros e busca
- Perfis de usuário (admin, operador, visualizador)
- Histórico de alterações

## Estrutura do Projeto

```
├── backend/          # API Node.js + Express
├── web/              # Frontend React + Vite
├── mobile/           # App React Native + Expo
└── shared/           # Tipos compartilhados
```

## Tecnologias

### Backend
- Node.js + Express
- TypeScript
- MongoDB + Mongoose
- JWT para autenticação
- face-api.js para reconhecimento facial
- Sharp para processamento de imagens
- Multer para upload de arquivos

### Frontend Web
- React 18
- TypeScript
- Vite
- TailwindCSS
- React Query (TanStack)
- React Hook Form
- React Router DOM
- React Webcam
- Zustand (estado global)

### Mobile
- React Native
- Expo
- TypeScript
- React Navigation
- React Query
- Expo Camera
- Expo Image Picker
- Expo Secure Store

## Instalação

### Pré-requisitos
- Node.js 18+
- MongoDB
- npm ou yarn

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edite o .env com suas configurações
npm run dev
```

### Modelos de Reconhecimento Facial

Baixe os modelos do face-api.js e coloque na pasta `backend/models/`:
- ssd_mobilenetv1_model-weights_manifest.json
- face_landmark_68_model-weights_manifest.json
- face_recognition_model-weights_manifest.json

Modelos disponíveis em: https://github.com/justadudewhohacks/face-api.js/tree/master/weights

### Frontend Web

```bash
cd web
npm install
npm run dev
```

Acesse: http://localhost:3000

### Mobile

```bash
cd mobile
npm install
npx expo start
```

Use o app Expo Go no celular ou um emulador.

## Variáveis de Ambiente

### Backend (.env)

```
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/child_management
JWT_SECRET=sua-chave-secreta
JWT_EXPIRES_IN=7d
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
FACE_RECOGNITION_THRESHOLD=0.6
```

### Mobile

Edite `src/services/api.ts` para configurar a URL da API:

```typescript
const API_URL = 'http://SEU_IP:3001/api';
```

## API Endpoints

### Autenticação
- `POST /api/auth/register` - Cadastrar usuário
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Perfil do usuário
- `PUT /api/auth/profile` - Atualizar perfil
- `PUT /api/auth/change-password` - Alterar senha

### Crianças
- `GET /api/children` - Listar crianças
- `GET /api/children/statistics` - Estatísticas
- `GET /api/children/:id` - Detalhes de uma criança
- `POST /api/children` - Cadastrar criança
- `PUT /api/children/:id` - Atualizar criança
- `DELETE /api/children/:id` - Desativar criança
- `POST /api/children/:id/photos` - Upload de foto
- `DELETE /api/children/:id/photos/:index` - Remover foto

### Reconhecimento Facial
- `GET /api/face-recognition/status` - Status do serviço
- `POST /api/face-recognition/recognize` - Identificar face
- `POST /api/face-recognition/detect` - Detectar face
- `POST /api/face-recognition/reprocess/:childId` - Reprocessar fotos

## Segurança

- Autenticação JWT em todas as rotas protegidas
- Senhas armazenadas com bcrypt
- Validação de dados de entrada
- Sanitização de uploads
- CORS configurado
- Controle de acesso por roles

## Próximos Passos

- [ ] Adicionar relatórios em PDF
- [ ] Implementar notificações push
- [ ] Histórico de presença
- [ ] Controle de entrada/saída
- [ ] Backup automático de dados
- [ ] Integração com câmeras IP
- [ ] Reconhecimento em tempo real

## Licença

MIT License

## Autor

Desenvolvido para gestão escolar e creches.
