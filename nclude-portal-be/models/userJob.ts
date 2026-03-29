import mongoose, { Document } from "mongoose";
import { Schema } from "mongoose";
import { v4 as uuidv4 } from 'uuid';

export interface IUserJob extends Document {
  _id:string;
  userId:string;
  jobId:string;
  saved:boolean;
  applied:boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const userJobSchema : Schema<IUserJob>= new mongoose.Schema({
    _id:{
        type: String, 
        default: () => uuidv4().replace(/\-/g, '')
      },
    userId:{
     type:String,
     ref : "User",
     required:true,
    },
    jobId:{
     type:String,
     ref:"User",
     required:true,
    },
    saved:{
     type:Boolean,
     default:false,
    },
    applied:{
     type:Boolean,
     default:false,
    }
 },{timestamps:true});


 const UserJob = mongoose.model('UserJob',userJobSchema);

 export default UserJob;