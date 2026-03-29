import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

interface IReview extends Document {
    _id: string;
    bookId: string; 
    userId: string;
    rating: number;
    comment?: string;
    createdAt: Date;
}


const ReviewSchema: Schema = new Schema({
    _id: { 
        type: String, 
        default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
    },
    bookId: { type: String, required: true, ref: 'Book' },
    userId: { type: String, required: true, ref: 'User' },
    rating: { type: Number, required: true },
    comment: { type: String, default: "" }, // Making it explicitly optional
    createdAt: { type: Date, default: Date.now },
  }, { timestamps: true });
  

const Review = mongoose.model<IReview>('Review', ReviewSchema);

export default Review;