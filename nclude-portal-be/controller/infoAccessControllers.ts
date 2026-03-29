import { Request, Response } from "express";
import loggerFactory from "../middleware/winstonLogger";
import {
  getResponseFromJobCoach,
  infoChatbotService,
  linkedInParsedData,
  parseResume,
} from "../services/infoAccessService";
import User, { IUser } from "../models/user";
import UserInfo from "../models/userInfo";
import { extractUsername, getFileExtension } from "../utils/helperMethods";
import { HttpStatusCode } from "axios";
import { InfoChatSession, JobChatSession } from "../models/chat";
import mongoose from "mongoose";
import { generateSocCodeForUser } from "../utils/jobUtils";
import { uploadToS3Service } from "../services/awsService";

const fileName = "infoAccessControllers.ts";

export interface User {
  id: string;
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

const { PRIVILAGE_KEY } = process.env;

export const parseResumeController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "parseResumeController";
  const logger = loggerFactory(fileName, methodName);
  const containerName = "istem-library-v2";
  const file_key = "documents";

  try {
    if (!req.file) {
      return res.status(400).send("No file uploaded.");
    }

    const resumeBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;
    const name = req.file.originalname;

    if (getFileExtension(mimeType) !== "pdf") {
      return res.status(400).send("Please Provide resume in PDF Format");
    }

    req.file.originalname = req.file.originalname
      .split(" ")
      .join("-")
      .replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileURI = await uploadToS3Service(containerName, file_key, req.file);

    const resumeData = await parseResume(fileURI!);
    logger.info(JSON.stringify(resumeData));
    const userId = req.user?.id;
    if (!userId) {
      return res.status(500).send("Invalid userId");
    }
    const userInfo = await UserInfo.findOne({ userId: userId });
    const user = await User.findById(userId); // Fetch the User document
    if (!user) {
      return res.status(404).send("User not found.");
    }

    // Update the User's resume field with the file URL
    user.resume = fileURI;
    await user.save();

    const workHistory = [];
    for (const work of resumeData["work_experience"]) {
      let eachWork: any = {};

      eachWork.employer = work.company;
      eachWork.jobTitle = work.job_title;
      eachWork.startDate = work.start_date;
      eachWork.endDate = work.end_date;
      eachWork.resp = work.responsibilities;

      workHistory.push(eachWork);
    }

    const education = [];
    for (const edu of resumeData["education"]) {
      let eachEdu: any = {};

      eachEdu.startYear = edu.start_year;
      eachEdu.endYear = edu.end_year;
      eachEdu.level = edu.level;
      eachEdu.major = edu.major;
      eachEdu.schoolName = edu.school_name;
      eachEdu.status = edu.status;

      education.push(eachEdu);
    }

    let finalUserInfo = null;
    if (!userInfo) {
      // create a new document for this user containing resume info
      const newUserInfo = new UserInfo({
        userId: userId,
        skills: resumeData.skills,
        workHistory: workHistory,
        education: education,
        summary: resumeData.summary,
      });

      finalUserInfo = await newUserInfo.save();
      logger.info(`new UserInfo collection created for userID : ${userId}`);
    } else {
      // update the old document
      userInfo.skills = resumeData.skills;
      userInfo.workHistory = workHistory;
      userInfo.education = education;
      userInfo.summary = resumeData.summary;

      finalUserInfo = await userInfo.save();
    }

    await generateSocCodeForUser(userId);

    res.status(200).send(finalUserInfo);
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const jobCoachController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "jobCoachController";
  const logger = loggerFactory(fileName, methodName);

  try {
    const userId = req.user?.id;
    if (!userId) {
      throw new Error("No User Found");
    }
    const message = req.body.message;
    const messageFrom = req.body.messageFrom;
    const callbackUrl = req.body.callbackUrl;
    const sessionId = req.body.sessionId;

    // await addMessageToSession(
    //   userId,
    //   message,
    //   true,
    //   `${userId}_jobCoach`,
    //   "job"
    // );

    const resp = await getResponseFromJobCoach(userId, message,messageFrom,callbackUrl);
    //await addMessageToSession(userId, resp, false, `${userId}_jobCoach`, "job");
    res.status(200).send(resp);
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const askInfoBotController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "askInfoBotController";
  const logger = loggerFactory(fileName, methodName);

  try {
    const userId = req.user?.id;
    const message = req.body.message;
    const messageFrom = req.body.messageFrom;
    const callbackUrl = req.body.callbackUrl;
    const restart = req.body.restart ? req.body.restart : false;
    const sessionId = req.body.sessionId;

    if (!userId) {
      throw new Error("No User Found");
    }

    // await addMessageToSession(
    //   userId,
    //   message,
    //   true,
    //   `${userId}_informationChatbot_0`,
    //   "info"
    // );

    const resp = await infoChatbotService(userId, message, restart,messageFrom,callbackUrl);
    // await addMessageToSession(
    //   userId,
    //   resp,
    //   false,
    //   `${userId}_informationChatbot_0`,
    //   "info"
    // );
    res.status(200).send(resp);
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const processJobCoachMessage = async (userId : string, message: string, messageFrom: string,callbackUrl: string) => {
  const methodName = "processJobCoachMessage";
  const logger = loggerFactory(fileName, methodName);

  try {
    if (!userId) {
      throw new Error("No User Found");
    }

    const resp = await getResponseFromJobCoach(userId, message,messageFrom,callbackUrl);
    return {
      status:200,
      response: resp
    };
  } catch (error: any) {
    logger.error(error.message);
    return {
      status: 500,
      response: error.message
    };
  }
};

export const processInfoBotMessage = async (
  userId : string, message: string, messageFrom: string,
  callbackUrl: string, restart: boolean
) => {
  const methodName = "processInfoBotMessage";
  const logger = loggerFactory(fileName, methodName);

  try {
    if (!userId) {
      throw new Error("No User Found");
    }

    const resp = await infoChatbotService(userId, message, restart,messageFrom,callbackUrl);
    return {
      status:200,
      response: resp
    };
  } catch (error: any) {
    logger.error(error.message);
    return {
      status: 500,
      response: error.message
    };
  }
};

export const fetchInfoChats = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "fetchInfoChat";
  const logger = loggerFactory(fileName, methodName);

  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new Error("No User Found");
    }

    const resp: any = await getMessagesFromSession(userId, "info");
    if (!resp.length) {
      await createNewChatSession(userId, "info");
      const response = await getMessagesFromSession(userId, "info");
      res.status(200).send(response);
    } else {
      res.status(200).send(resp);
    }
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const fetchJobChats = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "fetchJobChat";
  const logger = loggerFactory(fileName, methodName);

  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new Error("No User Found");
    }

    const resp: any = await getMessagesFromSession(userId, "job");
    if (!resp.length) {
      await createNewChatSession(userId, "job");
      const response = await getMessagesFromSession(userId, "job");
      res.status(200).send(response);
    } else {
      res.status(200).send(resp);
    }
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const fetchJobChatsPrivilageController = async (
  req: Request,
  res: Response
) => {
  const methodName = "fetchJobChatsPrivilageController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { sessionId, key } = req.body;
    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }

    const chat = await JobChatSession.findOne({ sessionId: sessionId });
    res.status(HttpStatusCode.Ok).send(chat);
  } catch (error: any) {
    logger.error(error.message);
    res
      .status(HttpStatusCode.InternalServerError)
      .send(`Internal Server Error : ${error.message}`);
  }
};

