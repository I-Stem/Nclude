import axios from "axios";
import { error } from "console";
import { sms, textLocalUri } from "./../constant/constant";
import User from "../models/user";
import { sendMail } from "./mailservice";

const { ACCESS_TOKEN, SUBSCRIPTION_VERSION, TEXTLOCAL_API_KEY } = process.env;

const access_token = ACCESS_TOKEN;
const subscription_version = SUBSCRIPTION_VERSION;
const phone_number_id = "230656780136176";

// Store generated OTPs
const otpMap: Map<string, string> = new Map();

export const sendOtp = async (phoneNumber: string) => {
  try {
    const otp = generateOTP();

    otpMap.set(phoneNumber, otp);
    setTimeout(() => {
      otpMap.delete(phoneNumber);
    }, 300000);

    const text = `Your One Time Password (OTP) for I-Stem Portal is ${otp}`;

    const recipientNumbers = [phoneNumber];

    let url = textLocalUri;

    const apiKey = TEXTLOCAL_API_KEY;

    // Message details
    const numbers = recipientNumbers;
    const sender = sms.sender;
    const message = text;
    const numberString = numbers.join(",");

    const data = `apikey=${apiKey}&sender=${sender}&numbers=${numberString}&message=${message}`;

    const completeUrl = url + data;
    const response = await axios.post(completeUrl);
    const result = response.data;
    return result;
  } catch (error: any) {
    console.log(`error occured at sendOtp : ${error.message}`);
    throw new Error(error.message);
  }
};

export const validateOtp = async (phoneNumber: string, otp: string) => {
  try {
    //to check if number is 10 digit or with +91
    let phoneNumber2: String;
    if (phoneNumber.length == 10) {
      phoneNumber2 = "+91" + phoneNumber;
    } else {
      phoneNumber2 = phoneNumber.substring(3);
    }
    const storedOtp = otpMap.get(phoneNumber);
    if (!phoneNumber || !otp) {
      return false;
    }
    if (storedOtp === otp) {
      return true;
    }
  } catch (error: any) {
    console.log(`error in validateOtp : ${error.message}`);
    throw error;
  }
};

export const validateOtpEmail = async (email: string, otp: string) => {
  try {
    const storedOtp = otpMap.get(email);
    if (!email || !otp) {
      return false;
    }
    if (storedOtp === otp) {
      return true;
    }
  } catch (error: any) {
    console.log(`error in validateOtp : ${error.message}`);
    throw error;
  }
};

export const sendOtpEmail = async (email: string) => {
  try {
    const otp = generateOTP();
    otpMap.set(email, otp);
    setTimeout(() => {
      otpMap.delete(email);
    }, 300000);

    const subject = `OTP for Email Verification`;

    const text = `Your One Time Password (OTP) for Nclude Portal is ${otp}`;

    const html = `<p>Your One Time Password (OTP) for Nclude Portal is ${otp}</p>`;

    await sendMail(email, subject, text, html);
  } catch (error: any) {
    console.log(`error occured at sendOtpEmail : ${error.message}`);
    throw new Error(error.message);
  }
};

const generateOTP = () => {
  let digits = "0123456789";

  let otpLength = 4;

  let otp = "";

  for (let i = 1; i <= otpLength; i++) {
    let index = Math.floor(Math.random() * digits.length);

    otp = otp + digits[index];
  }

  return otp;
};
