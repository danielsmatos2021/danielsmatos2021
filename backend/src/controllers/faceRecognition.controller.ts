import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { FaceRecognitionService } from '../services/faceRecognition.service';
import { Child } from '../models/Child';
import { AppError } from '../middleware/errorHandler';

export const recognizeFace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!FaceRecognitionService.isInitialized()) {
      throw new AppError('Serviço de reconhecimento facial não está disponível', 503);
    }

    if (!req.file) {
      throw new AppError('Nenhuma imagem enviada', 400);
    }

    const result = await FaceRecognitionService.recognizeFace(req.file.buffer);

    if (!result) {
      return res.json({
        success: true,
        message: 'Nenhuma face reconhecida',
        data: {
          recognized: false,
          child: null,
        },
      });
    }

    // Get full child data
    const child = await Child.findById(result.childId)
      .select('name birthDate class shift photos guardians emergencyContact emergencyPhone')
      .lean();

    res.json({
      success: true,
      message: 'Face reconhecida com sucesso',
      data: {
        recognized: true,
        confidence: result.confidence,
        child: {
          ...child,
          matchedPhoto: result.photoUrl,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const detectFace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!FaceRecognitionService.isInitialized()) {
      throw new AppError('Serviço de reconhecimento facial não está disponível', 503);
    }

    if (!req.file) {
      throw new AppError('Nenhuma imagem enviada', 400);
    }

    const descriptor = await FaceRecognitionService.extractFaceDescriptor(req.file.buffer);

    res.json({
      success: true,
      data: {
        faceDetected: !!descriptor,
        descriptorLength: descriptor?.length || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const reprocessPhotos = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!FaceRecognitionService.isInitialized()) {
      throw new AppError('Serviço de reconhecimento facial não está disponível', 503);
    }

    const { childId } = req.params;

    const child = await Child.findById(childId);
    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    let processedCount = 0;
    let successCount = 0;

    for (let i = 0; i < child.photos.length; i++) {
      const photo = child.photos[i];
      processedCount++;

      try {
        const fs = await import('fs');
        const path = await import('path');

        const uploadsDir = process.env.UPLOAD_DIR || './uploads';
        const filepath = path.join(uploadsDir, photo.url.replace('/uploads/', ''));

        if (fs.existsSync(filepath)) {
          const imageBuffer = fs.readFileSync(filepath);
          const descriptor = await FaceRecognitionService.extractFaceDescriptor(imageBuffer);

          if (descriptor) {
            child.photos[i].faceDescriptor = descriptor;
            successCount++;
          }
        }
      } catch (err) {
        console.error(`Error processing photo ${photo.url}:`, err);
      }
    }

    await child.save();

    res.json({
      success: true,
      message: `Processamento concluído: ${successCount}/${processedCount} fotos com face detectada`,
      data: {
        total: processedCount,
        success: successCount,
        failed: processedCount - successCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getServiceStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const isInitialized = FaceRecognitionService.isInitialized();

    // Count children with face descriptors
    const childrenWithDescriptors = await Child.countDocuments({
      active: true,
      'photos.faceDescriptor.0': { $exists: true },
    });

    const totalActiveChildren = await Child.countDocuments({ active: true });

    res.json({
      success: true,
      data: {
        serviceAvailable: isInitialized,
        childrenWithFaceData: childrenWithDescriptors,
        totalActiveChildren,
        coverage: totalActiveChildren > 0
          ? Math.round((childrenWithDescriptors / totalActiveChildren) * 100)
          : 0,
      },
    });
  } catch (error) {
    next(error);
  }
};
