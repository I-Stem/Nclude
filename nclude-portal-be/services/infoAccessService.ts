import axios from "axios";
import loggerFactory from "../middleware/winstonLogger";
import User, { IUser } from "../models/user";
import {
  getTodayDate,
  getUserResumeInStringFormat,
  isDayOfMonthEven,
} from "../utils/helperMethods";
import { JobChatSession } from "../models/chat";
import { checkKeyInRedis } from "../utils/redisUtils";

const fileName = "infoAccessService.ts";
let iaChatbotRestartCount = 0;

interface GetLatestNewsOptions {
  category?: string;
  source?: string;
}

const { RESUME_PARSE_ENDPOINT,WHATSAPP_BOT_URL} = process.env;

export const resumeParsedData = async (
  resumeBuffer: any,
  name: string,
  mimeType: string
) => {
  const methodName = "resumeParsedData";
  const logger = loggerFactory(fileName, methodName);

  let parsedResume: any;
  try {
    const url = "https://e2o1qiesg5.execute-api.ap-south-1.amazonaws.com/prod/"
    const payload = {
      filename: name,
      fileBuffer: resumeBuffer.toString('base64')
    }

    try {
      const parsedResumeResponse = await axios.post(url, payload);

      parsedResume = parsedResumeResponse.data;

      console.log("RESUME text extraction complete");
    } catch (error: any) {
      console.error(
        "error occurred while sending resume to parse to azure",
        error
      );
    }
    return parsedResume;

    /*
    const endpoint = RESUME_PARSE_ENDPOINT;
    if (!endpoint) {
      throw new Error("Endpoint for resume parsing is not defined!");
    }

    const boundary = "--------------------------" + Date.now().toString(16);
    const formData = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
        "utf-8"
      ),
      resumeBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`, "utf-8"),
    ]);
    logger.info("resume parsing has started,Please wait.....");
    let retry = 1,
      max_retry = 3,
      parsedResume;

    while (retry <= max_retry) {
      try {
        parsedResume = await axios.post(endpoint, formData, {
          headers: {
            "Content-Type": `multipart/form-data; boundary=${boundary}`,
            "Content-Length": formData.length,
          },
        });

        logger.info("RESUME text extraction complete");
        break;
      } catch (error: any) {
        logger.error(
          "error occurred while sending resume to parse to azure",
          error
        );
        logger.info("retry no: " + retry);
        if (retry === max_retry) {
          logger.error("Max retry limit for resume parse api exceeded");
          throw new Error(
            "Unable to Parse the resume , please check if it is in valid resume format and is not any other file"
          );
        } else retry += 1;
        await delay(3000);
      }
    }

    if (!parsedResume) {
      throw new Error("Parsed Data is Undefined!");
    }
    const finalData = parsedResume.data;

    return finalData;
    */
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};


export const parseResume = async (
  file_name: string
) => {
  const methodName = "parseResume";
  const logger = loggerFactory(fileName, methodName);

  let parsedResume: any;
  try {
    const endpoint = RESUME_PARSE_ENDPOINT;
    if (!endpoint) {
      throw new Error("Endpoint for resume parsing is not defined!");
    }
    const payload = {
      filename: file_name
    }

    try {
      const parsedResumeResponse = await axios.post(endpoint, payload);

      parsedResume = parsedResumeResponse.data.output;

      console.log("RESUME text extraction complete");
    } catch (error: any) {
      console.error(
        "error occurred while sending resume to parse to azure",
        error
      );
    }
    return parsedResume;

    /*
    const endpoint = RESUME_PARSE_ENDPOINT;
    if (!endpoint) {
      throw new Error("Endpoint for resume parsing is not defined!");
    }

    const boundary = "--------------------------" + Date.now().toString(16);
    const formData = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
        "utf-8"
      ),
      resumeBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`, "utf-8"),
    ]);
    logger.info("resume parsing has started,Please wait.....");
    let retry = 1,
      max_retry = 3,
      parsedResume;

    while (retry <= max_retry) {
      try {
        parsedResume = await axios.post(endpoint, formData, {
          headers: {
            "Content-Type": `multipart/form-data; boundary=${boundary}`,
            "Content-Length": formData.length,
          },
        });

        logger.info("RESUME text extraction complete");
        break;
      } catch (error: any) {
        logger.error(
          "error occurred while sending resume to parse to azure",
          error
        );
        logger.info("retry no: " + retry);
        if (retry === max_retry) {
          logger.error("Max retry limit for resume parse api exceeded");
          throw new Error(
            "Unable to Parse the resume , please check if it is in valid resume format and is not any other file"
          );
        } else retry += 1;
        await delay(3000);
      }
    }

    if (!parsedResume) {
      throw new Error("Parsed Data is Undefined!");
    }
    const finalData = parsedResume.data;

    return finalData;
    */
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};


export const linkedInParsedData = async (userName: string) => {
  const methodName = "linkedInParsedData";
  const logger = loggerFactory(fileName, methodName);
  try {
    const resp = await axios.get(
      `https://waapi.istemai.com/get_profile?profile_id=${userName}`
    );

    const profileData = {
      skills: resp.data.skills,
      education: resp.data.education,
      experience: resp.data.experience,
      summary: resp.data.summary,
    };

    return profileData;
  } catch (error: any) {
    logger.error(error.message);
    throw error;
  }
};

export const getResponseFromJobCoach = async (
  userId: string,
  message: string,
  messageFrom:string,
  callbackUrl: string
) => {
  const methodName = "getResponseFromJobCoach";
  const logger = loggerFactory(fileName, methodName);
  let isResumeSkipped = false;
  try {
    const user = await User.findOne({ _id: userId });
    if (!user) {
      throw new Error("No User Found!");
    }
    let sessionId = user?.sessionId;
    if (!sessionId) {
      const newSessionId = user?._id;
      user.sessionId = newSessionId;
      await user.save();
      sessionId = newSessionId;

      logger.info(`This is the first chat , and we are sending user's resume`);
      const resp = await addResumeToJobSession(userId, sessionId, messageFrom, callbackUrl);
      return resp.response;
    } else {
      // check if session has user's resume info
      let session = await JobChatSession.findOne({
        userId: userId,
        sessionId: `${sessionId}_jobCoach`,
      }).sort({ updatedAt: -1 });

      //check redis entry
      let sessionExists = false;
      const key = `${sessionId}_jobCoach`;
      sessionExists = await checkKeyInRedis(key);

      if(!sessionExists){
        await addResumeToJobSession(userId, sessionId, messageFrom, callbackUrl);
      }
      
      const resp = await callJobCoachApi(
            userId,
            `${sessionId}_jobCoach`,
            message,
            messageFrom,
            callbackUrl
          );
      return resp;     
    }
  } catch (error: any) {
    logger.error(`Error message: ${error.message}`);
    throw new Error(
      `error occurred while processing user message to job coach ${error.message}`
    );
  }
};

export const infoChatbotService = async (
  userId: string,
  message: string,
  restart = false,
  messageFrom:string,
  callbackUrl:string
) => {
  const methodName = "infoChatbotService";
  const logger = loggerFactory(fileName, methodName);

  try {
    const user = await User.findOne({ _id: userId });
    if (!user) {
      throw new Error("No User Found!");
    }
    let sessionId = user?.sessionId;

    let sendMessage = "hi";
    if (message) sendMessage = message;

    if (!sessionId) {
      const newSessionId = user?._id;
      user.sessionId = newSessionId;
      await user.save();
      sessionId = newSessionId;
    }

    var infoAccessSessionId;

    if (restart) {
      iaChatbotRestartCount = iaChatbotRestartCount + 1;
      infoAccessSessionId = `${sessionId}_informationChatbot_${iaChatbotRestartCount}`;
    } else {
      infoAccessSessionId = `${sessionId}_informationChatbot_${iaChatbotRestartCount}`;
    }
    logger.info(infoAccessSessionId);

    //send request to API Gateway
    const debugMode = false;  //SET THIS TO TRUE WHEN TESTING LOCAL LAMBDA
    let url, payload;
    if (debugMode) {
      //What are the schemes available for a blind person in Karnataka?
      url = "http://localhost:9000/2015-03-31/functions/function/invocations";
      payload = {
        rawPath: "/prod/informationChatbot",
        body: `{\"session_id\": \"fe82a13162f34a9d9e0221b90e0458f1_informationChatbot_0\", \"user_id\": \"fe82a13162f34a9d9e0221b90e0458f1\", \"message\": \"${sendMessage}\", \"is_ivr\": \"false\", \"message_from\": \"917020391057\", \"callback_url\": \"${WHATSAPP_BOT_URL}/receive_callback_from_chat\"}`,
      }
    } else {
      /*
      url = `${CHATBOT_ENDPOINT_URL}/informationChatbot`;
      payload = {
        message: sendMessage,
        session_id: infoAccessSessionId,
        user_id: sessionId,
        message_from: messageFrom,
        callback_url: callbackUrl 
      }
      */
      url = "https://rag.istemai.com/chat-ia";
      payload = {
        query : sendMessage,
        id : infoAccessSessionId,
        callbackUrl
      }
    }

    const response = await axios.post(url, payload);
    if (!response.data) throw new Error(`no response from the api`);

    let chatbotResponseText;
    if (debugMode) {
        const chatbotResponse = JSON.parse(response.data.body)
        chatbotResponseText = chatbotResponse.result.text;
    } else {
        chatbotResponseText = response.data;
    }

    if (chatbotResponseText.toLowerCase().trim().startsWith("developer")) {
      // this is the scenario when the chatbot is ended
      return chatbotResponseText;
    } else {
      // this is the scenario when the conversation is being continued
      return chatbotResponseText;
    }
    return "message sent successfully";
  } catch (error: any) {
    // Log the error message
    logger.error(`Error message Info chat Timeout: ${error.message}`);

    // throw new Error(
    //   `error occurred while processing user message to information chatbot ${error.message}`
    // );
  }
};

const callJobCoachApi = async (
  userId:string,
  sessionId: string,
  prompt: string,
  messageFrom: string,
  callbackUrl: string
) => {
  const methodName = "callJobCoachApi";
  const logger = loggerFactory(fileName, methodName);
  try {
    logger.info(`Prompt : ${JSON.stringify(prompt)}`);

    const debugMode = false;  //SET THIS TO TRUE WHEN TESTING LOCAL LAMBDA
    let url, payload:any;
    if (debugMode) {
      //What are the schemes available for a blind person in Karnataka?
      url = "http://localhost:9000/2015-03-31/functions/function/invocations";
      payload = {
        rawPath : "/prod/jobCoachChatbot",
        body: JSON.stringify({
          session_id: "fe82a13162f34a9d9e0221b90e0458f1_jobCoach", 
          user_id: "fe82a13162f34a9d9e0221b90e0458f1", 
          message: `${prompt}`, 
          is_ivr: "false", 
          message_from: "917020391057", 
          callback_url: `${WHATSAPP_BOT_URL}/receive_callback_from_chat`
        })
      }
    } else {
      /*
      url = `${CHATBOT_ENDPOINT_URL}/jobCoachChatbot`;
      payload = {
        message: prompt,
        session_id: sessionId,
        user_id: userId,
        message_from: messageFrom,
        callback_url: callbackUrl 
      }
      */
      url = "https://rag.istemai.com/chat-jc";
      payload = {
        query: prompt,
        id: sessionId,
        callbackUrl
      }
    }

    const response = await axios.post(url, payload);

    if (!response.data) throw new Error(`no response from the api`);
    const chatbotResponseText = response.data;

    if (chatbotResponseText.toLowerCase().trim().startsWith("developer")) {
      // this is the scenario when the chatbot is ended
      return chatbotResponseText;
    } else {
      // this is scenario when conversation is continuing
      return chatbotResponseText;
    }
    return null
  } catch (error: any) {
    logger.error(error.message);
  }
};

export const getLatestNews = async ({
  category,
  source,
}: GetLatestNewsOptions = {}) => {
  const methodName = "getLatestNews";
  const logger = loggerFactory(fileName, methodName);

  const endpoint = "https://eventregistry.org/api/v1/article/getArticles";

  const defaultSources = [
    "thehindu.com",
    "hindustantimes.com",
    "timesofindia.indiatimes.com",
    "indianexpress.com",
    "indiatoday.in",
  ];

  let newsApiKey = process.env.NEWSAPI_API_KEY;
  switch((new Date()).getDate() % 3){
    case 0:
      newsApiKey = process.env.NEWSAPI_API_KEY;
    break;
    case 1:
      newsApiKey = process.env.NEWSAPI_API_KEY_1;
    break;
    case 2:
      newsApiKey = process.env.NEWSAPI_API_KEY_2;
    break;
  }

  logger.info(`News API key index: ${keyIndex}`);

  const requestData: any = {
    action: "getArticles",
    sourceLocationUri: ["http://en.wikipedia.org/wiki/India"],
    sourceUri: source ? [source] : defaultSources,
    ignoreSourceGroupUri: "paywall/paywalled_sources",
    articlesPage: 1,
    articlesCount: 100,
    articlesSortBy: "sourceImportanceRank",
    articlesSortByAsc: false,
    dateStart: getTodayDate(),
    dataType: ["news"],
    //   "categoryUri": ["news/Sports"],
    forceMaxDataTimeWindow: 31,
    resultType: "articles",
    apiKey: newsApiKey
  };

  // Add optional parameters if provided
  if (category) {
    if (category === "Headlines") {
      requestData.articlesSortBy = "sourceImportance";
    } else if (category !== "All") {
      requestData.categoryUri = [`news/${category}`]; // Format category for the request
    }
  }

  if (source) {
    requestData.sourceUri = [source]; // Add source to the existing sources
  }

  try {
    let response;
    response = await axios.post(endpoint, requestData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    //to get all the articles from the api (multiple pages are there)
    let totalPages = response.data.articles.pages - 1;
    totalPages = totalPages > 8 ? 8 : totalPages;
    for (let currPage = 0; currPage < totalPages; currPage++) {
      requestData.articlesPage = currPage + 2;
      const response2 = await axios.post(endpoint, requestData, {
        headers: {
          "Content-Type": "application/json",
        },
      });
      response.data.articles.results.push(...response2.data.articles.results);
    }
    return response;
  } catch (error: any) {
    logger.error(`Error message: ${error.message}`);
    throw error;
  }
};

export const getLatestHindiNews = async ({
  category,
  source,
}: GetLatestNewsOptions = {}) => {
  const methodName = "getLatestHindiNews";
  const logger = loggerFactory(fileName, methodName);

  const endpoint = "https://newsapi.ai/api/v1/article/getArticles";

  const defaultSources = ["jagran.com", "abplive.com", "hindi.news18.com"];

  let newsApiKey = process.env.NEWSAPI_API_KEY;
  switch((new Date()).getDate() % 3){
    case 0:
      newsApiKey = process.env.NEWSAPI_API_KEY;
    break;
    case 1:
      newsApiKey = process.env.NEWSAPI_API_KEY_1;
    break;
    case 2:
      newsApiKey = process.env.NEWSAPI_API_KEY_2;
    break;
  }
  const requestData: any = {
    query: {
      $query: {
        lang: "hin",
        sourceUri: { $or: ["jagran.com", "abplive.com", "hindi.news18.com"] },
        dateStart: getTodayDate(),
      },
      $filter: {
        forceMaxDataTimeWindow: "31",
      },
    },
    articlesPage: 1,
    articlesSortBy: "sourceImportanceRank",
    articlesSortByAsc: false,
    dataType: ["news"],
    resultType: "articles",
    apiKey: newsApiKey,
  };

  try {
    let response;
    response = await axios.post(endpoint, requestData, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    //to get all the articles from the api (multiple pages are there)
    let totalPages = response.data.articles.pages - 1;
    totalPages = totalPages > 8 ? 8 : totalPages;
    for (let currPage = 0; currPage < totalPages; currPage++) {
      requestData.articlesPage = currPage + 2;
      const response2 = await axios.post(endpoint, requestData, {
        headers: {
          "Content-Type": "application/json",
        },
      });
      response.data.articles.results.push(...response2.data.articles.results);
    }
    return response;
  } catch (error: any) {
    logger.error(`Error message: ${error.message}`);
    throw error;
  }
};

export async function addResumeToJobSession(
  userId: string,
  sessionId: string,
  messageFrom: string,
  callbackUrl:string
) {
  const logger = loggerFactory(fileName, "addResumeToJobSession");
  let prompt = "";
  let isResumeSkipped = false;
  try {
    const userResume = await getUserResumeInStringFormat(userId);
    logger.info(`This is the first chat , and we are sending user's resume`);
    prompt = `I will send the User's Resume first and then User can ask specific questions about the job.
                  The user's resume has user's eduction , work experience and skills , so keep that in mind while replying to the user. also after this first message , the user will directly send you the messages.

                  Below is the User's Resume  :


                  ${userResume}

                  `;
  } catch (error: any) {
    console.log("error sending resume");
    logger.error(
      `Unable to user's resume , so sending hi as the first msg to api`
    );
    isResumeSkipped = true;
    prompt = `hi`;
  }

  const resp = await callJobCoachApi(
    userId,
    `${sessionId}_jobCoach`,
    prompt,
    messageFrom,
    callbackUrl
  );
  logger.info(resp);
  return {
    response: resp,
    isResumeSkipped,
  };
}

function delay(ms: any) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
