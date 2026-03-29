import puppeteer, { Browser } from "puppeteer";
import cheerio from "cheerio";
import { getEventListeners } from "events";
import Job from "../models/job";
import { updateJobsInDb } from "../utils/jobUtils";

export interface Job {
  issuedDate: string;
  organization: string;
  post: string;
  methodOfAppointment: string;
  lastDate: string;
}
import { Page } from "puppeteer";
// import cheerio from 'cheerio';
import axios from "axios";
import fs from "fs";
import path from "path";
import https from "https";
import FormData from "form-data";
import OpenAI from "openai";
// import Job from '../models/job';

// export interface Job {
//   issuedDate: string;
//   organization: string;
//   post: string;
//   methodOfAppointment: string;
//   lastDate: string;
// }

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000; // in milliseconds

const { OPEN_AI_API_KEY } = process.env;

// const openaiApiKey = OPEN_AI_API_KEY;
// const openai = new OpenAI({ apiKey: openaiApiKey });
// let openai: OpenAI;

async function initializeOpenAI() {
  const openaiApiKey = OPEN_AI_API_KEY;
  if (!openaiApiKey) {
    throw new Error("OPEN_AI_API_KEY not found");
  }
  const openai = new OpenAI({ apiKey: openaiApiKey });
  console.log("OpenAI initialized successfully");
  return openai;
}

export async function scrapeJobDetails(url: string) {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle2" });

  const jobDetails = await page.evaluate(() => {
    const getTitle = () =>
      document.querySelector("h2.p1N2lc")?.textContent?.trim() || "";
    const getLocation = () =>
      document.querySelector("span.r0wTof")?.textContent?.trim() || "";

    const getSectionText = (headerText: string) => {
      const header = Array.from(document.querySelectorAll("h2, h3")).find((h) =>
        h.textContent?.includes(headerText)
      );
      if (header) {
        let content = "";
        let nextElement = header.nextElementSibling;
        while (
          nextElement &&
          nextElement.tagName !== "H2" &&
          nextElement.tagName !== "H3"
        ) {
          content += nextElement.textContent?.trim() + "\n";
          nextElement = nextElement.nextElementSibling;
        }
        return content.trim();
      }
      return "";
    };

    return {
      title: getTitle(),
      location: getLocation(),
      minimumQualifications: getSectionText("Minimum qualifications"),
      preferredQualifications: getSectionText("Preferred qualifications"),
      aboutJob: getSectionText("About the job"),
      responsibilities: getSectionText("Responsibilities"),
      company: "google",
    };
  });

  await browser.close();
  return jobDetails;
}

