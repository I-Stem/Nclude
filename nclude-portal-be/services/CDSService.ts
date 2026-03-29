import { NextFunction, Request, Response } from "express";
import loggerFactory from "../middleware/winstonLogger";
import { routeMap } from "../constant/constant";
import { getService, getUserIdFromToken } from "../utils/helperMethods";
import { sendMessageToSQS } from "./awsService";

const fileName = "CDSService.ts";

export const callCDSService = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const methodName = "callCDSService";
  const logger = loggerFactory(fileName, methodName);
  try {
    const { url } = req;
    if (url) {
      logger.info(url);
      const service = getService(url);
      logger.info(service);
      if (service == "login") {
        const originalSend = res.send;

        // Override `res.send` method
        res.send = function (body: any) {
          // Check if the response body contains login information
          if (body && body.token) {
            const token = body.token;
            if (token) {
              // const userId = getUserIdFromToken(token);
              // if (userId) {
              //   const data = {
              //     userId,
              //     service: "login",
              //     lastLoggedIn: Date.now(),
              //     application: "Nclude Individual Portal",
              //   };
              //   // Send login info to SQS
              //   sendMessageToSQS(JSON.stringify(data)).catch((error) => {
              //     logger.error(
              //       "Error sending login info to SQS: " + error.message
              //     );
              //   });
              // }

              getUserIdFromToken(token)
                .then((userId) => {
                  if (userId) {
                    const data = {
                      userId,
                      service: "login",
                      lastLoggedIn: Date.now(),
                      application: "Nclude Individual Portal",
                    };
                    // Send login info to SQS
                    sendMessageToSQS(JSON.stringify(data)).catch((error) => {
                      logger.error(
                        "Error sending login info to SQS: " + error.message
                      );
                    });
                  }
                })
                .catch((error) => {
                  logger.error(
                    "Error fetching user ID from token: " + error.message
                  );
                });
            }
          }
          // Call the original `send` method
          return originalSend.call(this, body);
        };
      } else {
        const authHeader = req.headers["authorization"];
        const token = authHeader && authHeader.split(" ")[1];
        if (token && service !== "unknown") {
          // const userId = getUserIdFromToken(token);
          // console.log(userId);
          // if (userId) {
          //   const data = {
          //     userId,
          //     service,
          //     application: "Nclude Individual Portal",
          //   };
          //   try {
          //     await sendMessageToSQS(JSON.stringify(data));
          //   } catch (error) {
          //     throw new Error("error in sending message to sqs");
          //   }
          // }
          getUserIdFromToken(token)
            .then((userId) => {
              console.log(userId);

              if (userId) {
                const data = {
                  userId,
                  service,
                  application: "Nclude Individual Portal",
                };

                return sendMessageToSQS(JSON.stringify(data));
              }
            })
            .then(() => {
              console.log("Message sent to SQS successfully");
            })
            .catch((error) => {
              console.error(
                "Error in processing token or sending message:",
                error.message
              );
            });
        }
      }
    } else {
      logger.warn("URL not found in request body");
    }
  } catch (error: any) {
    logger.error(error.message);
  } finally {
    next();
  }
};
