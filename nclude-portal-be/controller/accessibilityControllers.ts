import { Request, Response } from "express";
import loggerFactory from "../middleware/winstonLogger";
// import { FormData } from "node-fetch";
import axios from "axios";
// import FormData from "form-data";
import { uploadToS3Service } from "../services/awsService";
import { convertMediaService } from "../services/conversionService";
import { v4 as uuidv4 } from "uuid";
import UserDoc from "../models/userDocs";
import { retryAxios } from "../utils/helperMethods";
import { AuthenticatedRequest } from "./userControllers";
import UserMediaDoc from "../models/userMediaDocs";
import User from "../models/user";
import { sendEmailToUserForConversionCompletion } from "../services/notificationServices/emailNotificationService";
import AWS from "aws-sdk";

const fileName = "accessibilityControllers.ts";

interface MulterRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
}

export const convertMedia = async (req: MulterRequest, res: Response) => {
  const methodName = "convertMedia";
  const logger = loggerFactory(fileName, methodName);

  try {
    if (!req.file) {
      return res.status(500).send("File is not present");
    }
    logger.info(`req.body : ${JSON.stringify(req.body)}`);
    const userId = req.user?.id;
    const fileBuffer = req.file.buffer;
    const tag = req.body.tag;
    const { isWhatsApp, extraParams } = req.body;

    logger.info(`extra params : ${extraParams}`);

    logger.info(req.file.mimetype);
    const data = await convertMediaService(
      fileBuffer,
      req.file.mimetype,
      userId,
      tag,
      isWhatsApp,
      extraParams
    );

    res.status(200).send(data);
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).send(error.message);
  }
};

export const convertDocument = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "convertDocument";
  const logger = loggerFactory(fileName, methodName);
  const containerName = "istem-library-v2";
  const file_key = "documents";

  const file = req.file;
  const userId = req.user && req.user?.id;
  const { tag, output_format, isWhatsApp, extraParams } = req.body;

  if (!file) {
    const errorMessage = "No file uploaded";
    logger.error(errorMessage);
    return res.status(400).json({ message: errorMessage });
  }

  const callback_info = {
    callback_url:
      "https://nclude.istemai.com/v1/api/accessibility/user-docs-callback",
    callback_params: {
      url: "",
      userId,
      output_format,
      isWhatsApp: isWhatsApp ? isWhatsApp : false,
      hash: uuidv4().replace(/\-/g, ""),
    },
  };

  if (extraParams) {
    try {
      logger.info(extraParams);
      const resp = JSON.parse(extraParams);
      Object.assign(callback_info.callback_params, resp);
    } catch (error: any) {
      logger.error(`invalid extraParams json : ${error.message}`);
    }
  }

  logger.info(JSON.stringify(callback_info));
  try {
    const apiURL = "https://waapi.istemai.com/api/v1/ocr";
    file.originalname = file.originalname.split(" ").join("-").replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileURI = await uploadToS3Service(containerName, file_key, file);

    const fileLength = fileURI?.split("/").length || 0;
    const fileName = fileURI?.split("/")[fileLength - 1];

    console.log("file->", file_key + fileName?.split(".")[0] + "/" + fileName);

    console.log("fileurl->", fileURI);

    const data = {
      doc_type: "MATH",
      container: containerName,
      file_key: file_key + "/" + fileName?.split(".")[0] + "/" + fileName,
      ocr_version: "2023.06.01",
      output_format: output_format,
      hash: callback_info.callback_params.hash,
    };

    console.log("data->", data);

    const snsMessage = {
      pdf_url: fileURI,
      output_format: output_format,
      callback_info,
    };

    const sns = new AWS.SNS({ region: "ap-south-1" });
    const snsTopicArn = process.env.DOCUMENT_ACCESSIBILITY_SNS_TOPIC_ARN;

    logger.info("SNS Topic: ", snsTopicArn)

    var response = await sns.publish({
      Message: JSON.stringify(snsMessage),
      TopicArn: snsTopicArn,
    }).promise();

    logger.info("Document Accessibility SNS Response: ", response);

    const userDocument = await UserDoc.create({
      userId,
      fileName,
      tag,
      url: "",
      isDownloadable: false,
      uid: data.hash,
    });

    console.log("userDocument->", userDocument);

    res.status(201).json({ message: "SNS trigger sent successfully" });
  } catch (error: any) {
    logger.error(error.message);
    res.send(error);
  }
};