export const fetchInformationChatsPrivilageController = async (
  req: Request,
  res: Response
) => {
  const methodName = "fetchInformationChatsPrivilageController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { key, sessionId } = req.body;
    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }

    const chat = await InfoChatSession.findOne({ sessionId: sessionId });
    res.status(HttpStatusCode.Ok).send(chat);
  } catch (error: any) {
    logger.error(error.message);
  }
};


export const storeJobChatsPrivilageController = async (
  req: Request,
  res: Response
) => {
  const methodName = "storeJobChatsPrivilageController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { sessionId, key, messages , userId, threadId} = req.body;

    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }

    let session = await JobChatSession.findOne({
      userId: userId,
      sessionId: sessionId,
    }).sort({ updatedAt: -1 });

    if (!session) {
      session = new JobChatSession({ userId, sessionId, threadId });
    }

    const updatedMessages :any = [];

    //limit to last 20 messages
    let messagesToStore = messages;
    if(messagesToStore.length > 20){
      messagesToStore = messagesToStore.slice(-20);
    }
    messagesToStore.forEach((message: any) => {
      updatedMessages.push({text: message['content'], fromUser: message['role'] == "user"})
    });

    session.threadId = threadId;
    session.messages = updatedMessages;

    let currDate: Date = new Date(Date.now());
    session.updatedAt = currDate;
    await session.save();

    res.status(HttpStatusCode.Ok).send(session);
  } catch (error: any) {
    logger.error(error.message);
    res
      .status(HttpStatusCode.InternalServerError)
      .send(`Internal Server Error : ${error.message}`);
  }
};

