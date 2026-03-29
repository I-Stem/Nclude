import mongoose, { Schema } from 'mongoose';

const LuckyDrawSurveySchema = new mongoose.Schema({
  userPhone : {
    type: String,
    required: true
  },
  participate : {
    type: Schema.Types.Mixed,
    default: null,
    required: false,
  },
  employmentAnswer : {
     type: String,
    required: false
  },
  incomeAnswer : {
    type: String,
    required: false
  },
  usageRatingAnswer : {
    type: String,
    required: false
  },
  callbackAnswer : {
    type: Schema.Types.Mixed,
    default: null,
    required: false
  }
}, { timestamps: true });

const LuckyDrawSurvey = mongoose.model("LuckyDrawSurvey", LuckyDrawSurveySchema);
export default LuckyDrawSurvey;
