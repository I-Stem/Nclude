import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';


const UserPreferenceSchema : Schema = new Schema ({
    _id:{
        type: String, 
        default: () => uuidv4().replace(/\-/g, '')
      },
      
    userId:{
        type:String,
        required : true,
        ref : 'User'
    },
    speechRecognition: {
        type: Boolean,
        default: false,
        required: false,
    },
    flexibleSchedule: {
        type: Boolean,
        default: false,
        required: false,
    },
    remoteWork: {
        type: Boolean,
        default: false,
        required: false,
    },
    wheelchair: {
        type: Boolean,
        default: false,
        required: false,
    },
    guideDog: {
        type: Boolean,
        default: false,
        required: false,
    },
    publicTransport: {
        type: Boolean,
        default: false,
        required: false,
    },
    technology: {
        type: Boolean,
        default: false,
        required: false,
    },
    jobRestructuring: {
        type: Boolean,
        default: false,
        required: false,
    },
    partTime: {
        type: Boolean,
        default: false,
        required: false,
    },
    reader: {
        type: Boolean,
        default: false,
        required: false,
    },
    accomodationConcern: {
        type: Boolean,
        default: false,
        required: false,
    },
    willingToRelocate: {
        type: Boolean,
        required: false,
        default: false,
    },
    receiveDailyNewsNotification: {
        type: String,
        required: false
    },

},{timestamps:true});

const UserPreference = mongoose.model('UserPreference',UserPreferenceSchema);

export default UserPreference;