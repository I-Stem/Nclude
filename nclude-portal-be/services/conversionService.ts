import axios from "axios";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
import loggerFactory from "../middleware/winstonLogger";
import { uploadToS3Service } from "./awsService";
import { getFileExtension } from "../utils/helperMethods";
import UserMediaDoc from "../models/userMediaDocs";
dotenv.config();

const fileName = "conversionService.ts";

const { CONVERSION_API_ENDPOINT } = process.env;

export const convertFileFormat = async (
  fileKey: string,
  outputFormat: string
) => {
  const methodName = "convertFileFormat";
  const logger = loggerFactory(fileName, methodName);

  try {
    const url = CONVERSION_API_ENDPOINT;

    if (url === undefined) {
      throw new Error("enpoint for conversion is not valid");
    }
    const response = await axios.post(url, {
      container: "istem-library",
      file_key: fileKey,
      output_format: outputFormat,
    });

    logger.info(response.data);
    return response.data;
  } catch (error: any) {
    logger.error(error.message);
  }
};

export const convertMediaService = async (
  fileBuffer: Buffer,
  mimeType: string,
  userId: string,
  tag: string,
  isWhatsApp: boolean,
  extraParams: string
) => {
  const methodName = "convertMediaService";
  const logger = loggerFactory(fileName, methodName);
  const containerName = "istem-library-v2";
  const file_key = "media";
  const hash = uuidv4().replace(/\-/g, "");
  try {
    const avConversionApiKey = process.env.AV_CONVERSION_API_KEY;
    const avConversionApiUrl = process.env.AV_CONVERSION_API_URL;
    const val = Math.random().toString(36).substring(2, 15);

    const fileName = `file-${val}.${getFileExtension(mimeType)}`;
    const s3Url = await uploadToS3Service(containerName, file_key, {
      buffer: fileBuffer,
      originalname: fileName,
    });

    const altFileName = `file-${val}/file-${val}.${getFileExtension(mimeType)}`;

    logger.info(`s3Url : ${s3Url}`);
    const callback_info = {
      callback_url: `${process.env.API_BASE_URL}/v1/api/accessibility/user-mediaDocs-callback`,
      callback_params: {
        url: "",
        userId,
        hash,
        isWhatsApp: isWhatsApp ? isWhatsApp : false,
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

    logger.info(`callback_info : ${JSON.stringify(callback_info)}`);
    const formData = new FormData();
    formData.append("container", containerName);
    formData.append("file_key", `${file_key}/${altFileName}`);
    formData.append("callback_info", JSON.stringify(callback_info));
    const response = await axios.post(avConversionApiUrl, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${avConversionApiKey}`,
      },
    });

    const userMediaDocs = await UserMediaDoc.create({
      userId,
      fileName,
      tag: tag,
      url: "",
      isDownloadable: false,
      uid: hash,
    });

    logger.info(userMediaDocs);
    logger.info(response.data);
    return response.data;
  } catch (error: any) {
    logger.error(error);
    throw error;
  }
};
