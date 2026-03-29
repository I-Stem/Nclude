import AWS from "aws-sdk";
import dotenv from "dotenv";
import { SendEmailRequest } from "aws-sdk/clients/ses";
import {
  S3Client,
  HeadObjectCommand,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import JSZip from "jszip";
import { Readable, PassThrough } from "stream";
const {
  SecretsManagerClient,
  GetSecretValueCommand,
} = require("@aws-sdk/client-secrets-manager");

const { AWS_SECRET_ACCESS_KEY, AWS_ACCESS_KEY_ID, CDS_QUEUE_URL } = process.env;

const frontend_secret_name = "Istem-library";

const client = new SecretsManagerClient({
  region: "us-west-2",
});

export async function getFrontendSecret() {
  // If the secret is already cached, return it
  if (cachedFrontendSecret) {
    console.log("Returning cached secret");
    return cachedFrontendSecret;
  }

  try {
    const response = await client.send(
      new GetSecretValueCommand({
        SecretId: frontend_secret_name,
        VersionStage: "AWSCURRENT", // VersionStage defaults to AWSCURRENT if unspecified
      })
    );

    // const secret = response.SecretString;
    const secret = JSON.parse(response.SecretString); // Parse the JSON string
    // console.log("Secret:", secret);
    setGlobalFrontendSecret(secret); // Assign the fetched secret
    return secret;
  } catch (error) {
    // For a list of exceptions thrown, see
    // https://docs.aws.amazon.com/secretsmanager/latest/apireference/API_GetSecretValue.html
    console.error("Error retrieving secret:", error);
    throw error;
  }
}

import loggerFactory from "../middleware/winstonLogger";
import {
  cachedFrontendSecret,
  cachedSecret,
  setGlobalFrontendSecret,
  setGlobalSecret,
} from "../constant/constant";

const fileName = "awsService.ts";
dotenv.config();

async function createS3Client() {
  const s3Client = new S3Client({
    region: "us-west-2",
    credentials: {
      accessKeyId: AWS_ACCESS_KEY_ID!,
      secretAccessKey: AWS_SECRET_ACCESS_KEY!,
    },
  });
  return s3Client;
}

async function createSQSClient() {
  const sqsClient = new SQSClient({
    region: "us-west-2",
    credentials: {
      accessKeyId: AWS_ACCESS_KEY_ID!,
      secretAccessKey: AWS_SECRET_ACCESS_KEY!,
    },
  });
  return sqsClient;
}

//v2 configurations
const s3 = new AWS.S3();

async function update() {
  AWS.config.update({
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
    region: "us-west-2",
  });
}
update().catch((err) => console.error(err));

//v2 version of aws-sdk , update it to v3 ASAP
export const uploadToS3Service = async (
  bucketName: string,
  folderName: string,
  file: Express.Multer.File | { buffer: Buffer; originalname: string }
) => {
  console.log("inside uploadToS3Service");
  try {
    const params = {
      Bucket: bucketName,
      Key: `${folderName}/${file.originalname.split(".")[0]}/${
        file.originalname
      }`,
      Body: file.buffer,
      ACL: "public-read",
    };

    // // Upload the image to
    const data = await s3.upload(params).promise();
    console.log("certificate uploaded successfully:", data.Location);
    return data.Location;
  } catch (error: any) {
    console.log("error in uploadToS3Service : ", error.message);
  }
};

export const sendEmailFromSes = async (
  receiverEmail: string,
  subject: string,
  body: string
) => {
  try {
    console.log("inside sendEmailFromSes");

    const senderEmail = "Kartikey From Istem <kartikey@inclusivestem.org>";

    const AWS_REGION = "us-west-2";

    // The character encoding for the email.
    const CHARSET = "UTF-8";

    // Create a new SES object and specify the region.
    const client = new AWS.SES({ region: AWS_REGION });

    const params: SendEmailRequest = {
      Destination: {
        ToAddresses: [receiverEmail],
      },
      Message: {
        Body: {
          Html: {
            Charset: "UTF-8",
            Data: body,
          },
        },
        Subject: {
          Charset: "UTF-8",
          Data: subject,
        },
      },
      Source: senderEmail,
    };

    client.sendEmail(params, (err, data) => {
      if (err) {
        console.error("Error sending email:", err);
      } else {
        console.log(receiverEmail);
        console.log("Email sent! Message ID:", data.MessageId);
      }
    });
  } catch (error: any) {
    console.log("error in sendEmailFromSes : ", error.message);
  }
};

export const checkIfS3ObjectExists = async (
  bucketName: string,
  key: string
) => {
  const s3Client = await createS3Client();
  const params = {
    Bucket: bucketName,
    Key: key,
  };

  try {
    await s3Client.send(new HeadObjectCommand(params));
    return true; // Object exists
  } catch (error: any) {
    console.log(error.message);
    if (error.name === "NotFound") {
      return false; // Object does not exist
    }
    throw error; // Some other error occurred
  }
};

export const listObjectsInS3Folder = async (
  bucketName: string,
  folderName: string
) => {
  const s3Client = await createS3Client();
  const methodName = "listObjectsInS3Folder";
  const logger = loggerFactory(fileName, methodName);
  try {
    const params = {
      Bucket: bucketName,
      Prefix: folderName,
    };

    const command = new ListObjectsV2Command(params);
    const response = await s3Client.send(command);

    // Filter out any undefined values
    const keys = response.Contents
      ? response.Contents.map((item) => item.Key).filter(
          (key): key is string => !!key
        )
      : [];
    return keys;
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};

export const fetchAudioFromS3 = async (
  bucketName: string,
  key: string
): Promise<Readable> => {
  const s3Client = await createS3Client();
  const methodName = "fetchAudioFromS3";
  const logger = loggerFactory(fileName, methodName);

  const params = {
    Bucket: bucketName,
    Key: key,
  };

  const command = new GetObjectCommand(params);
  try {
    const response = await s3Client.send(command);
    if (!response.Body || !(response.Body instanceof Readable)) {
      throw new Error("Invalid response body");
    }
    return response.Body;
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};

export const parseS3Url = (url: string) => {
  const urlObj = new URL(url);
  const santaizedUrl = decodeURIComponent(urlObj.pathname.substring(1)); // Remove the leading '/'

  const parts = santaizedUrl.split("/", 2);
  const bucketName = parts[0];
  const folderPath = santaizedUrl.substring(bucketName.length + 1);
  return { bucketName, folderPath };
};

export const sendMessageToSQS = async (messageBody: string) => {
  const sqsClient = await createSQSClient();
  const queueUrl = CDS_QUEUE_URL;
  const methodName = "sendMessageToSQS";
  const logger = loggerFactory(fileName, methodName);
  const params = {
    QueueUrl: queueUrl,
    MessageBody: messageBody,
  };

  try {
    const command = new SendMessageCommand(params);
    const response = await sqsClient.send(command);
    logger.info(`Message sent to SQS: ${response.MessageId}`);
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};
