import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

interface WorkHistory {
  employer?: string;
  jobTitle?: string;
  resp?: string[];
  startDate?: string;
  endDate?: string;
}

interface Education {
  startYear?: string;
  endYear?: string;
  major?: string;
  level?: string;
  schoolName?: string;
  status?: string;
}

interface SOC {
  soc_code?: string;
  alternate_soc_codes?: string[];
}

export interface IUserInfo extends Document {
  _id: string;
  userId: string;
  skills?: string[];
  summary?: string;
  workHistory?: WorkHistory[];
  education?: Education[];
  SOC?: SOC;
  createdAt?: Date;
  updatedAt?: Date;
}


const UserInfoSchema : Schema<IUserInfo> = new Schema({
    _id:{
      type: String, 
      default: () => uuidv4().replace(/\-/g, '')
    },
    
    userId:{
        type:String,
        required : true,
        ref : 'User'
    },
    
    skills : [{
        type : String,
    }],
    
    summary : {
        type : String,
    },

    workHistory: [
        {
          employer: {
            type: String,
            required: false,
          },
          jobTitle: {
            type: String,
            required: false,
          },
          resp: [
            {
                type: String,
                required: false,
            }
          ],
          startDate: {
            type: String,
            required: false,
          },
          endDate: {
            type: String,
            required: false,
          },
        },
    ],

    education: [
        {
          
          startYear: {
            type: String,
          },
          endYear: {
            type: String,
          },
          major:{
            type: String,
          },
          level:{
            type : String,
          },
          schoolName:{
            type : String,
          },
          status : {
            type : String,
          },
          
        },
    ],

    SOC: {
      soc_code: {
        type: String,
        required: false,
      },
      alternate_soc_codes: [
        {
          type: String,
          required: false,
        },
      ],
    },
},{timestamps :true});

const UserInfo = mongoose.model('UserInfo',UserInfoSchema);

export default UserInfo;