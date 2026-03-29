import { Request, Response, response } from "express";
import User, { IUser } from "../models/user";
import {
  addFormatInABook,
  searchBooks,
  searchBooksByCat,
  searchBooksByCategoryAndLanguage,
} from "../services/utilsService";
import SavedBook from "../models/savedBook";
import Book from "../models/book";
import { convertFileFormat } from "../services/conversionService";
import { getBookKeyWithPrefix } from "../utils/bookUtils";
import loggerFactory from "../middleware/winstonLogger";
import { HttpStatusCode } from "axios";
import { PassThrough } from "stream";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import JSZip from "jszip";
import {
  getFrontendSecret,
  listObjectsInS3Folder,
  parseS3Url,
  uploadToS3Service,
} from "../services/awsService";
import AccountInfo from "../models/accountInfo";
import UserSession from "../models/userSession";
import UserPreference from "../models/UserPreference";
import { parseResumeController } from "./infoAccessControllers";
import { generateSocCodeForUser } from "../utils/jobUtils";
import UserInfo from "../models/userInfo";
import { getFileExtension } from "../utils/helperMethods";
import {
  addResumeToJobSession,
  resumeParsedData,
} from "../services/infoAccessService";

const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } = process.env;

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

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

const fileName = "userControllers.ts";

interface saveBookInUserSelfRequestBody {
  bookId: string;
  formatType: string;
  formatLink: string;
}

interface bookInRequestedFormatRequestBody {
  bookId: string;
  formatType: string;
}

export const getUserInfo = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    const user = await User.findOne({ _id: userId }).select(
      "-passwordHash -createdAt -updatedAt"
    );
    res.status(200).send({
      success: true,
      user: user,
    });
  } catch (error: any) {
    res.status(500).send(`Erorr in getting user's info : ${error.message}`);
  }
};

export const getUserName = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;

    const user = await User.findOne({ _id: userId });
    res.status(200).send({
      success: true,
      userName: user?.userName,
    });
  } catch (error: any) {
    console.log("error in getUserName : ", error.message);
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};

export const getBooks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const searchQuery = req.query.search || "";
    // Get page and limit from query parameters, provide default values if not present
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10; // Default limit is 10 items per page

    const books = await searchBooks(searchQuery.toString(), page, limit);
    const searchRegex = new RegExp(searchQuery.toString(), "i");

    const totalCount = await Book.countDocuments({
      $or: [
        { title: { $regex: searchRegex } },
        { author: { $regex: searchRegex } },
        { topics: { $regex: searchRegex } },
        { language: { $regex: searchRegex } },
        // Add other fields you want to include in the search
      ],
    });
    res.json({
      books: books,
      totalBooks: totalCount,
    });
  } catch (error: any) {
    console.log("error in getBooks : ", error.message);
  }
};

export const getTelanganaBooks = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Get page and limit from query parameters, provide default values if not present
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10; // Default limit is 10 items per page
    const category = req.query.category as string;
    const language = req.query.language as string;

    const books = await searchBooksByCategoryAndLanguage(page, limit,category,language);

    const totalCount = await Book.countDocuments({
      $and: [
        { category: category },
        { language: language }
      ],
    });
    res.json({
      books: books,
      totalBooks: totalCount,
    });
  } catch (error: any) {
    console.log("error in getBooks : ", error.message);
  }
};

export const getCategories = async (req: Request, res: Response) => {
  try {
    const categories = [
      "News",
      "Latest arrivals",
      "Fiction",
      "Nonfiction",
      "Children Books",
      "School Textbooks",
      "University textbooks",
      "Competitive Exams preparation material",
      "Information related to disability",
    ];

    res.status(200).send(categories);
  } catch (error: any) {
    console.log(`error in getCategories: ${error.message}`);
  }
};

export const getBooksByCategory = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    // const searchQuery = req.query.search || '';
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10; // Default limit is 10 items per page

    const category = req.body.category;

    const books = await searchBooksByCat(category, page, limit);
    const count = await Book.countDocuments({ category: category });
    res.json({
      books: books,
      totalBooks: count,
    });
  } catch (error: any) {
    console.log("error in getBooks : ", error.message);
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};

export const getBooksByLang = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    // const searchQuery = req.query.search || '';
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const lang = req.body.language;

    const skip = (page - 1) * limit;

    const count = await Book.find({
      language: { $regex: new RegExp(lang, "i") },
    });
    const books = await Book.find({
      language: { $regex: new RegExp(lang, "i") },
    })
      .skip(skip)
      .limit(limit);
    return res.json({
      books: books,
      totalBooks: count,
    });
  } catch (error: any) {
    console.log("error in getBooks : ", error.message);
    res.status(400).send({
      success: false,
      message: error.message,
    });
  }
};

