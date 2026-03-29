import { Request, Response } from "express";
import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import {
  UpdatePhoneNumbersInDB,
  getParsedInfoFromCsv,
  sendApprovalOrRejectionMail,
  validateAndNormalizeIndianPhoneNumbers,
} from "../services/utilsService";

import WhitelistedNumber from "../models/whitelistedNumber";

const { JWT_SECRET } = process.env;

export const uploadFileWithUsersInfo = async (req: Request, res: Response) => {
  try {
    if (req.file && req.file.mimetype === "text/csv") {
      const file = req.file;
      const info: any = await getParsedInfoFromCsv(file);
      const phoneNumbers = info.map(
        (item: { PhoneNumber: any }) => item.PhoneNumber
      );

      const validatedPhoneNumbers =
        validateAndNormalizeIndianPhoneNumbers(phoneNumbers);

      const unqiueNumbers = validatedPhoneNumbers.filter(
        (item, index) => validatedPhoneNumbers.indexOf(item) === index
      );
      await UpdatePhoneNumbersInDB(unqiueNumbers);

      res.status(200).send({
        success: true,
        message: "Phone Numbers Whitelisted!",
      });
    } else {
      return res.status(400).send({
        success: false,
        message: "Invalid file format",
      });
    }
  } catch (error) {}
};

export const approveOrRejectUserRequest = async (
  req: Request,
  res: Response
) => {
  try {
    if (!JWT_SECRET) throw new Error("JWT_SECRET environment variable is not set");
    const secret = JWT_SECRET;
    const { token } = req.query;

    if (typeof token === "string") {
      const decoded = jwt.verify(token, secret);
      const { phoneNumber, email, action } = decoded as {
        phoneNumber: string;
        email: string;
        action: string;
      };

      // Perform approval or denial based on the action
      if (action === "approve") {
        const validNumbers = await validateAndNormalizeIndianPhoneNumbers([
          phoneNumber,
        ]);
        const validNumber = validNumbers[0];

        const newPhoneNumber = new WhitelistedNumber({
          phoneNumber: validNumber,
        });
        await newPhoneNumber.save();
      }

      await sendApprovalOrRejectionMail(email, phoneNumber, action);

      return res.status(200).send(`User ${action}ed successfully.`);
    } else {
      return res.status(400).send("Token is not defined");
    }
  } catch (error: any) {
    console.log("error in approveOrRejectUserRequest : ", error.message);
    return res.status(400).send(error);
  }
};