export const storeInformationChatsPrivilageController = async (
  req: Request,
  res: Response
) => {
  const methodName = "storeInformationChatsPrivilageController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { sessionId, key, messages , userId, threadId} = req.body;
    const privilageKey = PRIVILAGE_KEY;
    if (key != privilageKey) {
      return res.status(HttpStatusCode.Forbidden).send("Invalid Key");
    }

    let session = await InfoChatSession.findOne({
      userId: userId,
      sessionId: sessionId,
    }).sort({ updatedAt: -1 });

    if (!session) {
      session = new InfoChatSession({ userId, sessionId, threadId });
    }

    const updatedMessages :any = [];

    //limit to last 20 messages
    let messagesToStore = messages;
    if(messagesToStore.length > 20){
      messagesToStore = messagesToStore.slice(-20);
    }
    messagesToStore.forEach((message: any) => {
      updatedMessages.push({text: message['content'], fromUser: message['role'] == "user"})
    });
    
    session.threadId = threadId;
    session.messages = updatedMessages;

    let currDate: Date = new Date(Date.now());
    session.updatedAt = currDate;
    await session.save();

    res.status(HttpStatusCode.Ok).send(session);
  } catch (error: any) {
    logger.error(error.message);
    res
      .status(HttpStatusCode.InternalServerError)
      .send(`Internal Server Error : ${error.message}`);
  }
};


const createNewChatSession = async (userId: any, chat: any) => {
  if (chat === "info") {
    const newSession = new InfoChatSession({
      userId,
      sessionId: new mongoose.Types.ObjectId().toString(), // Generate a unique session ID
    });
    try {
      await newSession.save();
    } catch (error) {
      console.error("Error creating new session:", error);
    }
  } else if (chat === "job") {
    const newSession = new JobChatSession({
      userId,
      sessionId: new mongoose.Types.ObjectId().toString(), // Generate a unique session ID
    });
    try {
      await newSession.save();
    } catch (error) {
      console.error("Error creating new session:", error);
    }
  }
};

/*
const addMessageToSession = async (
  userId: any,
  text: any,
  fromUser: any,
  sessionId: any,
  chat: any
) => {
  const message = { text, fromUser };
  try {
    if (chat === "info") {
      let session = await InfoChatSession.findOne({
        userId: userId,
        sessionId: sessionId,
      }).sort({ updatedAt: -1 });
      if (!session) {
        session = new InfoChatSession({ userId, sessionId });
      }

      session.messages.push({ text, fromUser });
      //limit to last 20 messages
      if(session.messages.length > 20){
        const messagesObj = session.messages.toObject();
        session.messages = messagesObj.slice(-20);
      }
      let currDate: Date = new Date(Date.now());
      session.updatedAt = currDate;
      await session.save();
    } else if (chat === "job") {
      let session = await JobChatSession.findOne({
        userId: userId,
        sessionId: sessionId,
      }).sort({ updatedAt: -1 });
      if (!session) {
        session = new JobChatSession({ userId, sessionId });
      }
      session.messages.push({ text, fromUser });
      //limit to last 20 messages
      if(session.messages.length > 20){
        const messagesObj = session.messages.toObject();
        session.messages = messagesObj.slice(-20);
      }
      let currDate: Date = new Date(Date.now());
      session.updatedAt = currDate;
      await session.save();
    }
  } catch (error) {
    console.error("Error adding message to session:", error);
  }
};
*/