export const getBooksByCatagoryAndLang = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "getBooksByCatagoryAndLang";
  const logger = loggerFactory(fileName, methodName);
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const lang = req.body.language;
    const category = req.body.category;

    const skip = (page - 1) * limit;

    const count = await Book.find({
      language: { $regex: new RegExp(lang, "i") },
      category: category,
    });

    const books = await Book.find({
      language: { $regex: new RegExp(lang, "i") },
      category: category,
    })
      .skip(skip)
      .limit(limit);
    return res.json({
      books: books,
      totalBooks: count,
    });
  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.BadRequest).send({
      success: false,
      message: error.message,
    });
  }
};

export const getBookById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const bookid = req.params.id;

    const book = await Book.findById(bookid);

    res.status(200).send(book);
  } catch (error: any) {
    console.log(`error in getBookById : ${error.message}`);
    res.status(500).send("Internal Server error");
  }
};

export const saveBookInUserSelf = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const requestBody: saveBookInUserSelfRequestBody =
      req.body as saveBookInUserSelfRequestBody;

    const book = await SavedBook.findOne({
      userId: req.user?.id,
      bookId: requestBody.bookId,
      formatType: requestBody.formatType,
    });

    if (book) {
      return res.status(400).send({
        success: "false",
        message: "You have already saved this book",
      });
    }

    const savedBook = new SavedBook({
      userId: req.user?.id,
      bookId: requestBody.bookId,
      formatLink: requestBody.formatLink,
      formatType: requestBody.formatType,
    });

    const newSavedBook = await savedBook.save();

    return res.status(200).send({
      success: true,
      message: "Book saved in Your BookSelf",
    });
  } catch (error: any) {
    console.log("error in saveBookInUserSelf : ", error.message);
  }
};

export const getBookInRequestedFormat = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const requestBody: bookInRequestedFormatRequestBody =
      req.body as bookInRequestedFormatRequestBody;

    const bookId: string = requestBody.bookId;
    const formatType: string = requestBody.formatType;

    const key = await getBookKeyWithPrefix(bookId);
    const response = await convertFileFormat(key, formatType);
    const newFormatUrl = response.result.url;
    // return res.status(200).send(response);
    //1. Get the url of the book format from api
    // const newFormatUrl = 'https://daisy-audiobook-website.s3.us-west-2.amazonaws.com/Clean+Code.pdf';

    //2. save the format in the book's entry in DB
    const bookDetails = {
      bookId: bookId,
      formatType: formatType,
      formatUrl: newFormatUrl,
    };
    const newFormat = await addFormatInABook(bookDetails);

    //3. Return the formatLink and type to client
    return res.status(200).send({
      success: true,
      newFormat,
    });
  } catch (error: any) {
    console.log("error in getBookInRequestedFormat : ", error.message);
    return res.status(400).send({
      success: false,
      message: "Unable to convert/get the book in this format.",
    });
  }
};

export const getSavedBooksForUser = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.id;
    const savedBooks = await SavedBook.find({ userId: userId });

    const finalSavedBooks = await Promise.all(
      savedBooks.map(async (savedBook) => {
        const bookId = savedBook.bookId;
        const bookData = await Book.findOne({ _id: bookId });
        return {
          bookName: bookData?.title,
          bookFormat: savedBook.formatType,
          bookUrl: savedBook.formatLink,
        };
      })
    );

    return res.status(200).send({
      success: true,
      books: finalSavedBooks,
    });
  } catch (error: any) {
    console.log("error in getSavedBooksForUser:", error.message);
  }
};

export const getMp3ZipController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const s3Client = await createS3Client();

  const s3Url = req.body.s3Url as string;
  // const s3Url =
  //   "https://s3.us-west-2.amazonaws.com/inclusivestem.org-v2/nikhil/I_STEM/finalTelanganaBooks/English/convertedFile/mp3/CLASS 1 MATH/";

  if (!s3Url) {
    return res.status(400).send("s3Url query parameter is required");
  }

  const { bucketName, folderPath } = parseS3Url(s3Url);

  try {
    const keys = await listObjectsInS3Folder(bucketName, folderPath);
    const zip = new JSZip();

    for (const key of keys) {
      const getObjectParams = {
        Bucket: bucketName,
        Key: key,
      };

      const fileData = await s3Client.send(
        new GetObjectCommand(getObjectParams)
      );
      const fileStream = fileData.Body as NodeJS.ReadableStream;
      const chunks: Uint8Array[] = [];

      fileStream.on("data", (chunk) => {
        chunks.push(chunk);
      });

      await new Promise<void>((resolve, reject) => {
        fileStream.on("end", () => resolve());
        fileStream.on("error", (err) => reject(err));
      });

      const fileBuffer = Buffer.concat(chunks);
      zip.file(key.replace(folderPath, ""), fileBuffer);
    }

    const zipStream = zip.generateNodeStream({
      type: "nodebuffer",
      streamFiles: true,
    });
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", "attachment; filename=folder.zip");

    const pass = new PassThrough();
    zipStream.pipe(pass);
    pass.pipe(res);
  } catch (error: any) {
    console.error("Error generating ZIP file:", error.message);
    res.status(500).send("Error generating ZIP file");
  }
};