export async function extractJobUrls() {
  try {
    let currPage = 1;
    let allJobUrls: any[] = []; // Array to store all job URLs
    let pageFound = true;

    // Initialize the browser once
    const browser: Browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    while (pageFound) {
      // console.log("Current page:", currPage);

      const NEWS_URL = `https://www.google.com/about/careers/applications/jobs/results?location=India&page=${currPage}`;
      const page = await browser.newPage();
      await page.goto(NEWS_URL, { waitUntil: "networkidle2" });

      const scriptsContent: string[] = await page.evaluate(() => {
        const scripts = Array.from(
          document.querySelectorAll<HTMLAnchorElement>(
            ".WpHeLc.VfPpkd-mRLv6.VfPpkd-RLmnJb"
          )
        );
        return scripts.map((script) => script.href);
      });

      // console.log("Scripts content:", scriptsContent);

      // Add URLs from this page to the allJobUrls array
      allJobUrls.push(...scriptsContent);

      currPage++;
      if (scriptsContent.length === 0) {
        pageFound = false; // End the loop if no URLs are found
      }

      await page.close(); // Close the page after each iteration
    }

    // Close the browser after all pages have been processed
    await browser.close();

    allJobUrls = allJobUrls.map((url) => {
      const queryIndex = url.indexOf("?");
      return queryIndex === -1 ? url : url.substring(0, queryIndex);
    });
    // console.log("All Job URLs:", allJobUrls);
    const jobsInDb: any = await Job.find({}, { jobDetailLink: 1, _id: 0 });
    const existingJobUrls = jobsInDb.map(
      (job: { jobDetailLink: any }) => job.jobDetailLink
    );
    // console.log("existing urls",existingJobUrls);

    //filter new jobs
    const newJobUrls = allJobUrls.filter(
      (url) => !existingJobUrls.includes(url)
    );
    // console.log("new urls",newJobUrls);
    // console.log("alljob len existingjob len newjob len",allJobUrls.length, existingJobUrls.length, newJobUrls.length);

    for (const url of newJobUrls) {
      await updateJobsInDb(url);
      // console.log(`Updated job in DB for URL: ${url}`);
      await delay(10000);
    }
  } catch (error) {
    console.error("Error extracting employment news:", error);
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
export async function scrapeGovtJobDetails(url: string, downloadsDir: string) {
  try {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();

    await page.goto(url, { waitUntil: "networkidle2" });

    const pdfLinks = await page.evaluate(() => {
      return Array.from(
        document.querySelectorAll(
          '#ContentPlaceHolder1_RepEditorial a[href$=".pdf"]'
        )
      ).map((link: any) => link.href);
    });

    await downloadFiles(pdfLinks, page, downloadsDir);
    await browser.close();
    return pdfLinks;
  } catch (error) {
    console.error("Error extracting employment news:", error);
  }
  return [];
}

export async function downloadFiles(
  pdfLinks: string[],
  page: Page,
  downloadsDir: string
) {
  for (const pdfLink of pdfLinks) {
    const viewSource = await page.goto(pdfLink, { waitUntil: "networkidle2" });

    // Check if the response is successful
    if (viewSource!.ok()) {
      const fileName = path.basename(pdfLink);
      const filePath = path.join(downloadsDir, fileName);

      const filesPromiseArray: Promise<void>[] = [
        new Promise<void>(async (resolve, reject) => {
          try {
            const response = await axios({
              url: pdfLink,
              method: "GET",
              responseType: "stream",
            });

            const file = fs.createWriteStream(filePath);
            response.data.pipe(file);

            file.on("finish", resolve);
            file.on("error", reject);
          } catch (error) {
            reject(error);
          }
        }),
      ];

      try {
        await Promise.all(filesPromiseArray);
      } catch (err) {
        console.log("There was an error downloading one of the files", err);
      }
    } else {
      console.log(
        `Failed to download: ${pdfLink} (Status: ${viewSource!.status()})`
      );
    }
  }
}

export async function extractText(fileName: string, filePath: string) {
  const appId = process.env.MATHPIX_APP_ID!;
  const appKey = process.env.MATHPIX_APP_SECRET!;

  const url = process.env.MATHPIX_SUBMIT!;

  const formData = new FormData();
  formData.append("file", fs.createReadStream(filePath));
  formData.append(
    "options_json",
    JSON.stringify({
      conversion_formats: {
        docx: true,
      },
      rm_spaces: true,
    })
  );

  const headers = {
    app_id: appId,
    app_key: appKey,
    ...formData.getHeaders(),
  };

  try {
    const response = await axios.post(url, formData, { headers });

    let statusComplete = false;

    const uploadId = response.data.pdf_id;
    do {
      statusComplete = await checkExtractionStatus(uploadId);
      setTimeout(() => {
        console.log(`checking completion status for ${uploadId}`);
      }, 3000);
    } while (!statusComplete);

    const jsonFileName = await downloadConvertedFile(uploadId);

    //extract json text
    const jsonText = await getTextFromJSON(jsonFileName);

    const formattedData = await getFormattedJobDataFromGPT(jsonText);

    if (formattedData != null) {
      return formattedData;
    }
  } catch (error: any) {
    console.log("extract text err", error.response);
  }
  return "";
}

async function checkExtractionStatus(uploadId: string) {
  const appId = process.env.MATHPIX_APP_ID!;
  const appKey = process.env.MATHPIX_APP_SECRET!;

  const headers = {
    app_id: appId,
    app_key: appKey,
  };
  const url = `${process.env.MATHPIX_STATUS!}/${uploadId}`;

  try {
    const response = await axios.get(url, { headers });

    if (
      response.data.status === "completed" &&
      response.data.conversion_status.docx.status === "completed"
    ) {
      return true;
    }
  } catch (error: any) {
    console.log("extract text err", error.response);
  }
  return false;
}

async function downloadConvertedFile(uploadId: string) {
  const docxOutputDir = path.join(__dirname, "..", "downloads", "docx_output");
  if (!fs.existsSync(docxOutputDir)) {
    fs.mkdirSync(docxOutputDir);
  }

  const appId = process.env.MATHPIX_APP_ID!;
  const appKey = process.env.MATHPIX_APP_SECRET!;

  const url = `${process.env.MATHPIX_SUBMIT!}/${uploadId}.lines.json`;

  const headers = {
    app_id: appId,
    app_key: appKey,
  };

  try {
    const response = await axios.get(url, { headers });

    const jsonData = JSON.stringify(response.data, null, 2);
    const fileName = path.join(docxOutputDir, `${uploadId}_response.json`);
    try {
      await fs.promises.writeFile(fileName, jsonData);

      return fileName;
    } catch (writeErr) {
      console.error("Error writing to file:", writeErr);
    }
  } catch (error: any) {
    console.log("extract text err", error.response);
  }
  return "";
}

async function getTextFromJSON(fileName: string) {
  try {
    const noop = () => {};
    const data: any = await fs.promises.readFile(fileName);
    const jsonData = JSON.parse(data);
    let jobData = jsonData.pages
      .map((page: any) => {
        return page.lines.map((line: any) => {
          return line.text;
        });
      })
      .flat()
      .join(",");
    return jobData;
  } catch (parseError) {
    console.error("Error parsing JSON:", parseError);
    return false;
  }
}

async function getFormattedJobDataFromGPT(jobText: string) {
  const openai = await initializeOpenAI();
  try {
    const prompt = `The raw text extracted from a job offer is given below, parse it and Extract the following information from it in the exact format as a JSON
Extract information for seats reserved for people with disabilities and provide the information in the JSON output format as given below.
Don't infer any information for most fields, result empty values if the information is not explicitly provided in the resume unless for specific fields as mentioned below. Do not give any other text except the json no headers etc nothing just the direct json. Output the json as an array.
    "company" : <name of the employer> ,
    "title" : <job title as provided by the employer>,
    "address" : <address of the employer> ,
    "job_nature" : <nature of the job as specified by the employer otherwise set as on-site> ,
    "jobDetailLink" : <the website of the employer> ,
    "work_experience": <the required qualification to apply for the job as specified by the employer> ,
    "required_education": <the required education to apply for the job as specified by the employer> ,
    "minQualification": <minimum qualification to apply for the job as specified by the emplyoer> ,
    "prefQualification": <preferred qualification to apply for the job as specified by the emplyoer> ,
    "resposibilites": <job responsibilities as specified by the employer>,
    "jobuid" : <job post id or the file id of the job> ,
    "aboutJob": <array of the posts and the number of seats vacant>,
    "pwd_details": <information related to reserved seats for person with disabilities>
    JOB RAW TEXT - ${jobText}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4", // or 'gpt-3.5-turbo', depending on your preference and access
      messages: [
        // { role: 'system', content: 'Assistant is a large language model trained by OpenAI.' },
        { role: "user", content: prompt },
      ],
    });

    // Extract and return the response content
    return response.choices[0].message.content;
  } catch (error) {
    console.error("Error extracting information:", error);
    throw error;
  }
}
