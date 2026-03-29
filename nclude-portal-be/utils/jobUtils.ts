import fs from "fs";
import path from "path";
import UserInfo, { IUserInfo } from "../models/userInfo";
import loggerFactory from "../middleware/winstonLogger";
import {
  scrapeJobDetails,
  scrapeGovtJobDetails,
  extractText,
} from "../services/jobService";
import Job from "../models/job";
import OpenAI from "openai";

// let openai: OpenAI;

const { OPEN_AI_API_KEY } = process.env;

async function initializeOpenAI() {
  const openaiApiKey = OPEN_AI_API_KEY;
  if (!openaiApiKey) {
    throw new Error("OPEN_AI_API_KEY not found");
  }
  const openai = new OpenAI({ apiKey: openaiApiKey });
  console.log("OpenAI initialized successfully");
  return openai;
}

const fileName = "jobUtils.ts";

export const generateSocCodeForUser = async (userId: string) => {
  const openai = await initializeOpenAI();
  const methodName = "generateSocCodeForUser";
  const logger = loggerFactory(fileName, methodName);

  const MAX_RETRIES = 5; // Maximum number of retry attempts
  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    try {
      attempt++;
      const userInfo = await UserInfo.findOne({ userId: userId });
      if (!userInfo) {
        throw new Error("No User Information with this userId found");
      }
      const prompt1 = `I have a candidate's profile give below:

          summary: ${userInfo.summary},
          skills: ${JSON.stringify(userInfo.skills)},
          education: ${JSON.stringify(userInfo.education)}
          workHistory: ${JSON.stringify(userInfo.workHistory)},
          `;
      const prompt2 = `Based on a candidate's profile data given, I want you to infer the most suitable SOC code (The Standard Occupational Classification Code) for him and a few alternates ,and if certain fields like education or skills etc are null or undefined or empty dont consider them for soc code generation.
      PLEASE NOTE THAT THE RESPONSE FROM YOU MUST NOT CONTAIN ANY OTHER INFORMATION AND MUST STRICTLY FOLLOW THE FORMAT I WILL GIVE , AND THERE IS NO NEED FOR ANY EXPLANATION OF ANYTHING, JUST A JSON.
      Extract it in the exact format as a JSON, and just output that json only and nothing else, dont output any explanation of the code. This should be the output format and nothing else.
      {
        "soc_code" : <The Standard Occupational Classification Code for the candidate>
        "alternate_soc_codes" : < a list of a few soc codes as an array >
      }



      THIS IS VERY VERY IMPORTANT TO UNDERSTAND
      PLEASE NOTE THAT THE RESPONSE FROM YOU MUST NOT CONTAIN ANY OTHER INFORMATION AND MUST STRICTLY FOLLOW THE FORMAT I WILL GIVE , AND THERE IS NO NEED FOR ANY EXPLANATION OF ANYTHING, JUST A JSON.
      `;
      logger.info("started the process of generating the soc codes");
      const soc_codes = await openai.chat.completions.create({
        model: "gpt-4", // or 'gpt-3.5-turbo', depending on your preference and access
        messages: [
          {
            role: "system",
            content: "Assistant is a large language model trained by OpenAI.",
          },
          { role: "user", content: prompt1 + prompt2 },
        ],
      });
      logger.info(
        `soc_codes.data: ${JSON.stringify(
          soc_codes.choices[0].message.content
        )}`
      );

      if (!soc_codes.choices[0].message.content) {
        throw new Error("Error in getting soc codes");
      }
      const user_soc_codes = JSON.parse(soc_codes.choices[0].message.content);
      logger.info("successfully generated user's soc codes:");
      logger.info(user_soc_codes["soc_code"]);
      logger.info(user_soc_codes["alternate_soc_codes"]);

      await UserInfo.findOneAndUpdate(
        { userId: userId },
        {
          SOC: {
            soc_code: user_soc_codes["soc_code"],
            alternate_soc_codes: user_soc_codes["alternate_soc_codes"],
          },
        }
      );

      await userInfo.save();
      logger.info("soc updated sucessfully");
      return;
    } catch (error: any) {
      logger.error(error.message);

      if (attempt >= MAX_RETRIES) {
        logger.error("Maximum retry attempts reached. Failing the operation.");
        throw error; // Rethrow the error if max retries are reached
      }
    }
  }
};

