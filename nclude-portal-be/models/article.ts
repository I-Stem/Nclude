import mongoose from "mongoose";

const ArticleSchema = new mongoose.Schema({
  index: {
    type: Number,
    required: true
  },
  lang: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    required: true,
  },
  url: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  body: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
  },
  source: {
    type: String,
    required: true,
  },
  authors: {
    type: [String], // Array of strings
    required: false, 
  },
  imgUrl: {
    type: String, // Array of strings
    required: false, 
  },
});

const Article = mongoose.model("Article", ArticleSchema);
export default Article;
