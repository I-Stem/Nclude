import mongoose from "mongoose";

const UserSessionSchema = new mongoose.Schema({
  userPhone : {
    type: String,
    required: true
  },
  currentStep : {
     type: String,
    required: true
  },
  selectedOptions : {
     type: [String],
    required: true
  },
  language : {
    type: String,
    required: true
  },
  token : {
    type: String,
    required: false
  },
  messages : {
    type: [String],
    required: true
  },
  origin : {
    type: String,
    required: true
  },
  newsPage : {
    type: Number,
    required: false
  },
  jobsPage : {
    type: Number,
    required: false
  },
  booksPage : {
    type: Number,
    required: false
  }
}, { timestamps: true });

const UserSession = mongoose.model("UserSession", UserSessionSchema);
export default UserSession;
