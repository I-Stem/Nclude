import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

interface ISavedBook extends Document{
    _id : string;
    bookId : string;
    userId : string;
    formatType : string;
    formatLink : string;
}

const SavedBookSchema:Schema = new Schema({
    _id : {
        type: String, 
        default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
    },
    bookId: { type: String, required: true, ref: 'Book' },
    userId: { type: String, required: true, ref: 'User' },
    formatType : {type:String , required:true},
    formatLink:{type:String,required : true},
})

const SavedBook = mongoose.model<ISavedBook>('SavedBook',SavedBookSchema);

export default SavedBook;