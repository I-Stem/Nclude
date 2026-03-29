import axios from "axios";
import Book, { Format, IBook } from "../models/book";
import { checkIfS3ObjectExists, listObjectsInS3Folder, uploadToS3Service } from "../services/awsService";
import { convertFileFormat } from "../services/conversionService";
import { addFormatInABook } from "../services/utilsService";
import { getBookKeyWithPrefix } from "./bookUtils";
const path = require('path');
const fs = require('fs').promises;

export const getAllBooksFromDb = async ()=>{
    try {
        console.log("inside getAllBooksFromDb");
        const books = await Book.find().select('_id title language');
        return books 

    } catch (error : any) {
        console.error("error in getAllBooksFromDb : ",error.message);
    }
}



export const changeAuthor = async ()=>{
    try {
        console.log('inside changeAuthor');
        const result = await Book.updateMany({}, { $set: { author: 'Telangana Books' } });
        console.log('Update result:', result);
    } catch (error:any) {
        console.log('error in changeAuthor : ',error.message);
    }
}

const format = 'epub';
const bookName  = 'temp';

const getBookUrl = (format : string ,bookName : string ,lang : string)=>{
    return `https://s3.us-west-2.amazonaws.com/inclusivestem.org-v2/nikhil/I_STEM/finalTelanganaBooks/${lang}/convertedFile/${format}/${bookName}.${format}`;
}

const getBookUrlForMp3 = (bookName : string ,lang:string)=>{
    return `https://s3.us-west-2.amazonaws.com/inclusivestem.org-v2/nikhil/I_STEM/finalTelanganaBooks/${lang}/convertedFile/mp3/${bookName}/`
}

const booksNameMap: any = {
    "Class 10 Biology" : "Class_10_Biology_TM",
    "Class 10 Evs" : "CLASS 10 EVS TELUGU",
    "Class 10 Physics":"Class 10_Physics",
    "Class 2 Math Part 1" : "Class 2_Math_Part 1_TM",
    "Class 2 Math Part 2" : "Class 2_Math_Part 2_TM",
    "Class 3 EVS Part 1" :  "Class 3_EVS_Part 1_TM",
    "Class 3 EVS Part 2" : "Class 3_EVS_Part 2_TM",
    "Class 3 Maths Part 1" : "Class 3_Maths_Part 1",
    "Class 3 Math Part 2" : "Class 3_Math_Part 2",
    "Class 4 EVS Part 1" : "Class 4_EVS_Part 1_TM",
    "Class 4 EVS Part 2" : "Class 4_EVS_Part 2_TM",
    "Class 4 Math Part 1":"Class 4_Math_ Part 1_ TM",
    "Class 4 Math Part 2" : "Class 4_Math_Part 2_TM",
    "Class 5 Math Part 2" : "Class 5_ Math_Part 2",
    "Class 6 Science part 1" : "Class 6_ Science_part 1_TM",
    "Class 6 Math Part 1" : "Class 6_Math_Part 1_TM",
    "Class 6 Math Part 2" : "Class 6_Math_Part 2",
    "Class 6 Science Part 2" : "Class 6_Science_Part 2_TM",
    "Class 7 Science Part 1" : "Class 7_Science_Part 1_TM",
    "Class 7 Science Part 2" : "Class 7_Science_Part 2_TM",
    "Class 8 Math Part 2" : "Class 8_Biology_TM_part2",
    "Class 9 Physics"  : "Class 9_Physics_TM",
    "Class 5 EVS part 1" : "Class_5_EVS_part 1_ TM",
    "Class 5 EVS part 2" : "Class_5_EVS_part 2_TM"
}


export const changeFormatUrl = async ()=>{
    try {
        for (const key of Object.keys(booksNameMap)) {
            const value = booksNameMap[key];
            console.log(`Key: ${key}, Value: ${value}`);

            const newFormatData : Format[] = [
                {
                    formatType : 'docx',
                    url : getBookUrl('docx',value,"Telugu")
                },{
                    formatType : 'html',
                    url : getBookUrl('html',value,"Telugu")
                },{
                    formatType : 'epub',
                    url : getBookUrl('epub',value,"Telugu")
                },{
                    formatType : 'pdf',
                    url : getBookUrl('pdf',value,"Telugu")
                },{
                    formatType : 'mp3',
                    url : getBookUrlForMp3(value,"Telugu"),
                    isFolder : true
                }
            ]

            await Book.findOneAndUpdate({language:"Telugu",title:key},{
                $set : {formats : newFormatData , isUpdated: true}
            },{
                new: true
            });

        }

        console.log("New format is updated for books");
    } catch (error:any) {
        console.log(error.message);
    }
}

export const updateBookFormatsIfInvalid = async () => {
    try {
      const books: IBook[] = await Book.find();
  
      for (const book of books) {
        const validFormats = [];
  
        for (const format of book.formats) {
            if(format.formatType=='mp3')
                continue;
 
          const isValid = await isUrlValid(format.url);
          if (isValid) {
            validFormats.push(format);
          }
        }
  
        if (validFormats.length !== book.formats.length) {
          book.formats = validFormats;
          await book.save();
          console.log(`Updated book with ID: ${book._id}`);
        }
      }
  
      console.log('All books checked and updated if necessary.');
    } catch (error) {
      console.error('Error updating book formats:', error);
    }
  };


const isUrlValid = async (url: string): Promise<boolean> => {
    try {
      const response = await axios.head(url);
      return response.status === 200;
    } catch (error) {
      return false;
    }
  };



export const uploadBooks = async ()=>{
    try {
        const resp = await listObjectsInS3Folder('inclusivestem.org-v2','nikhil/I_STEM/finalTelanganaBooks/Telugu/convertedFile/docx');
        const books = extractBookNames(resp);
        console.log(books);
        console.log(books.length);
        for (const book of books){
            const lang = 'Telugu';
            const newBook = new Book({
                title : book,
                language : lang,
                category : "School Textbooks",
                formats : [
                    {
                        formatType : 'docx',
                        url : getBookUrl('docx',book,lang),
                    },
                    {
                        formatType : "pdf",
                        url : getBookUrl('pdf',book,lang),
                    },
                    {
                        formatType : 'html',
                        url : getBookUrl('html',book,lang)
                    },
                    {
                        formatType : 'epub',
                        url : getBookUrl('epub',book,lang),
                    },
                    {
                        formatType : 'mp3',
                        url : getBookUrlForMp3(book,lang),
                        isFolder : true,
                    }
                
                ],
                isUpdated : true,
            });
            const finalBook = await newBook.save();
            console.log(finalBook);
        }
    } catch (error : any) {
        console.log(`error in uploadBooks : ${error.message}`);
        throw error;
    }
}



const extractBookNames = (fileList : any []) => {
    return fileList
      .filter(file => file.endsWith('.docx')) // filter out directories or non-docx files
      .map(file => {
        const parts = file.split('/');
        const fileName = parts[parts.length - 1];
        return fileName.replace('.docx', '');
      });
  };