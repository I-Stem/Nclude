import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// user (orgId and role as user) , org , org-admin (they will have isOrg as false , but will have orgId and will have role as admin)
export interface IAccountInfo extends Document {
  _id:string,
  userId: string;
  employmentStatus?: string;
  jobSearchStatus?: string;
  disability?: string;
  preferredIndustry?: string;
  preferredRole?: string;
}

const AccountInfoSchema: Schema = new Schema({
  _id: { 
    type: String, 
    default: () => uuidv4().replace(/\-/g, ''), // Generate UUID and remove dashes
  },
  userId: {
    type: String,
    required : true,
    ref : 'User'
  },
  employmentStatus : {
    type : String,
  },
  jobSearchStatus : {
    type: String,
  },
  disability : {
    type : String,
  },
  preferredIndustry:{
    type: String,
  },
  preferredRole:{
    type: String,
  },
},{timestamps:true});



const AccountInfo = mongoose.model<IAccountInfo>('AccountInfo', AccountInfoSchema);

export default AccountInfo;
