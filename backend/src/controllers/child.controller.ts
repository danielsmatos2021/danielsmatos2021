import { Response, NextFunction } from 'express';
import { Child } from '../models/Child';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { FaceRecognitionService } from '../services/faceRecognition.service';
import fs from 'fs';
import path from 'path';

export const createChild = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const childData = {
      ...req.body,
      createdBy: req.userId,
    };

    const child = await Child.create(childData);

    res.status(201).json({
      success: true,
      message: 'Criança cadastrada com sucesso',
      data: { child },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllChildren = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      class: childClass,
      shift,
      active = 'true',
      sortBy = 'name',
      sortOrder = 'asc',
    } = req.query;

    const query: Record<string, unknown> = {};

    // Filter by active status
    if (active !== 'all') {
      query.active = active === 'true';
    }

    // Search by name
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Filter by class
    if (childClass) {
      query.class = childClass;
    }

    // Filter by shift
    if (shift) {
      query.shift = shift;
    }

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const sortOptions: Record<string, 1 | -1> = {
      [sortBy as string]: sortOrder === 'desc' ? -1 : 1,
    };

    const [children, total] = await Promise.all([
      Child.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .populate('createdBy', 'name email')
        .lean(),
      Child.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        children,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getChildById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const child = await Child.findById(id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    res.json({
      success: true,
      data: { child },
    });
  } catch (error) {
    next(error);
  }
};

export const updateChild = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const updateData = {
      ...req.body,
      updatedBy: req.userId,
    };

    const child = await Child.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    res.json({
      success: true,
      message: 'Dados atualizados com sucesso',
      data: { child },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteChild = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const child = await Child.findById(id);

    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    // Soft delete - just mark as inactive
    child.active = false;
    child.updatedBy = req.userId as any;
    await child.save();

    res.json({
      success: true,
      message: 'Criança desativada com sucesso',
    });
  } catch (error) {
    next(error);
  }
};

export const uploadPhoto = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { isMain } = req.body;

    const child = await Child.findById(id);
    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    if (!req.file) {
      throw new AppError('Nenhuma foto enviada', 400);
    }

    // Process photo and extract face descriptor
    const { url, faceDescriptor } = await FaceRecognitionService.processAndSavePhoto(
      req.file.buffer,
      id,
      isMain === 'true'
    );

    // If setting as main, unset other main photos
    if (isMain === 'true') {
      child.photos.forEach((photo) => {
        photo.isMain = false;
      });
    }

    // Add photo to child
    child.photos.push({
      url,
      isMain: isMain === 'true' || child.photos.length === 0,
      faceDescriptor: faceDescriptor || undefined,
      uploadedAt: new Date(),
    });

    child.updatedBy = req.userId as any;
    await child.save();

    res.json({
      success: true,
      message: faceDescriptor
        ? 'Foto enviada e face detectada com sucesso'
        : 'Foto enviada (nenhuma face detectada)',
      data: {
        photo: child.photos[child.photos.length - 1],
        faceDetected: !!faceDescriptor,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deletePhoto = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id, photoIndex } = req.params;

    const child = await Child.findById(id);
    if (!child) {
      throw new AppError('Criança não encontrada', 404);
    }

    const index = parseInt(photoIndex);
    if (index < 0 || index >= child.photos.length) {
      throw new AppError('Foto não encontrada', 404);
    }

    // Delete file from disk
    const photoUrl = child.photos[index].url;
    const uploadsDir = process.env.UPLOAD_DIR || './uploads';
    const filepath = path.join(uploadsDir, photoUrl.replace('/uploads/', ''));

    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }

    // Remove from array
    const wasMain = child.photos[index].isMain;
    child.photos.splice(index, 1);

    // If deleted was main and there are other photos, set first as main
    if (wasMain && child.photos.length > 0) {
      child.photos[0].isMain = true;
    }

    child.updatedBy = req.userId as any;
    await child.save();

    res.json({
      success: true,
      message: 'Foto removida com sucesso',
    });
  } catch (error) {
    next(error);
  }
};

export const getStatistics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [
      totalChildren,
      activeChildren,
      childrenByShift,
      childrenByClass,
      childrenWithPhotos,
    ] = await Promise.all([
      Child.countDocuments(),
      Child.countDocuments({ active: true }),
      Child.aggregate([
        { $match: { active: true } },
        { $group: { _id: '$shift', count: { $sum: 1 } } },
      ]),
      Child.aggregate([
        { $match: { active: true } },
        { $group: { _id: '$class', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Child.countDocuments({ active: true, 'photos.0': { $exists: true } }),
    ]);

    res.json({
      success: true,
      data: {
        totalChildren,
        activeChildren,
        inactiveChildren: totalChildren - activeChildren,
        childrenWithPhotos,
        childrenWithoutPhotos: activeChildren - childrenWithPhotos,
        byShift: childrenByShift.reduce((acc, item) => {
          acc[item._id || 'unassigned'] = item.count;
          return acc;
        }, {} as Record<string, number>),
        byClass: childrenByClass.map((item) => ({
          class: item._id || 'Não atribuída',
          count: item.count,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};