export const getLastUserSession = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { userPhone, origin } = req.params;
    const lastUserSession = await UserSession.find({ userPhone, origin })
      .sort({ createdAt: -1 })
      .limit(1);

    return res.status(200).send({
      success: true,
      lastSession: lastUserSession,
    });
  } catch (error: any) {
    console.log("error in getLastUserSession:", error.message);
  }
};

export const saveUserSession = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "saveUserSession";
  const logger = loggerFactory(fileName, methodName);

  try {
    const { userPhone } = req.params;
    const { currentStep, selectedOptions, language, token, messages, origin, newsPage, jobsPage, booksPage } =
      req.body;

    // Create a new user session
    const newUserSession = new UserSession({
      userPhone,
      currentStep,
      selectedOptions,
      language,
      token,
      messages,
      origin,
      newsPage, 
      jobsPage, 
      booksPage
    });

    // Save the session to MongoDB
    await newUserSession.save();
    res.status(201).json(newUserSession);
  } catch (error: any) {
    logger.error(error);
    throw error;
  }
};

export const updateUserSession = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "updateUserSession";
  const logger = loggerFactory(fileName, methodName);

  try {
    const { userPhone } = req.params;
    const { currentStep, language, selectedOptions, messages, token, newsPage, jobsPage, booksPage } = req.body;

    const latestSession = await UserSession.findOne({ userPhone })
      .sort({ createdAt: -1 })
      .limit(1);

    if (!latestSession) {
      return res.status(404).json({
        message: "User session not found",
      });
    }

    latestSession.currentStep = currentStep || latestSession.currentStep;
    latestSession.selectedOptions =
      selectedOptions || latestSession.selectedOptions;
    latestSession.messages = messages || latestSession.messages;
    latestSession.language = language || latestSession.language;
    latestSession.token = token || latestSession.token;
    latestSession.updatedAt = new Date() || latestSession.origin;
    latestSession.newsPage = newsPage || 1;
    latestSession.jobsPage = jobsPage || 1;
    latestSession.booksPage = booksPage || 1;

    await latestSession.save();

    res.status(200).json({
      message: "User session updated successfully",
      userSession: latestSession,
    });
  } catch (error: any) {
    logger.error(error);
    throw error;
  }
};

export const saveUserPreferences = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "saveUserPreferences";
  const logger = loggerFactory(fileName, methodName);

  try {
    const { userPhone } = req.params;
    const { receiveDailyNewsNotification } = req.body;

    const user = await User.findOne({ phoneNumber: userPhone });

    if (!user) {
      console.log(`User with phone number ${userPhone} not found.`);
      return res.status(404).json({
        message: "User not found",
      });
    }

    const result = await UserPreference.findOneAndUpdate(
      { userId: user._id }, // Condition: Find the user preference by userId
      {
        $set: {
          receiveDailyNewsNotification: JSON.parse(
            receiveDailyNewsNotification
          ),
        }, // Update the field
      },
      {
        new: true, // Return the updated document
        upsert: true, // Create a new document if it doesn't exist
      }
    );

    res.status(200).json({
      message: "User preferences saved successfully",
      userSession: result,
    });
  } catch (error: any) {
    logger.error(error);
    throw error;
  }
};

