import axios from "axios";
import loggerFactory from "../middleware/winstonLogger";
import UserInfo from "../models/userInfo";
import Book from "../models/book";
import User from "../models/user";
import {
  checkIfEmailIsWhiteListed,
  checkIfNumberIsWhiteListed,
} from "../services/utilsService";
import csv from "csv-parser";
import fs from "fs";
import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import Article from "../models/article";
import cron from "node-cron";
import {
  getLatestHindiNews,
  getLatestNews,
} from "../services/infoAccessService";
import { routeMap } from "../constant/constant";

const { JWT_SECRET } = process.env;

interface ParsedData {
  phoneNumbers?: string[];
  emails?: string[];
}

const fileName = "helperMethods.ts";

export const getFileExtension = (mimeType: string): string => {
  switch (mimeType) {
    // Image formats
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/gif":
      return "gif";
    case "image/bmp":
      return "bmp";
    case "image/webp":
      return "webp";
    case "image/tiff":
      return "tiff";

    // Audio formats
    case "audio/mpeg":
      return "mp3";
    case "audio/wav":
      return "wav";
    case "audio/ogg":
      return "ogg";
    case "audio/flac":
      return "flac";
    case "audio/aac":
      return "aac";
    case "audio/midi":
      return "midi";

    // Video formats
    case "video/mp4":
      return "mp4";
    case "video/quicktime":
      return "mov";
    case "video/x-msvideo":
      return "avi";
    case "video/x-ms-wmv":
      return "wmv";
    case "video/mpeg":
      return "mpeg";
    case "video/webm":
      return "webm";
    case "video/ogg":
      return "ogv";

    // Other formats
    case "application/pdf":
      return "pdf";
    case "application/zip":
      return "zip";
    case "application/x-rar-compressed":
      return "rar";
    case "application/vnd.ms-excel":
      return "xls";
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return "xlsx";
    case "application/msword":
      return "doc";
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return "docx";
    case "application/vnd.ms-powerpoint":
      return "ppt";
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return "pptx";
    case "text/plain":
      return "txt";
    case "text/html":
      return "html";

    // Default case
    default:
      throw new Error(`Unsupported file type: ${mimeType}`);
  }
};

export const getUserResumeInStringFormat = async (userId: string) => {
  const methodName = "getUserResumeInStringFormat";
  const logger = loggerFactory(fileName, methodName);
  try {
    const userResumeInfo: any = await UserInfo.findOne({
      userId: userId,
    }).select("skills workHistory education");

    logger.info(userResumeInfo);

    const { skills, workHistory, education } = userResumeInfo;

    const skillsString = `Skills:\n${skills.join(", ")}\n`;

    const workHistoryString = workHistory
      .map(
        (work: {
          resp: any[];
          employer: any;
          jobTitle: any;
          startDate: any;
          endDate: any;
        }) => {
          const responsibilities = work.resp
            .map((resp: any) => `- ${resp}`)
            .join("\n");
          return `Employer: ${work.employer}\nJob Title: ${
            work.jobTitle
          }\nStart Date: ${work.startDate}\nEnd Date: ${
            work.endDate || "Present"
          }\nResponsibilities:\n${responsibilities}\n`;
        }
      )
      .join("\n");

    const educationString = education
      .map(
        (edu: {
          schoolName: any;
          level: any;
          major: any;
          startYear: any;
          endYear: any;
          status: any;
        }) => {
          return `School Name: ${edu.schoolName}\nLevel: ${edu.level}\nMajor: ${edu.major}\nStart Year: ${edu.startYear}\nEnd Year: ${edu.endYear}\nStatus: ${edu.status}\n`;
        }
      )
      .join("\n");

    return `${skillsString}\nWork Experience:\n${workHistoryString}\nEducation:\n${educationString}`;
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};

export const retryAxios = async (
  url: string,
  retries: number,
  delay: number
) => {
  let attempt = 0;
  while (attempt < retries) {
    try {
      await axios(url);
      return;
    } catch (error) {
      attempt++;
      if (attempt < retries) {
        console.log(
          `Attempt ${attempt} failed. Retrying in ${delay * attempt} ms...`
        );

        await new Promise((resolve) => setTimeout(resolve, delay * attempt));
      } else {
        throw error;
      }
    }
  }
};

export const extractUsername = (url: string): string | null => {
  const regex = /https:\/\/www\.linkedin\.com\/in\/([a-zA-Z0-9-]+)/;
  const match = url.match(regex);
  return match ? match[1] : null;
};

export const updateEpubUrl = async () => {
  try {
    const books = await Book.find({ "formats.formatType": "epub" });

    books.forEach(async (book) => {
      let updated = false;

      book.formats.forEach((format: { formatType: string; url: string }) => {
        if (format.formatType === "epub") {
          const urlParts = format.url.split("/");
          const fileName = urlParts.pop();
          if (fileName) {
            const newFileName = fileName.replace(/ /g, "_");
            const newUrl = [...urlParts, newFileName].join("/");
            format.url = newUrl;
            updated = true;
          }
        }
      });

      if (updated) {
        await Book.updateOne(
          { _id: book._id },
          { $set: { formats: book.formats } }
        );
      }
    });
  } catch (error: any) {
    console.error(error.message);
  }
};

export const updateScope = async () => {
  try {
    const users = await User.find({});
    for (const user of users) {
      let isUserWhitelisted = false;
      if (user.phoneNumber) {
        const res = await checkIfNumberIsWhiteListed(user.phoneNumber);
        if (res) isUserWhitelisted = true;
      }
      if (user.email) {
        const res = await checkIfEmailIsWhiteListed(user.email);
        if (res) isUserWhitelisted = true;
      }
      user.scope = isUserWhitelisted ? "library" : "portal";
      await user.save();
    }
  } catch (error: any) {
    console.log(error.message);
  }
};

export const getUserIdFromToken = async (token: string) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET!) as {
      id: string;
      role: string;
    };
    const userId = decoded.id;
    return userId;
  } catch (error: any) {
    console.log(error.message);
  }
};

