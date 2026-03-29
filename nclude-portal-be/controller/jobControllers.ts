import { Response } from "express";
import { AuthenticatedRequest } from "./userControllers";
import loggerFactory from "../middleware/winstonLogger";
import Job from "../models/job";
import { HttpStatusCode } from "axios";
import { recommendationAlgo } from "../services/recommendationAlgo";
import UserInfo from "../models/userInfo";
import UserJob from "../models/userJob";
import { http } from "winston";
import { updateGovtJobsInDb } from "../utils/jobUtils";

const fileName = 'jobControllers.ts';

export const getAllJobsController = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "getAllJobsController";
  const logger = loggerFactory(fileName, methodName);
  const limit = parseInt(req.query.limit as string || '10');
  const page = parseInt(req.query.page as string || '1');
  const jobCategory = req.query.job_category as string; // Get the job_category from query parameters
  try {
    const query: any = {};
    if (jobCategory && jobCategory != 'all') {
      query.job_category = jobCategory; // Add the job_category filter if provided
    }
    const totalJobCount = await Job.countDocuments(query);

    const totalPages = Math.ceil(totalJobCount / limit);

    const jobs = await Job
      .find(query)
      .sort({ createdAt: -1 })
      .skip((totalPages - page) * limit)
      .limit(limit);

    res.status(HttpStatusCode.Ok).json({
      jobs,
      totalJobCount
    });
  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.NotFound).send("Jobs Not found");
  }
}


export const getAllRecommendedJobsController = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "getAllRecommendedJobsController";
  const logger = loggerFactory(fileName, methodName);
  // const limit = parseInt(req.query.limit as string || '10');  
  // const page = parseInt(req.query.page as string || '1'); 
  try {
    let { category } = req.params;

    const query: any = {};
    if (category && category !== 'all') {
      query.job_category = category; // Add the job_category filter if provided
    }

    const jobs = await Job.find(query);
    const userId = req.user?.id;
    const userInfo = await UserInfo.findOne({ userId: userId });
    if (!userInfo) {
      return res.status(404).send({ message: "User information not found" });
    }
    const resp = await recommendationAlgo(userInfo, jobs);
    const response = resp.slice(0, 10);
    res.status(200).send(response);
  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.NotFound).send("Jobs Not found");
  }
}


export const applyJobController = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "applyJobController";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { jobId } = req.params;
    const userId = req.user?.id;
    const job = await Job.findOne({ _id: jobId });
    if (!job) {
      return res.status(HttpStatusCode.NotFound).send("Job Not found");
    }
    const userJob = await UserJob.findOne({ userId: userId, jobId: jobId });
    if (!userJob) {
      const newUserJob = new UserJob({
        userId: userId,
        jobId: jobId,
        applied: true
      });
      newUserJob.save();
    } else {
      userJob.applied = true;
      userJob.saved = false;
      userJob.save();
    }

    return res.status(HttpStatusCode.Ok).send("Applied successfully for this job!");

  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.InternalServerError).send("Unable to apply for this job");
  }
}

export const extractGovtJobsController = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "extractGovtJobsController";
  const logger = loggerFactory(fileName, methodName);
  try {
    await updateGovtJobsInDb();
    return res.status(HttpStatusCode.Ok).send("All Jobs scraped from government website");
  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.NotFound).send("Jobs Not found");
  }
}

export const fetchOneJob = async (
  req: AuthenticatedRequest,
  res: Response
) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findOne({ _id: jobId });

    return res.status(200).json({ job });
  } catch (error: any) {
    console.error("Error fetching job:", error.message);
    return res
      .status(500)
      .json({ message: "Error fetching job", error: error.message });
  }
};

export const getAllJobsrelevanceController = async (req: AuthenticatedRequest, res: Response) => {
  const methodName = "getAllJobsController";
  const logger = loggerFactory(fileName, methodName);
  const limit = parseInt(req.query.limit as string || '10');
  const page = parseInt(req.query.page as string || '1');

  const jobCategory = req.query.job_category as string;
  const keywords = req.query.keywords || [];

  const title = req.query.title || '';
  const location = req.query.location || '';
  const company = req.query.company || '';

  try {
    const query: any = {};
    if (jobCategory && jobCategory !== 'all') {
      query.job_category = jobCategory;
    }
    if (title) {
      query.title = { $regex: new RegExp(`\\b${title}\\b`, 'i')};
    }
    if (location) {
      query.address = { $regex: new RegExp(`\\b${location}\\b`, 'i')};
    }
    if (company) {
      query.company = { $regex: new RegExp(`\\b${company}\\b`, 'i')};
    }

    const allJobs = await Job.find(query);

    // If keywords are provided
    if (Array.isArray(keywords) && keywords.length) {
      const words = keywords.flatMap(keyword => {
        if (typeof keyword === 'string') {
          return keyword.split(/\s/);
        }
        return [];
      });

      const rankedJobs = allJobs.map((job) => {
        let relevance = 0;

        words.forEach((word) => {
          const regex = new RegExp("\\b" + word + "\\b", 'gi');

          const titleMatches = (job.title.match(regex) || []).length;
          const bodyMatches = (job.aboutJob?.match(regex) || []).length;
          const categoryMatches = (job.job_category?.match(regex) || []).length;
          const addressMatches = (job.address?.match(regex) || []).length;

          relevance = titleMatches * 1;
          relevance = addressMatches * 1;
          relevance = bodyMatches * 0.5;
          relevance = categoryMatches * 0.2;
        });

        return {
          ...job.toObject(),
          relevance
        };
      });

      const filteredAndSortedJobs = rankedJobs
        .filter((job) => job.relevance > 0)
        .sort((a, b) => b.relevance - a.relevance);

      return res.status(200).json({
        jobs: filteredAndSortedJobs,
        totalJobCount: filteredAndSortedJobs.length
      });
    }

    // Only if no keywords at all — return paginated, shuffled jobs
    const shuffledJobs = allJobs
      .map(job => ({ job, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ job }) => job);

    const totalJobCount = shuffledJobs.length;
    const startIndex = (page - 1) * limit;
    const paginatedJobs = shuffledJobs.slice(startIndex, startIndex + limit);

    return res.status(HttpStatusCode.Ok).json({
      jobs: paginatedJobs,
      totalJobCount
    });

  } catch (error: any) {
    logger.error(error.message);
    res.status(HttpStatusCode.NotFound).send("Jobs Not found");
  }
};




