import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// user (orgId and role as user) , org , org-admin (they will have isOrg as false , but will have orgId and will have role as admin)
export interface IUser extends Document {
  _id:string,
  phoneNumber: string;
  userName: string;
  email : string;
  isOrg: boolean;
  orgId?: string;
  role?: string;
  scope?:string;
  passwordHash?: string;
  sessionId?:string;
  resume?: string; // Adding optional resume parameter,
  social?: string[]; // Optional social parameter as an array of strings,
  profileInfo?:string;
}

const UserSchema: Schema = new Schema({
  _id: { 
    type: String, 
    default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
  },
  phoneNumber : {
    type : String,
  },
  userName : {
    type:String,
    required : true,
  },
  email : {
    type : String,
  },
  isOrg:{
    type:Boolean,
    required : true,
    default : false,
  },
  orgId:{
    type:String,
    ref: 'User',
  },
  role : {
    type : String,
    required : true,
    enum: ['user', 'org', 'admin']
  },
  scope:{
    type:String,
    default : 'portal',
    enum : ['portal','library']
  },
  passwordHash : {
    type : String,
  },
  sessionId : {
    type : String
  },
  resume: {
    type: String,
    validate: {
      validator: function (v: string) {
        return /^https?:\/\/.+$/.test(v); // Validate that it is a URL
      },
      message: 'Invalid URL format for resume',
    },
  },
  social: [
    {
      type: String,
    },
  ],
  profileInfo : {
    type : String
  },
},{timestamps:true});



const User = mongoose.model<IUser>('User', UserSchema);

export default User;
