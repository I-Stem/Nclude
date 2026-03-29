import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export interface Format {
  formatType: string;
  url: string;
  isFolder?: boolean; // Add this property
  fileSize?: number;
}


export interface IBook extends Document {
  _id:string,
  title: string;
  author?: string;
  language: string;
  ISBN?: string;
  category: string;
  topics: string[];
  publicationDate?: Date;
  formats: Format[];
  downloads: number;
  rating: number;

  isUpdated: boolean;
}

const FormatSchema: Schema = new Schema({
  formatType: { 
    type: String, required: true,
    enum:['pdf','docx','html','epub','mp3','brf']
  },
  url: { type: String, required: true },
  isFolder: { type: Boolean, default: false }, // New property
  fileSize: { type: Number, }
});


const BookSchema: Schema = new Schema({
  _id: { 
        type: String, 
        default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
    },
  title: { type: String, required: true },
  author: { type: String, required: false },
  language: { type: String, required: true },
  ISBN: { type: String, unique: true, sparse: true }, // sparse: true allows for unique but optional
  category: { type: String, required: true },
  topics: [{ type: String }],
  publicationDate: { type: Date },
  formats: [FormatSchema], // Embedding FormatSchema
  downloads: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  
  isUpdated:{
    type:Boolean , default : false,
  }
  
}, { timestamps: true });

const Book = mongoose.model<IBook>('Book', BookSchema);

export default Book;
