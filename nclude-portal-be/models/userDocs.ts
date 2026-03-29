import { Schema, model } from "mongoose";
import { v4 as uuidv4 } from "uuid";

interface IUserDoc extends Document {
  _id: string;
  uid: string;
  userId: string;
  url?: string;
  isDownloadable: boolean;
  fileName: string;
  tag?: string;
}

const userDocSchema = new Schema<IUserDoc>(
  {
    _id: {
      type: String,
      default: () => uuidv4().replace(/\-/g, ""),
    },
    uid: { type: String, required: true },
    userId: { type: String, required: true, ref: "User" },
    url: { type: String },
    isDownloadable: { type: Boolean, required: true },
    fileName: { type: String, required: true },
    tag: { type: String },
  },
  { timestamps: true }
);

const UserDoc = model("UserDoc", userDocSchema);

export default UserDoc;
