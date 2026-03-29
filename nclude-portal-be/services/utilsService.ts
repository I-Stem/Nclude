import jwt from "jsonwebtoken";
import User, { IUser } from "../models/user";
import Book, { Format } from "../models/book";
import Review from "../models/review";
import csvParser from "csv-parser";
import { Readable } from "stream";
import WhitelistedNumber from "../models/whitelistedNumber";
import { sendEmailFromSes } from "./awsService";
import WhitelistedEmail from "../models/whitelistedEmail";

const { JWT_SECRET, FRONTEND_URL } = process.env;

let JWT_EXPIRES_IN = "30d";

interface BookDetailInterface {
  bookId: string;
  formatType: string;
  formatUrl: string;
}

/**
 * Generates a JWT token for a user.
 * @param {IUser} user - The user object for which to generate the token.
 * @returns {string} The generated JWT token.
 */
export const generateToken = async (user: IUser): Promise<any> => {
  try {
    return jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      JWT_SECRET!,
      { expiresIn: JWT_EXPIRES_IN }
    );
  } catch (error: any) {
    console.log("error at generateToken :", error.message);
  }
};

/**
 * Generates an approval token with a predefined expiration time.
 * @param {string} phoneNumber - The phone number for the token payload.
 * @param {string} email - The email for the token payload.
 * @param {string} [action='approve'] - The action intended for the token.
 * @returns {string} The generated approval token.
 */
export const generateApprovalToken = async (
  phoneNumber: string,
  email: string,
  action: string = "approve"
): Promise<string> => {
  const payload = {
    phoneNumber,
    email,
    action,
    // Include issued at and expiration times to limit token's validity period
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 2, // Expires in 1 hour
  };

  return jwt.sign(payload, JWT_SECRET!);
};

/**
 * Uploads a sample book to the database.
 */
export const uploadSampleBook = async () => {
  try {
    const book = new Book({
      title: "Istem Lib Technical Specification",
      author: "Kartikey Dixit",
      language: "English",
      ISBN: "9780132350884",
      category: "Software Enginnering",
      topics: ["Code", "CS"],
      publicationDate: new Date(2021, 0, 1), // January 1, 2021
      formats: [
        {
          formatType: "docx",
          url: "https://istem-library.s3.amazonaws.com/books/Library+technical+specification.docx",
        },
      ],
      downloads: 0,
      rating: 0,
    });

    const savedBook = await book.save();
  } catch (error: any) {
    console.log("error in uploadSampleBook : ", error.message);
  }
};

/**
 * Adds sample comments to a book.
 */
export const addSampleComments = async () => {
  try {
    const review = new Review({
      bookId: "4f1aac3d238b4734a1f919a588d65751",
      userId: "f94402b3a55d490ca4538bb9777fd8c0",
      rating: 2,
      comment: "This is a very good book",
    });

    const newReview = await review.save();
  } catch (error: any) {
    console.log("Error in addSampleComments:", error.message);
  }
};

/**
 * Searches for books based on a query string.
 * @param {string} query - The search query.
 * @param {number} page  - This page number for pagination
 * @param {number} limit - This is the limit of books in a page
 * @returns {Promise<Document[]>} A promise that resolves with the Array of books as the search result.
 */
export const searchBooks = async (
  query: string,
  page: number,
  limit: number
) => {
  try {
    const searchRegex = new RegExp(query, "i"); // 'i' for case-insensitive

    // Calculate the number of documents to skip
    const skip = (page - 1) * limit;

    return Book.find({
      $or: [
        { title: { $regex: searchRegex } },
        { author: { $regex: searchRegex } },
        { topics: { $regex: searchRegex } },
        { language: { $regex: searchRegex } },
        // Add other fields you want to include in the search
      ],
    })
      .skip(skip) // Skip the documents for previous pages
      .limit(limit); // Limit the number of documents to the limit
  } catch (error: any) {
    console.log("error in searchBooks :", error.message);
    throw new Error(error);
  }
};

/**
 * Searches for books based on a query string.
 * @param {string} query - The search query.
 * @param {number} page  - This page number for pagination
 * @param {number} limit - This is the limit of books in a page
 * @param {string} category - This is the category of the book
 * @param {string} language - This is the language of the book
 * @returns {Promise<Document[]>} A promise that resolves with the Array of books as the search result.
 */
