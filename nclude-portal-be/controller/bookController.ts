import { Request, Response } from "express";
import { updateBookRating, uploadBookToIstemLibDB } from "../utils/bookUtils";
import { AuthenticatedRequest } from "./userControllers";
import Review from "../models/review";
import { getAllBooksFromDb } from "../utils/manuallUploadUtils";

export interface UploadBookRequestBody {
    title:string,
    author:string,
    language:string,
    category:string,
    formatType:string,
    url : string,
}

export interface ReviewBookRequestBody {
  bookId:string,
  rating:number,
  comment:string,
}


export const uploadBookController = 
async (req:Request,res:Response)=>{
  try {
    const requestBody : UploadBookRequestBody = req.body as UploadBookRequestBody;
    const book = await uploadBookToIstemLibDB(requestBody);
    res.status(201).send({
        success : true,
        message : "Book Updated in the DB",
        book,
    });
  } catch (error:any) {
    console.log("error in uploadBookController : ",error.message);
  }
}

export const addReviewController = 
async (req:AuthenticatedRequest , res: Response)=>{
  try {
    const requestBody : ReviewBookRequestBody = req.body as ReviewBookRequestBody;
    const userId = req.user?.id;


    const newReview = new Review({
      bookId:requestBody.bookId,
      userId: userId,
      rating: requestBody.rating,
      comment:requestBody.comment
    });

    // Saving the new review to the database
    await newReview.save();
    const book = await updateBookRating(requestBody.bookId);
    res.status(201).send({
      success:true,
      book : book
    })
  } catch (error:any) {
    console.log("error : ",error.message);
  }
}

export const getUserReviewController = 
async (req:AuthenticatedRequest , res : Response)=>{
  try {
    console.log('inside getUserReviewController');
    // console.log(req.params);
    const bookId = req.params.bookId;
    const userId = req.user?.id;
    // console.log(userId);
    const userReview = await Review.findOne({bookId:bookId,userId:userId});
    res.status(200).send({
      success:true,
      review : userReview,
    })

  } catch (error : any) {
    console.error("error in getUserReviewController : ",error.message);
    res.status(404).send({
      success:false,
      message : error.message
    });
  }
}


export const allBooksController 
= async (req : Request,res:Response)=>{
  try {
    const books = await getAllBooksFromDb();
    res.status(200).send(books);
  } catch (error) {
    
  }
}


export const allCommentsController 
= async (req:AuthenticatedRequest , res : Response) =>{
  try {
    console.log('inside allCommentsController');
    const userId = req.user?.id;
    const bookId = req.params.bookId;

    const comments = await Review.find({bookId:bookId});
    const finalComments = comments.filter((comment) => comment.userId !== userId);

    return res.status(200).send({
      success : true,
      comments : finalComments
    })

  } catch (error : any) {
    console.log("error in allCommentsController : ",error.message);
  }
}