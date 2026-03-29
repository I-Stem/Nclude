import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const WhitelistedEmailSchema : Schema = new Schema({
    _id : {
        type: String, 
        default: () => uuidv4().replace(/\-/g, '')
    },
    email:{
        type:String,
        unique : true,
    }
},{timestamps:true});

const WhitelistedEmail = mongoose.model('WhitelistedEmail',WhitelistedEmailSchema);

export default WhitelistedEmail;