export const searchBooksByCategoryAndLanguage = (
  page: number,
  limit: number,
  category: string,
  language: string
) => {
  try {
    // Calculate the number of documents to skip
    const skip = (page - 1) * limit;

    return Book.find({
      $and: [
        { category: category },
        { language: language }
      ],
    })
      .sort({ title: 1 })
      .skip(skip) // Skip the documents for previous pages
      .limit(limit); // Limit the number of documents to the limit
  } catch (error: any) {
    console.log("error in searchBooks :", error.message);
    throw new Error(error);
  }
};

export const searchBooksByCat = async (
  category: string,
  page: number,
  limit: number
) => {
  try {
    // Calculate the number of documents to skip
    const skip = (page - 1) * limit;
    return Book.find({ category: category })
      .skip(skip) // Skip the documents for previous pages
      .limit(limit); // Limit the number of documents to the limit
  } catch (error: any) {
    console.log("error in SearchBooksByCat : ", error.message);
    throw new Error(error);
  }
};

/**
 * Adds a new format to an existing book.
 * @param {BookDetailInterface} bookDetails - Details of the book and the new format to add.
 * @returns {Promise<Format>} format - A promise that resolves with the newly added format details.
 */
export const addFormatInABook = async (bookDetails: BookDetailInterface) => {
  try {
    const newFormat = {
      formatType: bookDetails.formatType,
      url: bookDetails.formatUrl,
    };

    const newBook = await Book.updateOne(
      { _id: bookDetails.bookId },
      {
        $push: { formats: newFormat },
      },
      { new: true }
    );
    return newFormat;
  } catch (error: any) {
    console.log("error in addFormatInABook : ", error.message);
  }
};

/**
 * Parses information from a CSV file and returns it.
 * @param {{ buffer: any; }} csvFile - The CSV file to parse.
 * @returns {Promise<any[]>} A promise that resolves with the parsed data from CSV file in a form of array.
 */
export const getParsedInfoFromCsv = async (csvFile: { buffer: any }) => {
  try {
    return new Promise((resolve, reject) => {
      const data: any = [];
      const bufferStream = new Readable();
      bufferStream.push(csvFile.buffer);
      bufferStream.push(null); // End of stream

      bufferStream
        .pipe(csvParser())
        .on("data", (row) => data.push(row))
        .on("end", () => resolve(data)) // Resolve with the complete data
        .on("error", reject); // Reject the promise on error
    });
  } catch (error: any) {
    console.log("error in getParsedInfoFromCsv :", error.message);
  }
};

/**
 * Validate and normalize Indian phone numbers.
 *
 * @param {string[]} phoneNumbers - An array of phone numbers to validate.
 * @returns {string[]} An array of validated and normalized phone numbers.
 */
export const validateAndNormalizeIndianPhoneNumbers = (
  phoneNumbers: string[]
): string[] => {
  const validPhoneNumbers = phoneNumbers
    .map((phoneNumber) => {
      // Remove any non-digit characters
      const digitsOnly = phoneNumber.replace(/\D/g, "");

      // Check if the number has exactly 10 digits or more (assuming country code inclusion)
      if (digitsOnly.length === 10) {
        return digitsOnly; // Directly return if it's exactly 10 digits
      } else if (digitsOnly.length > 10) {
        // Assume the number includes a country code and extract the last 10 digits
        return digitsOnly.slice(-10);
      }

      // If the number does not meet the criteria, return null
      return null;
    })
    .filter((number): number is string => number !== null);

  return validPhoneNumbers;
};

/**
 * Updates the database with a list of phone numbers, adding them to a whitelist.
 * @param {string[]} phoneNumbers - The phone numbers to whitelist.
 */
export const UpdatePhoneNumbersInDB = async (phoneNumbers: string[]) => {
  try {
    for (const phoneNumber of phoneNumbers) {
      const phone = await WhitelistedNumber.findOne({
        phoneNumber: phoneNumber,
      });

      if (phone) {
        console.log(
          `This number ${phoneNumber} is already in the whitelisted collection.`
        );
      } else {
        const newPhone = new WhitelistedNumber({
          phoneNumber: phoneNumber,
        });
        const savedPhone = await newPhone.save();
        const user = await User.findOne({ phoneNumber });
        if (user) {
          user.scope = "library";
          await user.save();
        }
      }
    }
  } catch (error: any) {
    console.log("Error in UpdatePhoneNumbersInDB:", error.message);
  }
};

