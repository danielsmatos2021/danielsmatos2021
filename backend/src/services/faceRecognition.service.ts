import * as faceapi from 'face-api.js';
import * as tf from '@tensorflow/tfjs-node';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { Child } from '../models/Child';

// Configure face-api.js to use tfjs-node
const canvas = require('canvas');
const { Canvas, Image, ImageData } = canvas;
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

export class FaceRecognitionService {
  private static initialized = false;
  private static modelsPath = path.join(__dirname, '..', '..', 'models');

  static async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Check if models directory exists
      if (!fs.existsSync(this.modelsPath)) {
        fs.mkdirSync(this.modelsPath, { recursive: true });
        console.log('⚠️ Face recognition models directory created. Please download models.');
        console.log('Download models from: https://github.com/justadudewhohacks/face-api.js/tree/master/weights');
        return;
      }

      // Load face-api.js models
      await faceapi.nets.ssdMobilenetv1.loadFromDisk(this.modelsPath);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(this.modelsPath);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(this.modelsPath);

      this.initialized = true;
      console.log('✅ Face recognition models loaded');
    } catch (error) {
      console.error('❌ Error loading face recognition models:', error);
      console.log('⚠️ Face recognition will be disabled');
    }
  }

  static async detectFace(imageBuffer: Buffer): Promise<faceapi.WithFaceDescriptor<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }>> | null> {
    if (!this.initialized) {
      throw new Error('Face recognition service not initialized');
    }

    try {
      // Resize image for better processing
      const resizedBuffer = await sharp(imageBuffer)
        .resize(640, 640, { fit: 'inside' })
        .jpeg({ quality: 90 })
        .toBuffer();

      // Load image using canvas
      const img = await canvas.loadImage(resizedBuffer);

      // Detect face with landmarks and descriptor
      const detection = await faceapi
        .detectSingleFace(img)
        .withFaceLandmarks()
        .withFaceDescriptor();

      return detection || null;
    } catch (error) {
      console.error('Error detecting face:', error);
      throw error;
    }
  }

  static async extractFaceDescriptor(imageBuffer: Buffer): Promise<number[] | null> {
    const detection = await this.detectFace(imageBuffer);

    if (!detection) {
      return null;
    }

    return Array.from(detection.descriptor);
  }

  static async recognizeFace(imageBuffer: Buffer): Promise<{
    childId: string;
    childName: string;
    confidence: number;
    photoUrl: string;
  } | null> {
    if (!this.initialized) {
      throw new Error('Face recognition service not initialized');
    }

    try {
      const queryDescriptor = await this.extractFaceDescriptor(imageBuffer);

      if (!queryDescriptor) {
        return null;
      }

      // Get all children with face descriptors
      const children = await Child.find({
        active: true,
        'photos.faceDescriptor': { $exists: true, $ne: [] },
      });

      let bestMatch: {
        childId: string;
        childName: string;
        confidence: number;
        photoUrl: string;
      } | null = null;
      let minDistance = Infinity;

      const threshold = parseFloat(process.env.FACE_RECOGNITION_THRESHOLD || '0.6');

      for (const child of children) {
        for (const photo of child.photos) {
          if (photo.faceDescriptor && photo.faceDescriptor.length > 0) {
            const distance = faceapi.euclideanDistance(
              queryDescriptor,
              photo.faceDescriptor
            );

            if (distance < minDistance && distance < threshold) {
              minDistance = distance;
              bestMatch = {
                childId: child._id.toString(),
                childName: child.name,
                confidence: Math.round((1 - distance) * 100),
                photoUrl: photo.url,
              };
            }
          }
        }
      }

      return bestMatch;
    } catch (error) {
      console.error('Error recognizing face:', error);
      throw error;
    }
  }

  static async processAndSavePhoto(
    imageBuffer: Buffer,
    childId: string,
    isMain: boolean = false
  ): Promise<{
    url: string;
    faceDescriptor: number[] | null;
  }> {
    // Process image (resize and optimize)
    const processedBuffer = await sharp(imageBuffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Extract face descriptor
    let faceDescriptor: number[] | null = null;
    if (this.initialized) {
      faceDescriptor = await this.extractFaceDescriptor(processedBuffer);
    }

    // Save photo
    const uploadsDir = process.env.UPLOAD_DIR || './uploads';
    const childPhotosDir = path.join(uploadsDir, 'children');

    if (!fs.existsSync(childPhotosDir)) {
      fs.mkdirSync(childPhotosDir, { recursive: true });
    }

    const filename = `${childId}_${Date.now()}.jpg`;
    const filepath = path.join(childPhotosDir, filename);

    await sharp(processedBuffer).toFile(filepath);

    return {
      url: `/uploads/children/${filename}`,
      faceDescriptor,
    };
  }

  static isInitialized(): boolean {
    return this.initialized;
  }
}
