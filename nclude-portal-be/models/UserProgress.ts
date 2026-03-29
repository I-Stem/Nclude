import { Schema, model } from "mongoose";
import { v4 as uuidv4 } from "uuid";

export interface IUserProgress extends Document {
  _id        : string;
  userId     : string;
  bookId     : string;
  topicIndex : number;
}


const userProgressSchema = new Schema<IUserProgress>({
    _id: {
        type: String,
        default: () => uuidv4().replace(/\-/g, ""),
      },
      userId: { 
        type: String, 
        required: true, 
        ref: "User" 
      },
      bookId : {
        type : String,
        required: true,
        ref : "Book"
      },
      topicIndex : {
        type     : Number,
        default  : 0,
        required : true
      }
},{timestamps:true});

const UserProgress = model("UserProgress",userProgressSchema);

export default UserProgress;