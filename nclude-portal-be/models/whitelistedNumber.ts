import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';


const WhitelistedNumberSchema:Schema = new Schema({
    _id : {
        type: String, 
        default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
    },
    phoneNumber : {
        type:String,
        unique : true,
    }
},{timestamps:true});

const WhitelistedNumber = mongoose.model('WhitelistedNumber' , WhitelistedNumberSchema);

export default WhitelistedNumber;