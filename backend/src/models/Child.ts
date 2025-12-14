import mongoose, { Document, Schema } from 'mongoose';

export interface IGuardian {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  cpf?: string;
  isMainGuardian: boolean;
}

export interface IChild extends Document {
  name: string;
  birthDate: Date;
  gender: 'M' | 'F' | 'O';
  cpf?: string;
  rg?: string;
  bloodType?: string;
  allergies?: string[];
  medicalConditions?: string[];
  medications?: string[];
  emergencyContact: string;
  emergencyPhone: string;
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
  guardians: IGuardian[];
  photos: {
    url: string;
    isMain: boolean;
    faceDescriptor?: number[];
    uploadedAt: Date;
  }[];
  enrollmentDate: Date;
  class?: string;
  shift?: 'morning' | 'afternoon' | 'full';
  observations?: string;
  active: boolean;
  createdBy: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const guardianSchema = new Schema<IGuardian>({
  name: {
    type: String,
    required: [true, 'Nome do responsável é obrigatório'],
    trim: true,
  },
  relationship: {
    type: String,
    required: [true, 'Parentesco é obrigatório'],
    trim: true,
  },
  phone: {
    type: String,
    required: [true, 'Telefone do responsável é obrigatório'],
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  cpf: {
    type: String,
    trim: true,
  },
  isMainGuardian: {
    type: Boolean,
    default: false,
  },
});

const childSchema = new Schema<IChild>(
  {
    name: {
      type: String,
      required: [true, 'Nome da criança é obrigatório'],
      trim: true,
      minlength: [2, 'Nome deve ter pelo menos 2 caracteres'],
      maxlength: [100, 'Nome deve ter no máximo 100 caracteres'],
      index: true,
    },
    birthDate: {
      type: Date,
      required: [true, 'Data de nascimento é obrigatória'],
    },
    gender: {
      type: String,
      enum: ['M', 'F', 'O'],
      required: [true, 'Gênero é obrigatório'],
    },
    cpf: {
      type: String,
      trim: true,
      sparse: true,
    },
    rg: {
      type: String,
      trim: true,
    },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', null],
    },
    allergies: [{
      type: String,
      trim: true,
    }],
    medicalConditions: [{
      type: String,
      trim: true,
    }],
    medications: [{
      type: String,
      trim: true,
    }],
    emergencyContact: {
      type: String,
      required: [true, 'Contato de emergência é obrigatório'],
      trim: true,
    },
    emergencyPhone: {
      type: String,
      required: [true, 'Telefone de emergência é obrigatório'],
      trim: true,
    },
    address: {
      street: { type: String, trim: true },
      number: { type: String, trim: true },
      complement: { type: String, trim: true },
      neighborhood: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      zipCode: { type: String, trim: true },
    },
    guardians: {
      type: [guardianSchema],
      validate: {
        validator: function (v: IGuardian[]) {
          return v && v.length > 0;
        },
        message: 'Pelo menos um responsável é obrigatório',
      },
    },
    photos: [{
      url: { type: String, required: true },
      isMain: { type: Boolean, default: false },
      faceDescriptor: { type: [Number] },
      uploadedAt: { type: Date, default: Date.now },
    }],
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
    class: {
      type: String,
      trim: true,
    },
    shift: {
      type: String,
      enum: ['morning', 'afternoon', 'full'],
    },
    observations: {
      type: String,
      trim: true,
      maxlength: [1000, 'Observações devem ter no máximo 1000 caracteres'],
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better search performance
childSchema.index({ name: 'text' });
childSchema.index({ 'guardians.name': 1 });
childSchema.index({ class: 1, shift: 1 });

export const Child = mongoose.model<IChild>('Child', childSchema);
