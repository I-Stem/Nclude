import { Response } from "express";
import loggerFactory from "../middleware/winstonLogger";
import { AuthenticatedRequest } from "./userControllers";
import Book from "../models/book";
import { getMp3FilesForBook } from "../services/ivrService";
import { HttpStatusCode } from "axios";
import { fetchAudioFromS3 } from "../services/awsService";
import UserProgress from "../models/UserProgress";
import { createFileNavigator } from "../services/fileNavigator";
import UserInfo from "../models/userInfo";
import { generateSocCodeForUser } from "../utils/jobUtils";
import { checkIfNumberIsWhiteListed } from "../services/utilsService";

const fileName = 'ivrControllers.ts';


export const getAudioFilesController = async (req:AuthenticatedRequest , res : Response)=>{

    const methodName = 'getAudioFilesController';
    const logger = loggerFactory(fileName,methodName);
    try {
        
        const bookId = req.params.bookId;
        const book = await Book.findOne({_id:bookId});
        let mp3FolderLink = '';
        const formatArray = book?.formats;
        if(!formatArray){
            return res.status(400).send("This book Do not have mp3 format");
        }
        for(const format of formatArray){
            if(format.formatType=='mp3'){
                mp3FolderLink = format.url;
                break;
            }
        }

        if(!mp3FolderLink){
            return res.status(400).send("This book Do not have mp3 format");
        }

        const resp = await getMp3FilesForBook(mp3FolderLink);
        
        return res.status(200).send(resp);
 
    } catch (error : any) {
        logger.error(error.message);
        res.status(500).send("Internal Server error");
    }
}

export const playAudioFileController = async(req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'playAudioFileController';
    const logger = loggerFactory(fileName,methodName);
    try {
        const userId = req.user?.id;
        const bookId = req.params.bookId;

        // get the list of files
        // get the current index number for the given book, if not available then create one , and then call the file navigator;

        const book = await Book.findOne({_id:bookId});
        let mp3FolderLink = '';
        const formatArray = book?.formats;
        if(!formatArray){
            return res.status(400).send("This book Do not have mp3 format");
        }
        for(const format of formatArray){
            if(format.formatType=='mp3'){
                mp3FolderLink = format.url;
                break;
            }
        }

        if(!mp3FolderLink){
            return res.status(400).send("This book Do not have mp3 format");
        }

        const files  = await getMp3FilesForBook(mp3FolderLink);
        


        const userProgress = await UserProgress.findOne({userId:userId,bookId:bookId});
        let index = 0;
        if(!userProgress){
            const progress = new UserProgress({
                userId : userId,
                bookId : bookId,
            });

            await progress.save();
        }else{
          index = userProgress.topicIndex;
        };

        if(!files){
            return res.status(HttpStatusCode.BadRequest).send("No audio files found for this book");
        }
        const fileNav = createFileNavigator(files,index);
        const resp = fileNav.playCurrent();

        const audioStream = await fetchAudioFromS3('inclusivestem.org-v2',resp);
        res.setHeader('Content-Type', 'audio/mpeg');
        res.status(HttpStatusCode.Ok);
        audioStream.pipe(res);        
    } catch (error : any) {
      logger.error(error.message);
      return res.status(HttpStatusCode.InternalServerError).send("Internal server error")
    }
}


export const playNextAudioController = async (req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'playNextAudioController';
    const logger = loggerFactory(fileName,methodName);
    try {
        const userId = req.user?.id;
        const bookId = req.params.bookId;

        const book = await Book.findOne({_id:bookId});
        let mp3FolderLink = '';
        const formatArray = book?.formats;
        if(!formatArray){
            return res.status(400).send("This book Do not have mp3 format");
        }
        for(const format of formatArray){
            if(format.formatType=='mp3'){
                mp3FolderLink = format.url;
                break;
            }
        }

        if(!mp3FolderLink){
            return res.status(400).send("This book Do not have mp3 format");
        }

        const files  = await getMp3FilesForBook(mp3FolderLink);
        
        const userProgress = await UserProgress.findOne({userId:userId,bookId:bookId});

        if(!userProgress){
            return res.status(HttpStatusCode.BadRequest).send("You have not started this book yet");
        }

        if(userProgress.topicIndex+1 == files.length){
            return res.status(HttpStatusCode.BadRequest).send("Cannot play next , as this is the last audio");
        }

        const fileNav = createFileNavigator(files,userProgress.topicIndex);
        const resp = fileNav.playNext();
        userProgress.topicIndex = userProgress.topicIndex + 1;
        await userProgress.save();
        const audioStream = await fetchAudioFromS3('inclusivestem.org-v2',resp);
        res.setHeader('Content-Type', 'audio/mpeg');
        res.status(HttpStatusCode.Ok);
        audioStream.pipe(res);        

    } catch (error : any) {
      logger.error(error.message);
      return res.status(HttpStatusCode.InternalServerError).send("Internal server error")
    }
}


