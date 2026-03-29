import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { fetchArticles, getCategory,getSources, fetchOneArticle, fetchAndStoreNewsInDb, fetchAndStoreHindiNewsInDb } from '../controller/newsController';

const newsRouter = express.Router();


/**
 * @openapi
 * /api/news/news-category:
 *   get:
 *     tags:
 *       - News
 *     summary: Retrieve the news category by source
 *     description: Fetches the news category based on the provided source query parameter.
 *     parameters:
 *       - in: query
 *         name: source
 *         required: true
 *         description: The news source to fetch the category for (e.g., "bbc", "cnn").
 *         schema:
 *           type: string
 *           example: "bbc"
 *     responses:
 *       '200':
 *         description: The news category for the given source.
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: "Sports"
 *       '500':
 *         description: Unable to fetch news category.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Unable to fetch news category"
 */
newsRouter.get('/news-category',getCategory);


/**
 * @openapi
 * /api/news/news-sources:
 *   get:
 *     tags:
 *       - News
 *     summary: Retrieve available news sources
 *     description: Fetches a list of predefined news sources.
 *     responses:
 *       '200':
 *         description: A list of available news sources.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: string
 *       '500':
 *         description: Unable to fetch news sources.
 */
newsRouter.get('/news-sources',getSources);

/**
 * @openapi
 * /api/news/get-latest-news:
 *   get:
 *     tags:
 *       - News
 *     summary: Retrieve articles with optional filters and pagination
 *     description: Fetches articles for the current date, with optional filters like source, category, and pagination. The number of articles is limited to 100 per page.
 *     parameters:
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *         required: false
 *         description: The source of the articles (e.g., "bbc", "cnn").
 *         example: "bbc"
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         required: false
 *         description: The category of the articles (e.g., "sports", "technology").
 *         example: "sports"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         required: false
 *         description: The page number for pagination (defaults to 1).
 *         example: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *         required: false
 *         description: The number of articles per page (defaults to 100). Maximum allowed is 100.
 *         example: 50
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *           default: "eng"
 *         required: false
 *         description: the language of the articles fetched
 *         example: "hin"
 *     responses:
 *       '200':
 *         description: A list of articles based on the applied filters, limited to 100 per page.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                     description: The unique ID of the article.
 *                     example: "614c1b4f8c1c1a3b9f6f1f4c"
 *                   title:
 *                     type: string
 *                     description: The title of the article.
 *                     example: "Breaking News: Major Sports Event Happens!"
 *                   body:
 *                     type: string
 *                     description: The content of the article.
 *                     example: "The details of the event are..."
 *                   url:
 *                     type: string
 *                     description: The URL of the article.
 *                     example: "https://www.example.com/sports-news"
 *                   date:
 *                     type: string
 *                     description: The publication date of the article.
 *                     example: "2023-10-01"
 *                   time:
 *                     type: string
 *                     description: The publication time of the article.
 *                     example: "12:34:56"
 *                   source:
 *                     type: string
 *                     description: The source of the article.
 *                     example: "bbc"
 *                   category:
 *                     type: string
 *                     description: The category of the article.
 *                     example: "sports"
 *                   index:
 *                     type: integer
 *                     description: The index of the article used for sorting.
 *                     example: 1
 *       '500':
 *         description: Error fetching articles from the database.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: Error message.
 *                   example: "Error fetching articles"
 *                 error:
 *                   type: string
 *                   description: Detailed error information.
 *                   example: "Database connection failed"
 */
newsRouter.get('/get-latest-news',fetchArticles);

/**
 * @openapi
 * /api/news/get-news-article/{articleId}:
 *   get:
 *     tags:
 *       - News
 *     summary: Retrieve one article
 *     description: Fetches a single article by the id.
 *     parameters:
 *       - in: path
 *         name: articleId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the article.
 *         example: "671f6ed6f9f81543221555d3"
 *     responses:
 *       '200':
 *         description: Article details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                   _id:
 *                     type: string
 *                     description: The unique ID of the article.
 *                     example: "614c1b4f8c1c1a3b9f6f1f4c"
 *                   title:
 *                     type: string
 *                     description: The title of the article.
 *                     example: "Breaking News: Major Sports Event Happens!"
 *                   body:
 *                     type: string
 *                     description: The content of the article.
 *                     example: "The details of the event are..."
 *                   url:
 *                     type: string
 *                     description: The URL of the article.
 *                     example: "https://www.example.com/sports-news"
 *                   date:
 *                     type: string
 *                     description: The publication date of the article.
 *                     example: "2023-10-01"
 *                   time:
 *                     type: string
 *                     description: The publication time of the article.
 *                     example: "12:34:56"
 *                   source:
 *                     type: string
 *                     description: The source of the article.
 *                     example: "bbc"
 *                   category:
 *                     type: string
 *                     description: The category of the article.
 *                     example: "sports"
 *                   index:
 *                     type: integer
 *                     description: The index of the article used for sorting.
 *                     example: 1
 *       '500':
 *         description: Error fetching article from the database.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: Error message.
 *                   example: "Error fetching article"
 *                 error:
 *                   type: string
 *                   description: Detailed error information.
 *                   example: "Database connection failed"
 */
newsRouter.get('/get-news-article/:articleId',fetchOneArticle);

/**
 * @openapi
 * /api/news/fetch_and_store_news_in_db:
 *   get:
 *     tags:
 *       - News
 *     summary: Fetch and store news articles in the database
 *     description: Fetches the latest news articles from an external source and stores them in the database, returning a confirmation message on success.
 *     responses:
 *       '200':
 *         description: News articles were successfully fetched and stored in the database.
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: "articles updated"
 *       '500':
 *         description: Error occurred while fetching or storing news articles.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Indicates whether the operation was successful.
 *                   example: false
 *                 message:
 *                   type: string
 *                   description: Error message explaining the failure.
 *                   example: "Error fetching article: Unable to connect to news API."
 */
newsRouter.get('/fetch_and_store_news_in_db',fetchAndStoreNewsInDb);

/**
 * @openapi
 * /api/news/fetch_and_store_news_in_db/hindi:
 *   get:
 *     tags:
 *       - News
 *     summary: Fetch and store news articles in the database
 *     description: Fetches the latest news articles from an external source and stores them in the database, returning a confirmation message on success.
 *     responses:
 *       '200':
 *         description: News articles were successfully fetched and stored in the database.
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: "articles updated"
 *       '500':
 *         description: Error occurred while fetching or storing news articles.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Indicates whether the operation was successful.
 *                   example: false
 *                 message:
 *                   type: string
 *                   description: Error message explaining the failure.
 *                   example: "Error fetching article: Unable to connect to news API."
 */
newsRouter.get('/fetch_and_store_news_in_db/hindi',fetchAndStoreHindiNewsInDb);

export default newsRouter;