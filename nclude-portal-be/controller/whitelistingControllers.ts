import { Request, Response } from "express";
import loggerFactory from "../middleware/winstonLogger";
import { emitUserIdEvents } from "../services/eventService";
import { SocketRequest } from "../server";
import { HttpStatusCode } from "axios";
import { checkIfEmailIsWhiteListed, checkIfNumberIsWhiteListed, getParsedInfoFromCsv, UpdateEmailsInDB, UpdatePhoneNumbersInDB } from "../services/utilsService";
import User from "../models/user";

const fileName = 'whitelistingControllers.ts';

//Testing controller
export const sendEventPhoneNumbersController = async (req:SocketRequest , res : Response)=>{
    const methodName = 'sendEventPhoneNumbersController';
    const logger = loggerFactory(fileName,methodName);
    const io = req.io;

    const phoneNumbers = [
        '9046109909',
        '8059992380',
        '9007486754'
    ];

    try {
        if(!io){
            return res.status(500).send({ error: 'An error occurred while emitting events' });
        }
        await emitUserIdEvents(io, phoneNumbers);
        res.status(200).send({ message: 'Events emitted successfully' });
    } catch (error : any) {
        logger.error(error.message);
        res.status(500).send({ error: 'An error occurred while emitting events' });
    }
}


export const sendEventForSingleNumberController = async (req : SocketRequest , res : Response)=>{
    const methodName = 'sendEventForSingleNumberController';
    const logger = loggerFactory(fileName,methodName);
    const io = req.io;
    try {
       const {phoneNumber}  = req.body;
       if(!phoneNumber){
        return res.status(HttpStatusCode.BadRequest).json({ 
            success:false,
            message: 'No phone number found' 
         });
       }

       if(phoneNumber.length!=10){
        return res.status(HttpStatusCode.BadRequest).json({ 
            success:false,
            message: 'Please provide phone number of length 10' 
         });
       }

       if(!io){
        return res.status(500).send({ error: 'An error occurred while emitting events' });
      }

       const phoneNumbers = [];
       phoneNumbers.push(phoneNumber);
       await UpdatePhoneNumbersInDB(phoneNumbers);
       const user = await User.findOne({phoneNumber:phoneNumber});
       if(user){
        io.emit('userIdEvent',user._id);
       }

       res.status(HttpStatusCode.Ok).send({message : "Whitelisted the number"});

    } catch (error : any) {
       logger.error(error.message);
       res.status(HttpStatusCode.InternalServerError).send({message : "Some error occured"});
    }
}


export const sendEventForMultipleNumbersController = async (req : SocketRequest , res : Response)=>{
    const methodName = 'sendEventForMultipleNumbersController';
    const logger = loggerFactory(fileName,methodName);
    const io = req.io;
    try {
        const csvFile = req.file;
        if (!csvFile) {
         return res.status(HttpStatusCode.BadRequest).json({ 
            success:false,
            message: 'No file uploaded' 
         });
        }
        if(!io){
            return res.status(500).send({ error: 'An error occurred while emitting events' });
        }
        const parsedData : any = await getParsedInfoFromCsv(csvFile);
        const phoneNumbers = [];
        for(const data of parsedData){
            const number = data.phoneNumbers;
            if(number.length==10){
                const isListed = await checkIfNumberIsWhiteListed(number);
                if(isListed==false)
                phoneNumbers.push(number);
            }
        }
        await UpdatePhoneNumbersInDB(phoneNumbers);
   
        const whitelistedUsers = [] //UserIds of whitelisted users
        for(const num of phoneNumbers){
            const user = await User.findOne({phoneNumber:num});
            if(user)
            {
                whitelistedUsers.push(user._id);
            }
        }

        for(const userId of whitelistedUsers){
            io.emit('userIdEvent',userId);
        }

        //saved Number in array
        res.status(HttpStatusCode.Ok).send({message : "Whitelisted the numbers"});
    } catch (error : any) {
       logger.error(error.message);
       res.status(HttpStatusCode.InternalServerError).send({message : "Some error occured"});
    }
}


export const sendEventForSingleEmailController = async (req : SocketRequest , res : Response)=>{
    const methodName = 'sendEventForSingleEmailController';
    const logger = loggerFactory(fileName,methodName);
    const io = req.io;
    try {
        const {email}  = req.body;
       if(!email){
        return res.status(HttpStatusCode.BadRequest).json({ 
            success:false,
            message: 'No email found' 
         });
       }

       if(!io){
        return res.status(500).send({ error: 'An error occurred while emitting events' });
      }

      const emails = [];
      emails.push(email);
      await UpdateEmailsInDB(emails);
      const user = await User.findOne({email:email});
      if(user){
        io.emit('userIdEvent',user._id);
       }

       res.status(HttpStatusCode.Ok).send({message : "Whitelisted the email"});

    } catch (error : any) {
       logger.error(error.message);
       res.status(HttpStatusCode.InternalServerError).send({message : "Some error occured"});
    }
}


export const sendEventForMultipleEmailsController = async (req : SocketRequest , res : Response)=>{
    const methodName = 'sendEventForMultipleEmailsController';
    const logger = loggerFactory(fileName,methodName);
    const io = req.io;
    try {
        const csvFile = req.file;
        if (!csvFile) {
         return res.status(HttpStatusCode.BadRequest).json({ 
            success:false,
            message: 'No file uploaded' 
         });
        }
        if(!io){
            return res.status(500).send({ error: 'An error occurred while emitting events' });
        }
        const parsedData : any = await getParsedInfoFromCsv(csvFile);
        logger.info(parsedData);
        const emails = [];
        for(const data of parsedData){
            const email = data.emails;
            
                const isListed = await checkIfEmailIsWhiteListed(email);
                if(isListed==false)
                    emails.push(email);
           
        }
        await UpdateEmailsInDB(emails);

        const whitelistedUsers = [] //UserIds of whitelisted users

        for(const email of emails){
            const user = await User.findOne({email:email});
            if(user)
            {
                whitelistedUsers.push(user._id);
            }
        }

        for(const userId of whitelistedUsers){
            io.emit('userIdEvent',userId);
        }

        //saved Number in array
        res.status(HttpStatusCode.Ok).send({message : "Whitelisted the emails"});
    } catch (error : any) {
       logger.error(error.message);
       res.status(HttpStatusCode.InternalServerError).send({message : "Some error occured"});
    }
}