export const playPreviousAudioController = async (req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'playPreviousAudioController';
    const logger = loggerFactory(fileName,methodName);
    try {
        const userId = req.user?.id;
        const bookId = req.params.bookId;

        const book = await Book.findOne({_id:bookId});
        let mp3FolderLink = '';
        const formatArray = book?.formats;
        if(!formatArray){
            return res.status(400).send("This book Do not have mp3 format");
        }
        for(const format of formatArray){
            if(format.formatType=='mp3'){
                mp3FolderLink = format.url;
                break;
            }
        }

        if(!mp3FolderLink){
            return res.status(400).send("This book Do not have mp3 format");
        }

        const files  = await getMp3FilesForBook(mp3FolderLink);
        
        const userProgress = await UserProgress.findOne({userId:userId,bookId:bookId});

        if(!userProgress){
            return res.status(HttpStatusCode.BadRequest).send("You have not started this book yet");
        }

        if(userProgress.topicIndex==0){
            return res.status(HttpStatusCode.BadRequest).send("Cannot play previous , since this is the first audio");
        }

        const fileNav = createFileNavigator(files,userProgress.topicIndex);
        const resp = fileNav.playPrevious();

        userProgress.topicIndex = userProgress.topicIndex - 1;
        await userProgress.save();
        
        const audioStream = await fetchAudioFromS3('inclusivestem.org-v2',resp);
        res.setHeader('Content-Type', 'audio/mpeg');
        res.status(HttpStatusCode.Ok);
        audioStream.pipe(res);        

    } catch (error : any) {
      logger.error(error.message);
      return res.status(HttpStatusCode.InternalServerError).send("Internal server error")
    }
}

export const saveResumeInfoController = async (req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'saveResumeInfoController';
    const logger = loggerFactory(fileName,methodName);
    try {
       const {skills , summary , workHistory , eduction} = req.body;
       const userId = req.user?.id;
       const userInfo = await UserInfo.findOne({userId:userId});
       if(!userInfo){
          const newUserInfo = new UserInfo({
            userId:userId,
            skills : skills,
            summary : summary,
            workHistory : workHistory,
            eduction : eduction
          });
          await newUserInfo.save();
          logger.info(`New UserInfo saved for Ivr user in db`);
       }else{
          userInfo.skills = skills;
          userInfo.summary = summary;
          userInfo.education = eduction;
          userInfo.workHistory = workHistory;
          await userInfo.save();
          logger.info(`Updated UserInfo for Ivr user in db`);
       }
       await generateSocCodeForUser(userId);
       logger.info("Soc code updated");
       res.status(200).send("User Info saved successfully");
    } catch (error : any) {
        logger.error(error.message);
        res.status(500).send("Internal Server error");
    }
}



export const getResumeInfo = async (req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'getResumeInfo';
    const logger = loggerFactory(fileName,methodName);
    try {
        const userId = req.user?.id;
        const userInfo = await UserInfo.findOne({userId:userId});
        if(!userInfo){
          return res.status(404).send("No resume information found for this user");
        }

        res.status(200).send(userInfo);
    } catch (error:any) {
        logger.error(error.message);
        res.status(500).send("Internal Server error");
    }
}


export const checkWhiteListedNumber = async (req:AuthenticatedRequest , res : Response)=>{
    const methodName = 'checkWhileListedNumber';
    const logger = loggerFactory(fileName,methodName);
    try {
        const {phoneNumber} = req.body;
        const isWhiteListed = await checkIfNumberIsWhiteListed(phoneNumber);
        if (isWhiteListed) {
            return res.status(200).json({ exists: true });
        } else {
            return res.status(200).json({ exists: false });
        }
    } catch (error : any) {

        logger.error(error.message);
        return res.status(500).json({ error: 'Internal server error' });
    }
}