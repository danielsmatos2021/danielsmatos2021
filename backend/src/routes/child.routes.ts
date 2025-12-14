import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as childController from '../controllers/child.controller';
import { auth, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validateRequest';
import { uploadToMemory } from '../middleware/upload';

const router = Router();

// Validation rules
const createChildValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nome é obrigatório')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('birthDate')
    .notEmpty()
    .withMessage('Data de nascimento é obrigatória')
    .isISO8601()
    .withMessage('Data de nascimento inválida'),
  body('gender')
    .notEmpty()
    .withMessage('Gênero é obrigatório')
    .isIn(['M', 'F', 'O'])
    .withMessage('Gênero inválido'),
  body('emergencyContact')
    .trim()
    .notEmpty()
    .withMessage('Contato de emergência é obrigatório'),
  body('emergencyPhone')
    .trim()
    .notEmpty()
    .withMessage('Telefone de emergência é obrigatório'),
  body('guardians')
    .isArray({ min: 1 })
    .withMessage('Pelo menos um responsável é obrigatório'),
  body('guardians.*.name')
    .trim()
    .notEmpty()
    .withMessage('Nome do responsável é obrigatório'),
  body('guardians.*.relationship')
    .trim()
    .notEmpty()
    .withMessage('Parentesco é obrigatório'),
  body('guardians.*.phone')
    .trim()
    .notEmpty()
    .withMessage('Telefone do responsável é obrigatório'),
];

const updateChildValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('birthDate')
    .optional()
    .isISO8601()
    .withMessage('Data de nascimento inválida'),
  body('gender')
    .optional()
    .isIn(['M', 'F', 'O'])
    .withMessage('Gênero inválido'),
];

const listValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite inválido'),
  query('sortBy').optional().isIn(['name', 'birthDate', 'createdAt', 'class']).withMessage('Campo de ordenação inválido'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Ordem de ordenação inválida'),
];

const idValidation = [
  param('id').isMongoId().withMessage('ID inválido'),
];

// Routes - All require authentication
router.use(auth);

// Statistics (before :id routes)
router.get('/statistics', childController.getStatistics);

// CRUD operations
router.get('/', listValidation, validateRequest, childController.getAllChildren);
router.get('/:id', idValidation, validateRequest, childController.getChildById);
router.post('/', authorize('admin', 'operator'), createChildValidation, validateRequest, childController.createChild);
router.put('/:id', authorize('admin', 'operator'), idValidation, updateChildValidation, validateRequest, childController.updateChild);
router.delete('/:id', authorize('admin'), idValidation, validateRequest, childController.deleteChild);

// Photo operations
router.post(
  '/:id/photos',
  authorize('admin', 'operator'),
  idValidation,
  validateRequest,
  uploadToMemory.single('photo'),
  childController.uploadPhoto
);
router.delete(
  '/:id/photos/:photoIndex',
  authorize('admin', 'operator'),
  idValidation,
  validateRequest,
  childController.deletePhoto
);

export default router;
