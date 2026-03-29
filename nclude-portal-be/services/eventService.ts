import { Server } from "socket.io";
import loggerFactory from "../middleware/winstonLogger";
import User from "../models/user";

const fileName = 'eventService.ts';

export const socketMap = new Map();

export const emitUserIdEvents = async (io: Server,phoneNumbers : string[])=>{
    const methodName = 'emitUserIdEvents';
    const logger = loggerFactory(fileName,methodName);
    try {
        for(const phoneNumber of phoneNumbers){
            logger.info(`emmiting for ${phoneNumber}`);
            const validNumber = phoneNumber.slice(-10);
            const user = await User.findOne({phoneNumber:validNumber});
            if (user) {
                logger.info(`Found user with ID: ${user._id}`);
                io.emit('userIdEvent', user._id);
              } else {
                logger.warn(`No user found for phone number: ${phoneNumber}`);
              }

        }
    } catch (error : any) {
      logger.error(error.message);
      throw error;
    }
}