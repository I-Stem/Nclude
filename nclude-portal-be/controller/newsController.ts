import { Response } from "express";
import { AuthenticatedRequest } from "./userControllers";
import loggerFactory from "../middleware/winstonLogger";
import Job from "../models/job";
import { HttpStatusCode } from "axios";
import { recommendationAlgo } from "../services/recommendationAlgo";
import UserInfo from "../models/userInfo";
import UserJob from "../models/userJob";
import { newsCategory, newsSourceMap, newsSources } from "../constant/constant";
import { getLatestNews } from "../services/infoAccessService";
import { fetchAndStoreNews, getTodayDate } from "../utils/helperMethods";
import Article from "../models/article";
import moment from 'moment';

const fileName = "newsControllers.ts";

interface GetLatestNewsOptions {
  category?: string;
  source?: string;
}

// export const getLatestNewsController = async (
//   req: AuthenticatedRequest,
//   res: Response
// ) => {
//   const methodName = "newsControllers";
//   const logger = loggerFactory(fileName, methodName);

//   const newsCategory = req.body.category;
//   const newsSource = req.body.source;
//   // fetchAndStoreNews();
//   try {
//     const options: GetLatestNewsOptions = {};

//     // Add category to options if provided
//     if (newsCategory) {
//       options.category = newsCategory;
//     }

//     // Add source to options if provided
//     if (newsSource) {
//       options.source = newsSourceMap[newsSource];
//     }
//     const articles = await getLatestNews();
//     return res.status(200).send(articles.data);
//   } catch (error: any) {
//     logger.error(`Error fetching news: ${error.message}`);
//     logger.error(`Stack Trace: ${error.stack}`);
//     const statusCode = error.response?.status || 500; // Use Axios response status if available
//     return res
//       .status(statusCode)
//       .send({ error: "Unable to fetch latest news" });
//   }
// };

// export const getNewsFiltered = async (req : AuthenticatedRequest , res : Response)=>{
//     const methodName = "newsControllers";
//     const logger = loggerFactory(fileName, methodName);

//     const newsCategory = req.body.category;
//     const newsSource = req.body.source;

//     try {

//         const options: GetLatestNewsOptions = {};

//         // Add category to options if provided
//         if (newsCategory) {
//             options.category = newsCategory;
//         }

//         // Add source to options if provided
//         if (newsSource) {
//             options.source = newsSourceMap[newsSource];
//         }

//         const articles = await getLatestNews(options);
//         return res.status(200).send(articles.data);
//     } catch (error : any) {
//         logger.error(error.message);
//         res.status(error.HttpStatusCode).send("Unable to fetch latest news by category");
//     }
// }

export const getCategory = async (req: AuthenticatedRequest, res: Response) => {
  // fetchAndStoreNews();
  // fetchAndStoreNews('hin');
  const methodName = "newsControllers";
  const logger = loggerFactory(fileName, methodName);
  const source = req.query.source as string;
  try {
    let category = newsCategory[source];
    //filter the categories and show only the one's that have news, else dont show
    const today = getTodayDate();

    const filter = [
      {
        $match: {
          date: today,
          source: source
        }
      },
      { $group: { _id: "$category" } },
      { $project: { category: "$_id" } }
    ];
    
    const dbCat = await Article.aggregate(filter).exec();
    const dbCatTitles = dbCat.map((cat) => cat.category);
    category = category.filter((cat: string) => dbCatTitles.includes(cat));
    return res.status(200).send(category);
  } catch (error: any) {
    logger.error(error.message);
    res
      .status(HttpStatusCode.InternalServerError)
      .send("Unable to fetch news category");
  }
};

export const getSources = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "newsControllers";
  const logger = loggerFactory(fileName, methodName);

  try {
    const sources = newsSources;
    return res.status(200).send(sources);
  } catch (error: any) {
    // console.log(`error in getAllNewsSources  : ${error.message}`);
    logger.error(error.message);
    res
      .status(HttpStatusCode.InternalServerError)
      .send("Unable to fetch news sources");
  }
};