export const getDocument = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "getDocument";
  const logger = loggerFactory(fileName, methodName);
  const userId = req.user && req.user?.id;

  try {
    const documents = await UserDoc.find({ userId }).sort({ createdAt: -1 });
    res
      .status(200)
      .json({ message: "Documents fetched successfully", documents });
  } catch (error: any) {
    logger.error(error.response.data.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const userDocCallback = async (req: Request, res: Response) => {
  const methodName = "userDocCallback";
  const logger = loggerFactory(fileName, methodName);
  const { userId, url, hash } = req.body;
  let { isWhatsApp } = req.body;

  isWhatsApp = (isWhatsApp === 'true');

  logger.info(`isWhatsapp : ${isWhatsApp}`);
  // logger.info(`extraParams : ${extraParams}`);

  if (!url) {
    res.status(400).json({ message: "Please provide a URL" });
  }

  if (!userId) {
    res.status(400).json({ message: "Please provide user id" });
  }
  try {
    await retryAxios(url, 3, 1000);
    await UserDoc.findOneAndUpdate(
      { uid: hash },
      { userId, url, isDownloadable: true }
    );
    const user = await User.findOne({ _id: userId });


    if (isWhatsApp) {
      try {
        // const resp  = JSON.parse(extraParams);
        await axios.post('https://turn.istemai.com/whatsapp/receive_document', req.body);
      } catch (error: any) {
        logger.error(`${error.message}`);
      }
    }

    if (user?.email) {
      await sendEmailToUserForConversionCompletion(user.email, url);
      logger.info(`email send to ${user.email}`);
    }
    res.status(200).json({ message: "success" });
  } catch (error: any) {
    logger.error(error.response.data);
    const messageMatch = error.response.data.match(/<Message>(.*?)<\/Message>/);
    if (messageMatch && messageMatch[1] === "Access Denied") {
      res.status(403).json({ message: "Access Denied" });
      return;
    }
    res.status(500).json({ message: "Internal server error" });
  }
};

export const userMediaDocsCallback = async (req: Request, res: Response) => {
  const methodName = "userMediaDocsCallback";
  const logger = loggerFactory(fileName, methodName);

  const { userId, url, hash } = req.body;
  let { isWhatsApp } = req.body;
  logger.info(isWhatsApp);
  logger.info(typeof isWhatsApp);
  isWhatsApp = (isWhatsApp == "true");

  logger.info(`req body : ${JSON.stringify(req.body)}`);
  logger.info(`isWhatsapp: ${isWhatsApp}`)

  if (!url) {
    res.status(400).json({ message: "Please provide a URL" });
  }

  if (!userId) {
    res.status(400).json({ message: "Please provide user id" });
  }
  try {
    await retryAxios(url, 3, 1000);
    await UserMediaDoc.findOneAndUpdate(
      { uid: hash },
      { userId, url, isDownloadable: true }
    );

    if (isWhatsApp) {
      try {
        const responseFromWhatsappCallback = await axios.post("https://waapi.istemai.com/api/v1/receive_av", req.body);
        logger.info(`responseFromWhatsappCallback : ${responseFromWhatsappCallback.data}`);
      } catch (error: any) {
        logger.error(`error in calling callback for whatsapp : ${error.message}`)
      }
    }
    const user = await User.findOne({ _id: userId });
    if (user?.email) {
      await sendEmailToUserForConversionCompletion(user.email, url);
      logger.info(`email send to ${user.email}`);
    }
    res.status(200).json({ message: "success" });
  } catch (error: any) {
    logger.error(error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getMediaDocs = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "getMediaDocs";
  const logger = loggerFactory(fileName, methodName);

  try {
    const userId = req.user?.id;
    const documents = await UserMediaDoc.find({ userId: userId }).sort({ createdAt: -1 });
    res
      .status(200)
      .json({ message: "Media Documents fetched successfully", documents });
  } catch (error: any) {
    logger.error(error.response.data.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
