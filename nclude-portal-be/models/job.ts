import mongoose, { Document, Schema, Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
// Define the interfaces for nested structures
interface Location {
  lat?: string;
  lon?: string;
}

interface SOC {
  soc_code?: string;
  alternate_soc_codes?: string[];
}

// Define the main interface extending Mongoose Document
export interface IJob extends Document {
  _id: string;
  company: string;
  title: string;
  location?: Location[];
  address?: string;
  dateOfPosting?: Date;
  job_nature?: string;
  jobDetailLink: string;
  jobuid?: string;
  work_experience?: string;
  required_education?: string;
  SOC?: SOC;
  logo_url?: string; 
  minQualification?:string;
  prefQualification?:string;
  resposibilites?:string;
  aboutJob?:string;
  job_category?:string;
  createdAt?: Date;
  updatedAt?: Date;
  pwd_details?: string
}

// Define the Mongoose schema
const jobSchema: Schema<IJob> = new Schema({
  _id:{
    type: String, 
    default: () => uuidv4().replace(/\-/g, '')
  },
  company: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  location: [
    {
      lat: {
        type: String,
        required: false,
      },
      lon: {
        type: String,
        required: false,
      },
    },
  ],
  address: 
    {
      type: String,
      required: false,
    },
  dateOfPosting: {
    type: Date,
    required: false,
  },
  job_nature: {
    type: String,
    required: false,
  },
  jobDetailLink: {
    type: String,
    required: true,
    unique:true,
  },
  jobuid: {
    type: String,
    required: false,
  },
  work_experience: {
    type: String,
    required: false,
  },
  required_education: {
    type: String,
    required: false,
  },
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
  minQualification: {
    type:String,
    required:false,
  },
  prefQualification : {
    type:String,
    required:false,
  },
  resposibilites : {
    type:String,
    required:false,
  },
  aboutJob:{
    type:String,
    required:false,
  },
  pwd_details: {
    type: String,
    required: false,
  },
  job_category: {
    type: String,
    required: true
  },
  logo_url: {
    type: String,
    required: false, // optional
  }
}, { timestamps: true });

// Create the Mongoose model
const Job: Model<IJob> = mongoose.model<IJob>('Job', jobSchema);

export default Job;