export const generateSocForJobs = async (job: any) => {
  const openai = await initializeOpenAI();
  const methodName = "generateSocForJobs";
  const logger = loggerFactory(fileName, methodName);
  try {
    const prompt = `

        JOB TITLE: ${job.title},

        JOB LOCATION : ${job.location},

        MINIMUM QUALIFICATION  : ${job.minimumQualifications},

        PREFERRED QUALIFICATION : ${job.preferredQualifications}

        JOB DESCRIPTION:  ${job.aboutJob},

        RESPONSIBILITIES : ${job.responsibilities}

        Based on the job description , job title and other things provided above, determine the SOC Code system for this job posting.
        Also give 3 alternate soc codes for this job.
        ALSO determine the MINIMUM number of years of experience required.(Try to read the job description to find minimum years of experience)
        ALSO determine the MINIMUM required educational qualification. Don't consider preferred requirements, only essential educational requirements if no education is essential return null.
        ALSO determine the nature of this job if it's remote / hybrid / in-person.(try to fetch job location if it exist this means it is in-person else if there is none remote, also it may be given in job description if the job is hybrid)
        Output format : {
          "soc_code" : <The Standard Occupational Classification Code for the job listing based on the job description and job title provided below>,
          "alternate1":<An alternative soc code for this job>,
          "alternate2" :<A second alternative soc code for this job>,
          "alternate3": <A third alternative soc code for this job>,
          "work_experience": <integer value denoting number of years of experience if there's a requirement>,
          "required_education": < "graduate"/"high_school"/"associates"/"bachelors"/"postgraduate"/"phd"/"diploma"/"masters"/"mba"/null>,
          "job_nature" :< "remote"/ "on-site"/ "hybrid">
        }
        Now Only output the json, in the exact same format, no other text whatsoever!!
        No explanation is needed. Just the keys and values!!`;

    let result;

    logger.info("staring openai api request....");
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "Assistant is a large language model trained by OpenAI.",
        },
        { role: "user", content: prompt },
      ],
    });
    logger.info("finished the api request...");
    if (!response.choices[0].message.content) {
      throw new Error("Error in getting soc codes");
    }

    result = JSON.parse(response.choices[0].message.content.toLowerCase());

    logger.info(JSON.stringify(result));
    return result;
  } catch (error: any) {
    console.log(error);
  }
};

export const getJobData = async () => {
  try {
  } catch (error: any) {
    console.log(error.message);
  }
};

export const updateJobsInDb = async (jobLink: string) => {
  const methodName = "updateJobsInDb";
  const logger = loggerFactory(fileName, methodName);
  try {
    const details = await scrapeJobDetails(jobLink);

    const resp = await generateSocForJobs(details);

    const alternate_soc_codes = [];
    alternate_soc_codes.push(resp.alternate1, resp.alternate2, resp.alternate3);

    const job = new Job({
      company: details.company,
      title: details.title,
      address: details.location,
      jobDetailLink: jobLink,
      job_nature: resp.job_nature,
      work_experience: resp.work_experience,
      required_education: resp.required_education,
      SOC: {
        soc_code: resp.soc_code,
        alternate_soc_codes: alternate_soc_codes,
      },
      minQualification: details.minimumQualifications,
      prefQualification: details.preferredQualifications,
      resposibilites: details.responsibilities,
      aboutJob: details.aboutJob,
      job_category: "corporate_job",
    });
    const newJob = await job.save();
    logger.info("New job updated in db");
  } catch (error: any) {
    logger.info(error.message);
  }
};

