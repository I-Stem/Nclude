import AWS from "aws-sdk";
import fs from "fs/promises";
import path from "path";
import Book from "../models/book";

const { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } = process.env;

// Configure AWS
async function update() {
  AWS.config.update({
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
    region: "us-west-2",
  });
  const s3 = new AWS.S3();
  // Perform S3 operations here.
}
update().catch((err) => console.error(err));

const sourceS3 = new AWS.S3();
const destinationS3 = new AWS.S3({
  accessKeyId: process.env.AWS_DEST_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_DEST_SECRET_ACCESS_KEY,
  region: process.env.AWS_DEST_REGION || "us-west-2",
});

const sourceBucket = "documents.istemai.com";
const localDownloadPath = path.join(__dirname, "istem-data");
const destinationBucket = "documents.istemai.com-v2";

async function downloadFromS3(bucket: string, key: string, destPath: string) {
  const filePath = path.join(destPath, key);
  if (key.endsWith("/")) {
    console.log(`Ensuring directory for placeholder: ${key}`);
    try {
      await fs.mkdir(filePath, { recursive: true });
    } catch (err) {
      console.error(`Error creating directory for ${key}: ${err}`);
    }
    return null; // No file to download or upload
  }

  try {
    const params = { Bucket: bucket, Key: key };
    const data: any = await sourceS3.getObject(params).promise();
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, data.Body);
    const encodedObjectKey = key.split(" ").join("+");
    const oldUrl = `https://${bucket}.s3.amazonaws.com/${encodedObjectKey}`;

    // console.log(`Downloaded ${data.Location}`);

    return { filePath, oldUrl, contentType: data.ContentType };
  } catch (err) {
    console.error(`Error downloading ${key}: ${err}`);
    return null; // Return null on error to skip upload
  }
}

async function uploadToS3(
  bucket: string,
  key: string,
  filePath: string,
  contentType: string
) {
  try {
    const fileContent = await fs.readFile(filePath);
    const params = {
      Bucket: bucket,
      Key: key,
      Body: fileContent,
      ContentType: contentType,
      ACL: "public-read",
    };

    const data = await destinationS3.upload(params).promise();
    console.log(`Uploaded ${data.Location}`);

    // Delete the file from the local disk after successful upload
    await fs.unlink(filePath);
    console.log(`Deleted ${filePath} from local disk.`);
    return data.Location;
  } catch (err) {
    console.error(`Error uploading ${key}: ${err}`);
    // No need to delete the file if upload failed; it might need to be retried
  }
}

async function updateDocumentUrl(oldUrl: string, newUrl: string) {
  try {
    console.log(`
        ##############################
        oldUrl : ${oldUrl}
        ---------------------------------
        newUrl : ${newUrl}
        ##############################
        `);

    const documents = await Book.find({ "formats.url": oldUrl });
    console.log("document after find from oldUrl : ");
    console.log(documents);

    if (documents.length > 0) {
      const result = await Book.updateMany(
        { "formats.url": oldUrl },
        { $set: { "formats.$.url": newUrl } }
      );
      console.log(`results : ${JSON.stringify(result)}`);
      console.log(`Updated document URL from ${oldUrl} to ${newUrl}`);
    } else {
      console.log(`no related url found for ${oldUrl}`);
    }
  } catch (error) {
    console.error(`Failed to update document URL: ${error}`);
    throw error;
  }
}

export async function downloadAndUploadAll() {
  let continuationToken = null;
  let count = 1;
  // let flag=false;
  do {
    const listParams: any = {
      Bucket: sourceBucket,
      ContinuationToken: continuationToken,
    };

    const response: any = await sourceS3.listObjectsV2(listParams).promise();
    continuationToken = response.NextContinuationToken;
    // console.log(response);
    console.log(`Count is : ${count}`);
    for (const obj of response.Contents) {
      const key = obj.Key;

      try {
        const result = await downloadFromS3(
          sourceBucket,
          key,
          localDownloadPath
        );
        // console.log(`results : ${JSON.stringify(result)}`);
        if (result) {
          const { filePath, oldUrl, contentType } = result;
          const newUrl: any = await uploadToS3(
            destinationBucket,
            key,
            filePath,
            contentType
          );
        }
      } catch (err) {
        console.error(`Error processing ${key}: ${err}`);
      }
      // if(flag==true)
      //     break;
    }
    // if(flag==true)
    //     break;
    count++;
  } while (continuationToken);

  console.log("Migration of whole data is completed");
}
