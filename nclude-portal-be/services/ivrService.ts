import { error } from "console";
import loggerFactory from "../middleware/winstonLogger";
import { fetchAudioFromS3, listObjectsInS3Folder, parseS3Url } from "./awsService";

const fileName = 'ivrService.ts';

export const getMp3FilesForBook = async (s3Url : string)=>{
    
    const methodName = 'getMp3FilesForBook';
    const logger = loggerFactory(fileName,methodName);
    try {
       const {bucketName,folderPath} = parseS3Url(s3Url);
       logger.info(`bucket : ${bucketName}`);
       logger.info(`folder : ${folderPath}`);

       const mp3Lists : string[] = await listObjectsInS3Folder(bucketName,folderPath); 
       if(!mp3Lists)
        {
            throw new Error("Unable to get the mp3 files for this url");
        }
       
       return mp3Lists;
    } catch (error:any) {
       logger.error(error.message);
       throw error;
    }
}


export const getAudio = async (s3Url : string)=>{
    const methodName = 'getMp3FilesForBook';
    const logger = loggerFactory(fileName,methodName);
    
    try {
        
    } catch (error : any) {
        logger.error(error.message);
        throw error;
    }
}