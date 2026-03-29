import { UploadBookRequestBody } from "../controller/bookController";
import Book from "../models/book";
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import Review from "../models/review";


export const getBookKeyWithPrefix = async(bookId:string)=>{
    try {
       console.log('inside getBookKeyWithPrefix');
       const book = await Book.findOne({_id:bookId});
       if(!book){
        throw new Error("Book Not found!");
       }

       const formats = book.formats;
       const s3Url = formats[0].url;
       console.log("s3Url :",s3Url);
       const parts = s3Url.replace('https://', '').split('/');

       // Extract the folder (bucket name) and the key (path to the object)
       const folder = parts[0];
       const key = decodeURIComponent(parts.slice(1).join('/'));
       const cleanedUrl = key.replace(/\+/g, ' ');

       console.log("key:",cleanedUrl);
       return cleanedUrl;
    } catch (error:any) {
       console.log("error in getBookKeyWithPrefix : ",error.message);
       throw new Error(error);
    }
}


export const uploadBookToIstemLibDB = async (bookDetails : UploadBookRequestBody)=>{
   try {
      console.log("inside uploadBookToIstemLibDB");
      const book = new Book({
         title : bookDetails.title,
         author : bookDetails.author,
         language : bookDetails.language,
         category : bookDetails.category,
         formats : [
            {
               formatType : bookDetails.formatType,
               url : bookDetails.url
            }
         ]
      });

      const savedBook = await book.save();
      console.log('book Saved :', savedBook);
      return savedBook;
   } catch (error:any) {
      console.log("error in uploadBookToIstemLibDB : ",error.message);
   }
}


const uploadBooks2 = async (filePath:any, title: string, author: string, category: string, language: string) => {
   try {
     
 
     // Create a FormData object and append your fields
     const formData = new FormData();
     const stream = fs.createReadStream(filePath);
     formData.append('file', stream, path.basename(filePath));
     formData.append('bookName', title);
     formData.append('author', author);
     formData.append('category', category);
     formData.append('language', language);
 
     // Make a POST request to your API endpoint
     const response = await axios.post(`http://localhost:4000/api/uploadBook`, formData, {
      headers: {
         ...formData.getHeaders()
     },
     withCredentials:true,
     });
 
     console.log(response.data);
   } catch (error: any) {
     console.error(`Error uploading ${title}: ${error.message}`);
   }
 };

export const allBooks = async ()=>{
   try {
      console.log("inside all books");
      const folderPath = path.join(__dirname, 'teluguBooks');
      const files = fs.readdirSync(folderPath);
      console.log(files.length);

      for (const file of files){
         console.log(file);
         const filePath = path.join(folderPath,file);
         if(path.extname(file)==='.docx'){
            await uploadBooks2(filePath,file.split(".")[0],"CBSE","School Textbooks","English");
            // await uploadBooks2(filePath,"kd","kd","kd","kd");
           
         }else{
            console.log('file is not docx');
         }
      }
   } catch (error:any) {
      console.log('error here : ',error.message);
   }
}


export const updateBookRating = async (bookId:string)=> {
   try {
      console.log('inside updateBookRating')
      const reviews = await Review.find({ bookId });
      console.log(reviews);
      const averageRating = reviews.reduce((acc, review) => acc + review.rating, 0) / reviews.length;
   
      const book = await Book.findByIdAndUpdate(bookId, { rating: averageRating },{ new: true });
      console.log("book rating updated! : ",book);
      return book;
   } catch (error : any) {
      console.log("error in updateBookRating : ",error.message);
      throw error;
   }
 }