export const getTodayDate = () => {
  // Get the current time in milliseconds since epoch
  const currentDate = new Date();

  // Calculate IST time by adding the IST offset (5 hours and 30 minutes)
  const IST_OFFSET = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
  const ISTDate = new Date(
    currentDate.getTime() +
      currentDate.getTimezoneOffset() * 60 * 1000 +
      IST_OFFSET
  );

  // Extract year, month, and day for the IST date
  const year = ISTDate.getFullYear();
  const month = String(ISTDate.getMonth() + 1).padStart(2, "0"); // Months are zero-based, so add 1
  const day = String(ISTDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`; // Return formatted date in yyyy-mm-dd format
};

// Function to fetch news and store in MongoDB
export const fetchAndStoreNews = async (lang: string = "eng") => {
  const sourceUris =
    lang === "eng"
      ? [
          "thehindu.com",
          "hindustantimes.com",
          "timesofindia.indiatimes.com",
          "indianexpress.com",
          "indiatoday.in",
        ]
      : ["jagran.com"];

  try {
    for (const source of sourceUris) {
      const newsResponse =
        lang === "hin"
          ? await getLatestHindiNews()
          : await getLatestNews({ source });
      const articles = newsResponse.data.articles.results; // Assume your response contains an array of articles

      // Collect all URLs from the incoming articles
      const articleUrls = articles.map((article: any) => article.url);

      // Perform a single find query to get all existing articles with those URLs
      const existingArticles = await Article.find({
        url: { $in: articleUrls },
      });

      // Extract the URLs of the existing articles
      const existingUrls = existingArticles.map((article) => article.url);

      let articleIndex = 1;
      for (const article of articles) {
        const articleCategory =
          getCategoryFromUrl(article.url) != null
            ? getCategoryFromUrl(article.url)
            : "misc";

        let authors: string[] = [];
        if (article.authors && article.authors.length) {
          authors = article.authors.map((author: any) => author.name);
        }

        // Check if the article's URL is already in the existingUrls array
        if (!existingUrls.includes(article.url)) {
          // If the URL is not in the existing URLs, save the new article
          const newArticle = new Article({
            index: articleIndex,
            lang: article.lang,
            title: article.title,
            body: article.body,
            url: article.url,
            date: article.date,
            time: article.time,
            source: article.source.title, // Assuming the source object has a 'title' field
            category: articleCategory,
            authors: authors,
            imgUrl: article.image,
          });

          await newArticle.save();

          articleIndex++;
        } else {
          // If an article with the same URL exists, update it with a new index
          await Article.updateOne(
            { url: article.url },
            {
              $set: {
                index: articleIndex,
                time: article.time,
                lang: article.lang,
              },
            }
          );
        }
      }
    }
  } catch (error: any) {
    console.error("Error fetching or storing news:", error.message);
  }
};

// Call the function to connect to the database before starting the cron job
//   connectToDatabase();

export const getCategoryFromUrl = (url: string) => {
  let result: string | null = null;

  // Check for source and extract category accordingly
  if (url.includes("indiatoday.in")) {
    const match = url.match(/indiatoday\.in\/([^\/]*)\//);
    result = match ? match[1] : null;
  } else if (url.includes("timesofindia.indiatimes.com")) {
    const parts = url.split("timesofindia.indiatimes.com/")[1].split("/");
    result = parts[0];
  } else if (url.includes("hindustantimes.com")) {
    const parts = url.split("hindustantimes.com/")[1].split("/");
    result = parts[0];
  } else if (url.includes("indianexpress.com")) {
    const match = url.match(/indianexpress\.com\/(article|shorts)\/([^\/]*)\//);
    result = match ? match[2] : null;
  } else if (url.includes("abplive.com")) {
    const match = url.match(/abplive\.com\/([^\/]*)\//);
    return match ? match[1] : null;
  } else if (url.includes("jagran.com")) {
    const match = url.match(/jagran\.com\/([^\/]*)\//);
    return match ? match[1] : null;
  } else if (url.includes("hindi.news18.com")) {
    const match = url.match(/hindi\.news18\.com\/news\/([^\/]*)\//);
    return match ? match[1] : null;
  }

  return result;
};

export function isDayOfMonthEven(): boolean {
  const today = new Date();
  const dayOfMonth = today.getDate(); // Gets the day of the month (1-31)
  return dayOfMonth % 2 === 0;
}

export function getService(url: string): string {
  // Loop through the routeMap keys
  for (const route in routeMap) {
    // Check if the URL is contained within the route
    if (url.includes(route)) {
      return routeMap[route];
    }
  }
  return "unknown"; // Return "unknown" if no match is found
}