const getMessagesFromSession = async (userId: any, chat: any) => {
  try {
    if (chat === "info") {
      const sessions = await InfoChatSession.find({
        sessionId: `${userId}_informationChatbot_0`,
      })
        .sort({ createdAt: -1 })
        .limit(5);
      if (!sessions.length) {
        console.log("No sessions are found");
        return sessions;
        // return res.status(404).send('No sessions found for this user');
      }
      return sessions;
    } else if (chat === "job") {
      const sessions = await JobChatSession.find({
        sessionId: `${userId}_jobCoach`,
      })
        .sort({ createdAt: -1 })
        .limit(5);
      if (!sessions.length) {
        console.log("No sessions are found");
        return sessions;
        // return res.status(404).send('No sessions found for this user');
      }
      return sessions;
    }
  } catch (error) {
    console.error("Failed to fetch sessions:", error);
    return error;
  }
};

export const parseLinkedInController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "parseLinkedInController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const userId = req.user?.id;
    logger.info(JSON.stringify(req.body));
    const linkedInUrl = req.body.linkedInUrl;
    logger.info(linkedInUrl);
    const userName = extractUsername(linkedInUrl);
    if (!userName) {
      return res.status(HttpStatusCode.BadRequest).send("Invalid LinkedIn Url");
    }
    logger.info(`Linkedin Username : ${userName}`);

    const profileData = await linkedInParsedData(userName);
    const userInfo = await UserInfo.findOne({ userId: userId });

    const education = [];
    const workHistory = [];
    const skills = [];

    for (const work of profileData.experience) {
      let eachWork: any = {};

      eachWork.employer = work.companyName;
      eachWork.jobTitle = work.title;
      eachWork.startDate = work.timePeriod.startDate
        ? `01-${work.timePeriod.startDate.month}-${work.timePeriod.startDate.year}`
        : "";
      eachWork.endDate = work.timePeriod.endDate
        ? `01-${work.timePeriod.endDate.month}-${work.timePeriod.endDate.year}`
        : "";
      eachWork.resp = work.description ? work.description.split("\n") : [];

      workHistory.push(eachWork);
    }

    for (const edu of profileData.education) {
      let eachEdu: any = {};

      eachEdu.startYear = edu.timePeriod.startDate.year
        ? edu.timePeriod.startDate.year
        : "";
      eachEdu.endYear = edu.timePeriod.endDate.year
        ? edu.timePeriod.endDate.year
        : "";
      eachEdu.schoolName = edu.schoolName ? edu.schoolName : "";
      eachEdu.level = edu.degreeName ? edu.degreeName : "";
      eachEdu.major = edu.fieldOfStudy ? edu.fieldOfStudy : "";

      education.push(eachEdu);
    }

    for (const skill of profileData.skills) {
      skills.push(skill.name);
    }

    let finalUserInfo = null;
    if (!userInfo) {
      const newUserInfo = new UserInfo({
        userId: userId,
        skills: skills,
        workHistory: workHistory,
        education: education,
        summary: profileData.summary,
      });

      finalUserInfo = await newUserInfo.save();
      logger.info(`new UserInfo collection created for userID : ${userId}`);
    } else {
      userInfo.skills = skills;
      userInfo.workHistory = workHistory;
      userInfo.education = education;
      userInfo.summary = profileData.summary;
      finalUserInfo = await userInfo.save();
    }
    res.status(200).send(finalUserInfo);
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send("Internal Server error");
  }
};