export const getUserController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "getUserController";
  const logger = loggerFactory(__filename, methodName);

  try {
    const userId = req.user?.id;

    // Validate if userId is provided
    if (!userId) {
      return res.status(400).send({
        success: false,
        message: "User ID is required",
      });
    }

    // Fetch user details
    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    logger.info(`Fetched user data for userID: ${userId}`);
    res.status(200).send({
      success: true,
      data: user,
    });
  } catch (error: any) {
    logger.error(`Error in fetching user data: ${error.message}`);
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const patchUserController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  const methodName = "patchUserController";
  const logger = loggerFactory(__filename, methodName);

  try {
    const userId = req.user?.id;

    // Validate if userId is provided
    if (!userId) {
      return res.status(400).send({
        success: false,
        message: "User ID is required",
      });
    }

    // Validate if there is any data to update
    const {callbackUrl, ...updates} = req.body;
    // console.log("updates",req);
    // if ((!updates || Object.keys(updates).length === 0) && !req.file) {
    //   return res.status(400).send({
    //     success: false,
    //     message: "No fields provided for update",
    //   });
    // }

    // Ensure only allowed fields are updated
    const allowedUpdates = [
      "phoneNumber",
      "userName",
      "email",
      "file",
      "social",
      "profileInfo",
    ];
    const fieldsToUpdate = Object.keys(updates).filter((field) =>
      allowedUpdates.includes(field)
    );

    // if (fieldsToUpdate.length === 0) {
    //   return res.status(400).send({
    //     success: false,
    //     message: "No valid fields provided for update",
    //   });
    // }

    // Fetch the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }

    // parse resume controller
    if (req.file) {
      let userPhone="";
      // Call parseResumeController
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
        const fileURI = await uploadToS3Service(
          containerName,
          file_key,
          req.file
        );

        const resumeData = await resumeParsedData(resumeBuffer, mimeType, name);
        logger.info(resumeData);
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

        userPhone = user.phoneNumber;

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
      } catch (error: any) {
        logger.error(error.message);
      }

      //update chat bot with latest resume
      let sessionId = user?.sessionId;
      if (!sessionId) {
        const newSessionId = user?._id;
        user.sessionId = newSessionId;
        let isResumeSkipped = false;
        await user.save();
        sessionId = newSessionId;

        logger.info(
          `This is the first chat , and we are sending user's resume`
        );
        const resp = await addResumeToJobSession(
          userId,
          sessionId,
          `91${userPhone}`,
          callbackUrl
        );
      }
    }
    // Update the allowed fields
    fieldsToUpdate.forEach((field) => {
      (user as any)[field] = updates[field];
    });

    // Save the updated user
    const updatedUser = await user.save();

    logger.info(`Updated user data for userID: ${userId}`);
    res.status(200).send({
      success: true,
      data: updatedUser,
    });
  } catch (error: any) {
    logger.error(`Error in patching user data: ${error.message}`);
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getAccountInfoController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.id;

    // Validate userId
    if (!userId) {
      return res.status(400).send({
        success: false,
        message: "User ID is required",
      });
    }

    // Fetch account information
    const accountInfo = await AccountInfo.findOne({ userId }).lean();
    if (!accountInfo) {
      return res.status(404).send({
        success: false,
        message: "Account information not found",
      });
    }

    res.status(200).send({
      success: true,
      data: accountInfo,
    });
  } catch (error: any) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const patchAccountInfoController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const userId = req.user?.id;

    // Validate userId
    if (!userId) {
      return res.status(400).send({
        success: false,
        message: "User ID is required",
      });
    }

    // Validate updates
    const updates = req.body;
    if (!updates || Object.keys(updates).length === 0) {
      return res.status(400).send({
        success: false,
        message: "No fields provided for update",
      });
    }

    // Allowed fields to update
    const allowedUpdates = [
      "employmentStatus",
      "jobSearchStatus",
      "disability",
      "preferredIndustry",
      "preferredRole",
    ];
    const fieldsToUpdate = Object.keys(updates).filter((field) =>
      allowedUpdates.includes(field)
    );

    if (fieldsToUpdate.length === 0) {
      return res.status(400).send({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    // Fetch account info
    let accountInfo = await AccountInfo.findOne({ userId });
    if (!accountInfo) {
      // Create a new AccountInfo document
      accountInfo = new AccountInfo({ userId });
    }

    // Update fields
    fieldsToUpdate.forEach((field) => {
      (accountInfo as any)[field] = updates[field];
    });

    // Save updated document
    const updatedAccountInfo = await accountInfo.save();

    res.status(200).send({
      success: true,
      data: updatedAccountInfo,
    });
  } catch (error: any) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

export const getFrontendSecretController = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const secretValue = await getFrontendSecret();

    if (secretValue) {
      return res.json({ secret: secretValue });
    } else {
      res.status(404).json({ error: "Secret not found" });
    }

    // res.json({ secret: secretValue });
  } catch (error) {
    res.status(500).json({ error: "Error retrieving the secret" });
  }
};

// export const updateCategoryTelanganaBooks = 
// async (req:AuthenticatedRequest , res : Response) =>{
//   try {
//     console.log('inside updateCategoryTelanganaBooks');
//     const result = await Book.updateMany(
//       { category: "Telangana books" },
//       { $set: { category: "Telangana Books" } }
//     );

//     // const result = await Book.find({ language: "Telugu"});
//     res.status(200).send({data:result})
//   } catch (error : any) {
//     console.log("error in updateCategoryTelanganaBooks : ",error.message);
//   }
// }