// Function to fetch articles based on optional filters
export const fetchArticles = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { source, category, page = 1, limit = 100, lang = 'eng', keywords = [] } = req.query;

    const sevenDaysAgo = moment().subtract(1, 'days').format('YYYY-MM-DD');

    const query: any = {
      date: { $gte: sevenDaysAgo },
      lang: lang
    };

    if (source) {
      query.source = source;
    }

    if (category) {
      query.category = category;
    }

    const parsedLimit = parseInt(limit as string, 10) || 100;
    const currentPage = parseInt(page as string, 10);
    const skip = (currentPage - 1) * parsedLimit;


    let batchSkip = 0;
    let hasMore = true;

    let rankedResults: any[] = [];

    if (Array.isArray(keywords) && keywords.length) {
      const words = keywords.flatMap(keyword => {
        if (typeof keyword === 'string') {
          return keyword.split(/\s+/);
        }
        return [];
      });

      //include it in the query filters on title,body,category
      const regexFilterTitle = words.map(word => ({
        title: { $regex: new RegExp(`\\b${word}\\b`, 'i') }
      }));

      const regexFilterBody = words.map(word => ({
        body: { $regex: new RegExp(`\\b${word}\\b`, 'i') }
      }));

      const regexFilterCategory = words.map(word => ({
        category: { $regex: new RegExp(`\\b${word}\\b`, 'i') }
      })); 

      query['$or'] = [...regexFilterTitle,...regexFilterBody, ...regexFilterCategory];

      const batchSize = await Article.countDocuments(query);
      while(hasMore){
        const batch = await Article.find(query)
        .sort({ date: -1 , time: -1})
        .skip(batchSkip)
        .limit(500)
        .lean();

        batchSkip += 500;
        hasMore = batchSkip <= batchSize;
        
        const rankedArticles = batch.map((article) => {
          let relevance = 0;
          words.forEach((word) => {
            const regex = new RegExp("\\b" + word + "\\b", 'gi');
            const titleMatches = (article.title.match(regex) || []).length;
            relevance += titleMatches * 1;
  
            const bodyMatches = (article.body.match(regex) || []).length;
            relevance += bodyMatches * 0.2;
  
            const categoryMatches = (article.category.match(regex) || []).length;
            relevance += categoryMatches * 0.2;
          });
          return { ...article, relevance: relevance }
        });

        rankedResults.push(...rankedArticles);
      }
     
      rankedResults.sort((a, b) => b.relevance - a.relevance);
      
      const paginatedRanked = rankedResults.slice(skip, skip + parsedLimit);
      return res.status(200).json({
        totalPages: Math.ceil(rankedResults.length / parsedLimit),
        currentPage,
        articles: paginatedRanked
      });
    }else{
      const batchSize = await Article.countDocuments(query);
      const paginatedArticles = await Article.find(query)
        .sort({ date: -1, time: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean();

      return res.status(200).json({
        totalPages: Math.ceil(batchSize / parsedLimit),
        currentPage,
        articles: paginatedArticles
      });
    }
  } catch (error: any) {
    console.error("Error fetching articles:", error.message);
    return res
      .status(500)
      .json({ message: "Error fetching articles", error: error.message });
  }
};

// Function to fetch and store news in db
export const fetchAndStoreNewsInDb = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {

    const result = await fetchAndStoreNews();
    // Return the articles as the response
    res.status(200).json("articles updated " + (new Date()));
  } catch (error: any) {
    console.error("Error fetching article:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Function to fetch and store news in db
export const fetchAndStoreHindiNewsInDb = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {

    const result = await fetchAndStoreNews('hin');
    // Return the articles as the response
    res.status(200).json(`articles updated ${new Date()}`);
  } catch (error: any) {
    console.error("Error fetching article:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};


// Function to fetch an article by the ID
export const fetchOneArticle = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { articleId } = req.params;

    /// Fetch article based on the id
    const article = await Article.findOne({ _id: articleId });         // Skip articles based on the page

    // Return the articles as the response
    return res.status(200).json({ article });
  } catch (error: any) {
    console.error("Error fetching article:", error.message);
    return res
      .status(500)
      .json({ message: "Error fetching article", error: error.message });
  }
};
