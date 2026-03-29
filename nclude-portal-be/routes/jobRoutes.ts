import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { applyJobController, getAllJobsController, getAllRecommendedJobsController, extractGovtJobsController, fetchOneJob, getAllJobsrelevanceController } from '../controller/jobControllers';
import { extractJobUrls } from '../services/jobService';

const jobRouter = express.Router();

/**
 * @openapi
 * /api/jobs/allJobs:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Get all jobs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: job_category
 *         description: "the category of job govt/corporate"
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         description: "Number of complaints per page"
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: page
 *         description: "Page number"
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   title:
 *                     type: string
 *                   description:
 *                     type: string
 *                   company:
 *                     type: string
 *                   location:
 *                     type: string
 *                   salary:
 *                     type: string
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '404':
 *         description: Not Found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Jobs Not found
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Internal server error
 */
jobRouter.get("/allJobs",authenticateToken,getAllJobsrelevanceController);


/**
 * @openapi
 * /api/jobs/allJobs/recommended:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Get recommended jobs
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                   title:
 *                     type: string
 *                   SOC:
 *                     type: object
 *                     properties:
 *                       soc_code:
 *                         type: string
 *                       alternate_soc_codes:
 *                         type: array
 *                         items:
 *                           type: string
 *                   matchLevel:
 *                     type: integer
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '404':
 *         description: Jobs Not Found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Jobs Not Found
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Internal server error
 */
jobRouter.get("/allJobs/recommended",authenticateToken,getAllRecommendedJobsController);


/**
 * @openapi
 * /api/jobs/allJobs/recommended/{category}:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Get recommended jobs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: category
 *         required: true
 *         schema:
 *           type: string
 *         description: category of the job, all or government_job or corporate_job
 *     responses:
 *       '200':
 *         description: Successful operation
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                   title:
 *                     type: string
 *                   SOC:
 *                     type: object
 *                     properties:
 *                       soc_code:
 *                         type: string
 *                       alternate_soc_codes:
 *                         type: array
 *                         items:
 *                           type: string
 *                   matchLevel:
 *                     type: integer
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '404':
 *         description: Jobs Not Found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Jobs Not Found
 *       '500':
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Internal server error
 */
jobRouter.get("/allJobs/recommended/:category",authenticateToken,getAllRecommendedJobsController);


/**
 * @openapi
 * /api/jobs/apply/{jobId}:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Apply for a job
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the job to apply for
 *     responses:
 *       '200':
 *         description: Applied successfully for this job!
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Applied successfully for this job!
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '404':
 *         description: Job Not found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Job Not found
 *       '500':
 *         description: Unable to apply for this job
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Unable to apply for this job
 */
jobRouter.get("/apply/:jobId",authenticateToken,applyJobController);

/**
 * @openapi
 * /api/jobs/get_govt_employment_news:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Extract jobs from government website
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: 
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '404':
 *         description: Job Not found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Job Not found
 *       '500':
 *         description: Unable to extract information
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Unable to extract information
 */
jobRouter.get("/get_govt_employment_news",extractGovtJobsController);

/**
 * @openapi
 * /api/jobs/get_corporate_jobs:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Extract jobs from google careers website
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: 
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *       '401':
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Unauthorized
 *       '403':
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token can't be verified
 *       '404':
 *         description: Job Not found
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Job Not found
 *       '500':
 *         description: Unable to extract information
 *         content:
 *           application/json:
 *             schema:
 *               type: string
 *               example: Unable to extract information
 */
jobRouter.get("/get_corporate_jobs",extractJobUrls);

/**
 * @openapi
 * /api/jobs/get-job/{jobId}:
 *   get:
 *     tags:
 *       - Jobs
 *     summary: Retrieve one job
 *     description: Fetches a single job by the id.
 *     parameters:
 *       - in: path
 *         name: jobId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the job.
 *         example: "671f6ed6f9f81543221555d3"
 *     responses:
 *       '200':
 *         description: Job details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                   _id:
 *                     type: string
 *                     description: The unique ID of the job.
 *                     example: "614c1b4f8c1c1a3b9f6f1f4c"
 *                   title:
 *                     type: string
 *                     description: The title of the job.
 *                     example: "Breaking News: Major Sports Event Happens!"
 *                   description:
 *                     type: string
 *                     description: The content of the job.
 *                     example: "The details of the event are..."
 *                   company:
 *                     type: string
 *                   job_category:
 *                     type: string
 *                     description: The category of the job.
 *       '500':
 *         description: Error fetching job from the database.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: Error message.
 *                   example: "Error fetching job"
 *                 error:
 *                   type: string
 *                   description: Detailed error information.
 *                   example: "Database connection failed"
 */
jobRouter.get('/get-job/:jobId',fetchOneJob);

export default jobRouter;