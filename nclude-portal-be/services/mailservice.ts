import nodemailer from 'nodemailer'
import dotenv from 'dotenv';
import loggerFactory from '../middleware/winstonLogger';


dotenv.config();

const fileName = 'mailservice.ts';

export async function sendMail
               (recipientEmail : string, 
                subject : string, 
                text : string, 
                html : string) {
  const transporter = nodemailer.createTransport({
    host: process.env.COMMUNICATION_HOST,
    port: parseInt(process.env.COMMUNICATION_PORT!),
    secure: false, // Use `true` for port 465, `false` for all other ports
    auth: {
      user: process.env.COMMUNICATION_EMAIL_ID,
      pass: process.env.COMMUNICATION_EMAIL_PASSWORD,
    },
  });

  const methodName = 'sendMail';
  const logger = loggerFactory(fileName,methodName);

  try {
    const info = await transporter.sendMail({
      from: '"Nclude" <info@inclusivestem.org>',
      to: recipientEmail,
      subject: subject,
      text: text,
      html: html,
    });
    logger.info(`email sent to : ${recipientEmail}`);
    logger.info(`email message id : ${info.messageId}`);
    return info;
  } catch (error : any) {
    logger.error(error.message);
    throw error;
  }
}
   