export const UpdateEmailsInDB = async (emails: string[]) => {
  try {
    for (const email of emails) {
      const emailDoc = await WhitelistedEmail.findOne({ email: email });

      if (emailDoc) {
        console.log(
          `This email ${email} is already in the whitelisted collection.`
        );
      } else {
        const newEmailDoc = new WhitelistedEmail({
          email: email,
        });
        const savedEmailDoc = await newEmailDoc.save();
        const user = await User.findOne({ email });
        if (user) {
          user.scope = "library";
          await user.save();
        }
      }
    }
  } catch (error: any) {
    console.log("Error in UpdateEmailsInDB:", error.message);
  }
};

/**
 * Check if the User's Phone Number is whitelisted (present in the DB)
 *
 * @param {string} phoneNumber - User's Phone Number to validate
 * @returns {boolean} returns true if phone number is whitelisted , false otherwise
 */
export const checkIfNumberIsWhiteListed = async (phoneNumber: string) => {
  try {
    if (phoneNumber.length != 10) {
      throw new Error("The phone number is not 10 digit");
    }
    const phone = await WhitelistedNumber.findOne({ phoneNumber: phoneNumber });
    if (phone) return true;

    return false;
  } catch (error: any) {
    console.log("error in checkIfNumberIsWhiteListed : ", error.message);
    throw error;
  }
};

export const checkIfEmailIsWhiteListed = async (email: string) => {
  try {
    const emailUser = await WhitelistedEmail.findOne({ email: email });
    if (emailUser) {
      return true;
    }
    return false;
  } catch (error: any) {
    console.log("error in checkIfEmailIsWhiteListed : ", error.message);
    throw error;
  }
};

/**
 * Sends an email requesting access to the library, including disability verification.
 * @param {string} userName - The name of the user requesting access.
 * @param {string} email - The email of the user.
 * @param {string} phoneNumber - The phone number of the user.
 * @param {string} disabilityType - The type of disability.
 * @param {string} s3LocationLink - The S3 link to the disability certificate.
 */
export const sendEmailForAccessRequestForLibrary = async (
  userName: string,
  email: string,
  phoneNumber: string,
  disabilityType: string,
  s3LocationLink: string
) => {
  try {
    const subject = `New Disability Verification request recieved : ${userName}`;

    const approveToken = generateApprovalToken(phoneNumber, email, "approve");
    const denyToken = generateApprovalToken(phoneNumber, email, "deny");

    const frontendUrl = FRONTEND_URL;

    const body = `
      <p>A new user verification request has been submitted</p>
        <p>Name: ${userName}</p>
        <p>Email: ${email}</p>
        <p>Phone Number : ${phoneNumber}</p>
        <p>Disability Type : ${disabilityType}</p>
        <p>Disability Certificate Link : ${s3LocationLink} </p>
        <p>Please approve or deny here</p>
        <a href="${frontendUrl}/approval?token=${approveToken}">Approve</a>
        <a href="${frontendUrl}/approval?token=${denyToken}">Deny</a>
      `;

    const receiverEmail = "devteam@inclusivestem.org";
    await sendEmailFromSes(receiverEmail, subject, body);
  } catch (error: any) {
    console.log(
      "error in sendEmailForAccessRequestForLibrary : ",
      error.message
    );
  }
};

/**
 * Sends an approval or rejection email to a user.
 * @param {string} email - The email address to send the mail to.
 * @param {string} phoneNumber - The phone number of the user.
 * @param {string} action - The action ('approve' or 'reject').
 */
export const sendApprovalOrRejectionMail = async (
  email: string,
  phoneNumber: string,
  action: string
) => {
  try {
    let body = ``;
    let subject = ``;
    if (action === "approve") {
      subject = "Phone Number Approval for I-STEM Library";
      body = `
          <p>Hi</p>
          <p>Your number has been added to the I-STEM Library. You can now create an account and access it.</p>
         `;
    } else {
      subject = `Phone Number Rejection for I-STEM Library`;
      body = `
          <p>Hi</p>
          <p>Unfortunately Your number cannot be added to the I-STEM Library.</p>
          `;
    }

    await sendEmailFromSes(email, subject, body);
  } catch (error: any) {
    console.log("error in sendApprovalOrRejectionMail : ", error.message);
  }
};