export async function updateGovtJobsInDb() {
  const methodName = "updateGovtJobsInDb";
  const logger = loggerFactory(fileName, methodName);
  try {
    const downloadsDir = path.join(__dirname, "..", "downloads");
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir);
    }

    const NEWS_URL = process.env.GOVT_NEWS_PORTAL_URL!;

    const pdfLinks = await scrapeGovtJobDetails(NEWS_URL, downloadsDir);

    for (const pdfLink of pdfLinks) {
      const job = await Job.findOne({ jobDetailLink: pdfLink });
      if (!job) {
        const fileName = path.basename(pdfLink);
        const filePath = path.join(downloadsDir, fileName);

        if (!fs.existsSync(filePath)) {
          continue;
        }

        try {
          let response = await extractText(fileName, filePath);

          let jsonResponse: any[] = JSON.parse(response);
          if (jsonResponse.length > 0) {
            //save first one as job link is unique
            const jobDetail = jsonResponse[0];
            if (Array.isArray(jobDetail.minQualification)) {
              jobDetail.minQualification = jobDetail.minQualification.join(",");
            }
            if (Array.isArray(jobDetail.required_education)) {
              jobDetail.required_education =
                jobDetail.required_education.join(",");
            }
            if (Array.isArray(jobDetail.title)) {
              jobDetail.title = jobDetail.title.join(",");
            } else if (!jobDetail.title) {
              jobDetail.title = jobDetail.company;
            }
            if (Array.isArray(jobDetail.aboutJob)) {
              console.log("The aboutjob field is an array.");
              const isSimpleArray = jobDetail.aboutJob.every(
                (item: any) => typeof item === "string"
              );
              if (isSimpleArray) {
                jobDetail.aboutJob = jobDetail.aboutJob.join(",");
              } else {
                const result = Object.entries(jobDetail.aboutJob).map(
                  ([key, value]) => {
                    if (typeof value === "object") {
                      const keys = Object.keys(value as any);

                      const values = keys.map((k: any) => {
                        return `${k}: ${(value as any)[k]}`;
                      });
                      return values.join(", ");
                    }
                  }
                );
                jobDetail.aboutJob = result.join(", ");
              }
            } else if (
              typeof jobDetail.aboutJob === "object" &&
              jobDetail.aboutJob !== null
            ) {
              const keys = Object.keys(jobDetail.aboutJob);
              const values = keys.map((k) => {
                return `${k}: ${jobDetail.aboutJob[k]}`;
              });
              jobDetail.aboutJob = values.join(", ");
            }
            if (Array.isArray(jobDetail.prefQualification)) {
              jobDetail.prefQualification =
                jobDetail.prefQualification.join(",");
            }
            if (Array.isArray(jobDetail.jobuid)) {
              jobDetail.jobuid = jobDetail.jobuid.join(",");
            }
            if (Array.isArray(jobDetail.work_experience)) {
              jobDetail.work_experience = jobDetail.work_experience.join(",");
            }
            if (Array.isArray(jobDetail.resposibilites)) {
              jobDetail.resposibilites = jobDetail.resposibilites.join(",");
            }
            jobDetail.jobDetailLink = pdfLink;
            jobDetail.job_category = "government_job";

            const resp = await generateSocForJobs({
              title: jobDetail.title,
              location: "",
              minimumQualifications: jobDetail.minQualification,
              preferredQualifications: jobDetail.prefQualification,
              aboutJob: jobDetail.aboutJob,
              responsibilities: jobDetail.resposibilites,
              company: jobDetail.company,
            });

            const alternate_soc_codes = [];
            if (resp) {
              alternate_soc_codes.push(
                resp.alternate1,
                resp.alternate2,
                resp.alternate3
              );

              jobDetail.SOC = {
                soc_code: resp.soc_code,
                alternate_soc_codes: alternate_soc_codes,
              };
            }

            const newJob = new Job(jobDetail);

            await newJob.save();
          }
        } catch (errJobParse) {
          console.error("Error extracting government jobs:", errJobParse);
        }
      } else {
        console.log(`${pdfLink} exists in db`);
      }
    }
  } catch (error) {
    console.error("Error extracting government jobs:", error);
  }
}
