import { Router } from 'express';
import { param } from 'express-validator';
import * as faceRecognitionController from '../controllers/faceRecognition.controller';
import { auth, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { uploadToMemory } from '../middleware/upload';

const router = Router();

// All routes require authentication
router.use(auth);

// Get service status
router.get('/status', faceRecognitionController.getServiceStatus);

// Recognize face in uploaded image
router.post(
  '/recognize',
  uploadToMemory.single('image'),
  faceRecognitionController.recognizeFace
);

// Detect face in uploaded image (without recognition)
router.post(
  '/detect',
  uploadToMemory.single('image'),
  faceRecognitionController.detectFace
);

// Reprocess photos for a child to extract face descriptors
router.post(
  '/reprocess/:childId',
  authorize('admin'),
  [param('childId').isMongoId().withMessage('ID inválido')],
  validateRequest,
  faceRecognitionController.reprocessPhotos
);

export default router;
